import { PoolClient } from 'pg'
import Pool from './pool'
import { matchWinner, validateSetPoints, SetRules, SetScore } from '../tournament'
import { generateKnockoutStage, advanceTieredTournament } from './tournamentQueries'

// Thrown when a write is attempted without the correct tournament access code.
// The route maps this to 403 (as opposed to the generic 400 for domain errors).
export class AccessError extends Error {}

// A match write is only allowed by someone who holds the tournament's ADMIN
// code (distinct from the view code used to open/read it). Verified inside the
// same transaction that mutates the match, using the match's own tournament_id
// - so knowing a bare match id, or only the view code, is not enough.
async function assertAccess(
  client: PoolClient,
  tournamentId: number,
  code: string
) {
  const res = await client.query(
    `SELECT admin_code FROM "Tournaments" WHERE tournament_id = $1`,
    [tournamentId]
  )
  const row = res.rows[0]
  if (!row || typeof code !== 'string' || row.admin_code !== code) {
    throw new AccessError('Kein Schreibzugriff - Admin-Code falsch oder fehlt')
  }
}

async function getMatchRow(client: PoolClient, matchId: number) {
  const res = await client.query(
    `SELECT * FROM "Matches" WHERE match_id = $1 FOR UPDATE`,
    [matchId]
  )
  return res.rows[0] ?? null
}

async function getActiveSets(
  client: PoolClient,
  matchId: number
): Promise<SetScore[]> {
  const res = await client.query(
    `SELECT set_number, points_team1, points_team2 FROM "Sets"
     WHERE match_id = $1 AND voided = false ORDER BY set_number ASC`,
    [matchId]
  )
  return res.rows
}

// Full Set rows for the live broadcast, so subscribers can update the shown
// per-set scores - not just the match status - without a full re-fetch.
async function getActiveSetRows(client: PoolClient, matchId: number) {
  const res = await client.query(
    `SELECT set_id, match_id, set_number, points_team1, points_team2, voided
     FROM "Sets" WHERE match_id = $1 AND voided = false ORDER BY set_number ASC`,
    [matchId]
  )
  return res.rows
}

// Bundles each changed match with its current sets for broadcasting.
async function buildUpdates(client: PoolClient, matches: (MatchRow | null)[]) {
  const updates: { match: MatchRow; sets: unknown[] }[] = []
  for (const m of matches) {
    if (!m) continue
    updates.push({ match: m, sets: await getActiveSetRows(client, m.match_id) })
  }
  return updates
}

async function getTournamentRules(
  client: PoolClient,
  tournamentId: number
): Promise<SetRules> {
  const res = await client.query(
    `SELECT points_per_set, deciding_set_points, sets_to_win
     FROM "Tournaments" WHERE tournament_id = $1`,
    [tournamentId]
  )
  const row = res.rows[0]
  return {
    pointsPerSet: row?.points_per_set,
    decidingSetPoints: row?.deciding_set_points,
    setsToWin: row?.sets_to_win
  }
}

async function applyResult(
  client: PoolClient,
  match: MatchRow,
  sets: SetScore[],
  rules: SetRules
) {
  const winnerSlot = matchWinner(sets, rules)
  const winnerId =
    winnerSlot === 1 ? match.team1_id : winnerSlot === 2 ? match.team2_id : null
  const loserId =
    winnerSlot === 1 ? match.team2_id : winnerSlot === 2 ? match.team1_id : null
  const status = winnerSlot ? 'done' : sets.length > 0 ? 'live' : 'pending'

  await client.query(
    `UPDATE "Matches" SET winner_id = $1, status = $2 WHERE match_id = $3`,
    [winnerId, status, match.match_id]
  )

  if (winnerSlot && match.next_match_id) {
    const column = match.next_slot === 1 ? 'team1_id' : 'team2_id'
    await client.query(
      `UPDATE "Matches" SET ${column} = $1 WHERE match_id = $2`,
      [winnerId, match.next_match_id]
    )
  }
  if (winnerSlot && match.loser_next_match_id) {
    const column = match.loser_next_slot === 1 ? 'team1_id' : 'team2_id'
    await client.query(
      `UPDATE "Matches" SET ${column} = $1 WHERE match_id = $2`,
      [loserId, match.loser_next_match_id]
    )
  }
}

async function clearPropagation(client: PoolClient, match: MatchRow) {
  if (match.next_match_id) {
    const column = match.next_slot === 1 ? 'team1_id' : 'team2_id'
    await client.query(
      `UPDATE "Matches" SET ${column} = NULL WHERE match_id = $1`,
      [match.next_match_id]
    )
  }
  if (match.loser_next_match_id) {
    const column = match.loser_next_slot === 1 ? 'team1_id' : 'team2_id'
    await client.query(
      `UPDATE "Matches" SET ${column} = NULL WHERE match_id = $1`,
      [match.loser_next_match_id]
    )
  }
}

// The submitted match's own row is always in the WS payload, but a decided
// match also silently updates its next-round row(s) - those need to be
// broadcast too or the live bracket view never shows the new round.
async function getAffectedMatches(client: PoolClient, match: MatchRow) {
  const ids = [match.next_match_id, match.loser_next_match_id].filter(
    (id): id is number => id !== null
  )
  const affected = []
  for (const id of ids) {
    affected.push(await getMatchRow(client, id))
  }
  return affected
}

async function hasAnySets(
  client: PoolClient,
  matchId: number | null
): Promise<boolean> {
  if (!matchId) return false
  const res = await client.query(
    `SELECT 1 FROM "Sets" WHERE match_id = $1 AND voided = false LIMIT 1`,
    [matchId]
  )
  return (res.rowCount ?? 0) > 0
}

interface MatchRow {
  match_id: number
  tournament_id: number
  bracket: string
  group_id: number | null
  round: number
  tier: number | null
  team1_id: number | null
  team2_id: number | null
  winner_id: number | null
  status: string
  next_match_id: number | null
  next_slot: number | null
  loser_next_match_id: number | null
  loser_next_slot: number | null
}

// Once a downstream stage has been generated FROM a group/band result, that
// result is frozen - undoing it would invalidate whatever was already built
// on top of it (qualifiers, placement pools, or the next placement band).
async function assertUndoAllowed(client: PoolClient, match: MatchRow) {
  if (match.bracket === 'group') {
    const downstreamExists = await client.query(
      `SELECT 1 FROM "Matches" WHERE tournament_id = $1 AND bracket <> 'group' LIMIT 1`,
      [match.tournament_id]
    )
    if ((downstreamExists.rowCount ?? 0) > 0) {
      throw new Error(
        'KO-Phase bereits erzeugt - Gruppenergebnis kann nicht mehr rückgängig gemacht werden'
      )
    }
    if (match.group_id) {
      const groupPhase = await client.query(
        `SELECT phase FROM "Groups" WHERE group_id = $1`,
        [match.group_id]
      )
      if (groupPhase.rows[0]?.phase === 1) {
        const phase2Exists = await client.query(
          `SELECT 1 FROM "Groups" WHERE tournament_id = $1 AND phase = 2 LIMIT 1`,
          [match.tournament_id]
        )
        if ((phase2Exists.rowCount ?? 0) > 0) {
          throw new Error(
            'Platzierungsgruppen bereits erzeugt - Gruppenergebnis kann nicht mehr rückgängig gemacht werden'
          )
        }
      }
    }
  } else if (match.tier !== null && match.round === 1) {
    const nextTierExists = await client.query(
      `SELECT 1 FROM "Matches" WHERE tournament_id = $1 AND tier = $2 LIMIT 1`,
      [match.tournament_id, match.tier + 1]
    )
    if ((nextTierExists.rowCount ?? 0) > 0) {
      throw new Error(
        'Nächste Platzierungsrunde bereits erzeugt - Ergebnis kann nicht mehr rückgängig gemacht werden'
      )
    }
  }
}

export async function addSetResult(
  matchId: number,
  points_team1: number,
  points_team2: number,
  code: string
) {
  const client = await Pool.connect()
  try {
    await client.query('BEGIN')

    const match: MatchRow | null = await getMatchRow(client, matchId)
    if (!match) throw new Error('Match nicht gefunden')
    await assertAccess(client, match.tournament_id, code)
    if (!match.team1_id || !match.team2_id) {
      throw new Error(
        'Beide Teams müssen feststehen, bevor ein Ergebnis eingetragen werden kann'
      )
    }
    if (match.status === 'done') {
      throw new Error('Match ist bereits abgeschlossen, erst rückgängig machen')
    }
    validateSetPoints(points_team1, points_team2)

    const rules = await getTournamentRules(client, match.tournament_id)
    const activeSets = await getActiveSets(client, matchId)
    const nextSetNumber = activeSets.length + 1
    await client.query(
      `INSERT INTO "Sets" (match_id, set_number, points_team1, points_team2)
       VALUES ($1, $2, $3, $4)`,
      [matchId, nextSetNumber, points_team1, points_team2]
    )

    const updatedSets = [
      ...activeSets,
      { set_number: nextSetNumber, points_team1, points_team2 }
    ]
    await applyResult(client, match, updatedSets, rules)
    const affected = await getAffectedMatches(client, match)
    // Deciding the last group match transitions a groups_ko tournament into
    // its knockout stage (no-op for other formats / incomplete groups).
    const koMatches =
      match.bracket === 'group'
        ? await generateKnockoutStage(client, match.tournament_id)
        : []
    // Same idea for groups_ko_tiered, but it can trigger off any match
    // (phase-1 group, phase-2 pool, or band match) - self-guarded, cheap
    // no-op for every other format.
    const tieredMatches = await advanceTieredTournament(client, match.tournament_id)

    await client.query('COMMIT')
    const mainMatch = await getMatchRow(client, matchId)
    const updates = await buildUpdates(client, [
      mainMatch,
      ...affected,
      ...koMatches,
      ...tieredMatches
    ])
    return { match: mainMatch, updates }
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export async function undoLastSet(matchId: number, code: string) {
  const client = await Pool.connect()
  try {
    await client.query('BEGIN')

    const match: MatchRow | null = await getMatchRow(client, matchId)
    if (!match) throw new Error('Match nicht gefunden')
    await assertAccess(client, match.tournament_id, code)

    // Once a downstream stage has been generated from this result, it's
    // frozen - undoing it would invalidate what was already built on top.
    await assertUndoAllowed(client, match)

    if (
      (await hasAnySets(client, match.next_match_id)) ||
      (await hasAnySets(client, match.loser_next_match_id))
    ) {
      throw new Error(
        'Kann nicht rückgängig gemacht werden: die nächste Runde hat bereits ein Ergebnis'
      )
    }

    const activeSets = await getActiveSets(client, matchId)
    const lastSet = activeSets[activeSets.length - 1]
    if (!lastSet)
      throw new Error('Es gibt nichts, das rückgängig gemacht werden könnte')

    await client.query(
      `UPDATE "Sets" SET voided = true
       WHERE match_id = $1 AND set_number = $2 AND voided = false`,
      [matchId, lastSet.set_number]
    )

    if (match.winner_id) {
      await clearPropagation(client, match)
    }
    const rules = await getTournamentRules(client, match.tournament_id)
    const remainingSets = activeSets.slice(0, -1)
    await applyResult(client, match, remainingSets, rules)
    const affected = await getAffectedMatches(client, match)

    await client.query('COMMIT')
    const mainMatch = await getMatchRow(client, matchId)
    const updates = await buildUpdates(client, [mainMatch, ...affected])
    return { match: mainMatch, updates }
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}
