import { PoolClient } from 'pg'
import Pool from './pool'
import { formatToTimestamp } from './queries'
import {
  BracketTeam,
  ScheduledMatch,
  buildGroupStage,
  buildKnockoutBracket,
  buildSingleElimination,
  assignCourts,
  computeGroupStandings,
  selectSeededQualifiers,
  compareSeedPoints,
  MIN_TEAMS
} from '../tournament'
import { TournamentFormat } from '../shared'

// 'players' = enter two player names per team (both required, doubles).
// 'team'    = enter a single team name per team.
export type ParticipantType = 'players' | 'team'

export interface CreateTeamInput {
  player1_name: string
  player2_name?: string | null
  dvv_points?: number
  wvv_points?: number
}

function teamDisplayName(player1_name: string, player2_name?: string | null): string {
  return player2_name ? `${player1_name} / ${player2_name}` : player1_name
}

export interface CreateTournamentInput {
  start: Date
  courts: string
  password: string
  adminCode: string
  format: TournamentFormat
  court_count: number
  participantType?: ParticipantType
  groupCount?: number
  qualifiersPerGroup?: number
  teams: CreateTeamInput[]
}

// Ranks teams by association points (best first) when every team has some,
// otherwise keeps the order the caller submitted them in (manual seeding).
// DVV dominates WVV (see compareSeedPoints).
export function rankTeams(teams: CreateTeamInput[]): CreateTeamInput[] {
  const hasPoints = (t: CreateTeamInput) =>
    typeof t.dvv_points === 'number' || typeof t.wvv_points === 'number'
  if (!teams.every(hasPoints)) return teams
  return [...teams].sort(compareSeedPoints)
}

async function insertTournamentRow(
  client: PoolClient,
  input: CreateTournamentInput
) {
  const qualifiersPerGroup =
    input.format === 'groups_ko' ? input.qualifiersPerGroup ?? null : null
  const res = await client.query(
    `INSERT INTO "Tournaments"
       (start, courts, password, admin_code, format, court_count, qualifiers_per_group)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *;`,
    [
      formatToTimestamp(input.start),
      input.courts,
      input.password,
      input.adminCode,
      input.format,
      input.court_count,
      qualifiersPerGroup
    ]
  )
  return res.rows[0]
}

async function insertGroupRow(
  client: PoolClient,
  tournamentId: number,
  name: string
) {
  const res = await client.query(
    `INSERT INTO "Groups" (tournament_id, name) VALUES ($1, $2) RETURNING *;`,
    [tournamentId, name]
  )
  return res.rows[0]
}

async function insertTeamRow(
  client: PoolClient,
  tournamentId: number,
  groupId: number,
  team: CreateTeamInput
) {
  const res = await client.query(
    `INSERT INTO "Teams"
       (tournament_id, group_id, player1_name, player2_name, dvv_points, wvv_points)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *;`,
    [
      tournamentId,
      groupId,
      team.player1_name,
      team.player2_name ?? null,
      team.dvv_points ?? null,
      team.wvv_points ?? null
    ]
  )
  return res.rows[0]
}

// Two-pass insert: matches reference each other (winner advances to X, loser
// drops to Y), so real DB ids only exist after the first pass. The second
// pass wires up next_match_id / loser_next_match_id using those real ids.
async function persistMatches(
  client: PoolClient,
  tournamentId: number,
  matches: ScheduledMatch[],
  groupDbIdByIndex: Map<number, number> | null
): Promise<Map<number, number>> {
  const dbIdByLocalId = new Map<number, number>()

  for (const m of matches) {
    const groupDbId =
      groupDbIdByIndex && m.groupId !== undefined
        ? groupDbIdByIndex.get(m.groupId) ?? null
        : null
    const res = await client.query(
      `INSERT INTO "Matches"
        (tournament_id, bracket, round, position, group_id, court_number, court_order,
         team1_id, team2_id, winner_id, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING match_id`,
      [
        tournamentId,
        m.bracket,
        m.round,
        m.id,
        groupDbId,
        m.court,
        m.courtOrder,
        m.team1?.id ?? null,
        m.team2?.id ?? null,
        m.winner?.id ?? null,
        m.isBye ? 'bye' : 'pending'
      ]
    )
    dbIdByLocalId.set(m.id, res.rows[0].match_id)
  }

  for (const m of matches) {
    if (m.nextMatchId !== null || m.loserNextMatchId !== null) {
      await client.query(
        `UPDATE "Matches"
         SET next_match_id = $1, next_slot = $2, loser_next_match_id = $3, loser_next_slot = $4
         WHERE match_id = $5`,
        [
          m.nextMatchId !== null ? dbIdByLocalId.get(m.nextMatchId) : null,
          m.nextSlot,
          m.loserNextMatchId !== null
            ? dbIdByLocalId.get(m.loserNextMatchId)
            : null,
          m.loserNextSlot,
          dbIdByLocalId.get(m.id)
        ]
      )
    }
  }

  return dbIdByLocalId
}

export async function createTournamentWithBracket(
  input: CreateTournamentInput
) {
  if (input.teams.length < MIN_TEAMS) {
    throw new Error(`Turnier braucht mindestens ${MIN_TEAMS} Teams`)
  }
  if (!input.adminCode || input.adminCode.trim() === '') {
    throw new Error('adminCode ist erforderlich')
  }
  const participantType: ParticipantType = input.participantType ?? 'players'
  if (participantType === 'players') {
    const missingPartner = input.teams.some(
      (t) => !t.player2_name || t.player2_name.trim() === ''
    )
    if (missingPartner) {
      throw new Error('Im Modus "2 Spieler" ist für jedes Team ein zweiter Spieler erforderlich')
    }
  }
  if (
    input.format === 'groups_ko' &&
    (!input.groupCount || input.groupCount < 1)
  ) {
    throw new Error('groupCount ist für format "groups_ko" erforderlich')
  }
  if (
    input.format === 'groups_ko' &&
    (!input.qualifiersPerGroup || input.qualifiersPerGroup < 1)
  ) {
    throw new Error(
      'qualifiersPerGroup ist für format "groups_ko" erforderlich'
    )
  }

  const client = await Pool.connect()
  try {
    await client.query('BEGIN')

    const tournament = await insertTournamentRow(client, input)
    const rankedTeams = rankTeams(input.teams)

    if (input.format === 'groups_ko') {
      const groupCount = input.groupCount as number
      const placeholderTeams: BracketTeam[] = rankedTeams.map((t, idx) => ({
        id: idx + 1,
        name: teamDisplayName(t.player1_name, t.player2_name),
        seed: idx + 1
      }))
      const { groups, matches } = buildGroupStage(placeholderTeams, groupCount)

      const groupDbIdByIndex = new Map<number, number>()
      const teamDbIdByPlaceholder = new Map<number, number>()
      for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
        const groupRow = await insertGroupRow(
          client,
          tournament.tournament_id,
          `Gruppe ${String.fromCharCode(65 + groupIndex)}`
        )
        groupDbIdByIndex.set(groupIndex, groupRow.group_id)
        for (const placeholderTeam of groups[groupIndex]) {
          const inputTeam = rankedTeams[placeholderTeam.id - 1]
          const teamRow = await insertTeamRow(
            client,
            tournament.tournament_id,
            groupRow.group_id,
            inputTeam
          )
          teamDbIdByPlaceholder.set(placeholderTeam.id, teamRow.team_id)
        }
      }

      const realMatches: ScheduledMatch[] = matches.map((m) => ({
        ...m,
        team1: m.team1 && {
          ...m.team1,
          id: teamDbIdByPlaceholder.get(m.team1.id) as number
        },
        team2: m.team2 && {
          ...m.team2,
          id: teamDbIdByPlaceholder.get(m.team2.id) as number
        },
        winner: null,
        court: null,
        courtOrder: null
      }))
      const scheduled = assignCourts(realMatches, input.court_count)
      await persistMatches(
        client,
        tournament.tournament_id,
        scheduled,
        groupDbIdByIndex
      )
    } else {
      const defaultGroup = await insertGroupRow(
        client,
        tournament.tournament_id,
        'Teilnehmer'
      )
      const teamRows = []
      for (const t of rankedTeams) {
        teamRows.push(
          await insertTeamRow(
            client,
            tournament.tournament_id,
            defaultGroup.group_id,
            t
          )
        )
      }

      const bracketTeams: BracketTeam[] = teamRows.map((row, idx) => ({
        id: row.team_id,
        name: teamDisplayName(row.player1_name, row.player2_name),
        seed: idx + 1
      }))

      const matches = buildKnockoutBracket(
        input.format as 'single_elim' | 'double_elim',
        bracketTeams
      )
      const scheduled = assignCourts(matches, input.court_count)
      await persistMatches(client, tournament.tournament_id, scheduled, null)
    }

    await client.query('COMMIT')
    return tournament
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export async function getTournamentByCode(code: string) {
  const res = await Pool.query(
    `SELECT * FROM "Tournaments" WHERE password = $1`,
    [code]
  )
  return res.rows[0] ?? null
}

export async function getBracket(tournamentId: number) {
  const [teams, groups, matches, sets] = await Promise.all([
    Pool.query(
      `SELECT * FROM "Teams" WHERE tournament_id = $1 ORDER BY team_id`,
      [tournamentId]
    ),
    Pool.query(
      `SELECT * FROM "Groups" WHERE tournament_id = $1 ORDER BY group_id`,
      [tournamentId]
    ),
    Pool.query(
      `SELECT * FROM "Matches" WHERE tournament_id = $1 ORDER BY round, position`,
      [tournamentId]
    ),
    Pool.query(
      `SELECT s.* FROM "Sets" s
       JOIN "Matches" m ON m.match_id = s.match_id
       WHERE m.tournament_id = $1 AND s.voided = false
       ORDER BY s.match_id, s.set_number`,
      [tournamentId]
    )
  ])
  return { teams: teams.rows, groups: groups.rows, matches: matches.rows, sets: sets.rows }
}

// For 'groups_ko': once every group match is decided, build the knockout
// bracket from the top-N of each group (rank-major cross seeded) and persist
// it. Idempotent and guarded - returns the newly created knockout match rows
// (empty array when nothing was generated). Runs inside the caller's
// transaction (same client) so the group result and the new bracket commit
// atomically.
export async function generateKnockoutStage(
  client: PoolClient,
  tournamentId: number
) {
  const tRes = await client.query(
    `SELECT format, court_count, qualifiers_per_group
     FROM "Tournaments" WHERE tournament_id = $1`,
    [tournamentId]
  )
  const tournament = tRes.rows[0]
  if (
    !tournament ||
    tournament.format !== 'groups_ko' ||
    !tournament.qualifiers_per_group
  ) {
    return []
  }

  // Already generated? Only group matches exist before the transition.
  const koExists = await client.query(
    `SELECT 1 FROM "Matches" WHERE tournament_id = $1 AND bracket <> 'group' LIMIT 1`,
    [tournamentId]
  )
  if ((koExists.rowCount ?? 0) > 0) return []

  // All group matches decided?
  const pending = await client.query(
    `SELECT 1 FROM "Matches"
     WHERE tournament_id = $1 AND bracket = 'group' AND status <> 'done' LIMIT 1`,
    [tournamentId]
  )
  if ((pending.rowCount ?? 0) > 0) return []
  const anyGroup = await client.query(
    `SELECT 1 FROM "Matches" WHERE tournament_id = $1 AND bracket = 'group' LIMIT 1`,
    [tournamentId]
  )
  if ((anyGroup.rowCount ?? 0) === 0) return []

  const [teamsR, groupsR, matchesR, setsR] = await Promise.all([
    client.query(`SELECT * FROM "Teams" WHERE tournament_id = $1`, [
      tournamentId
    ]),
    client.query(
      `SELECT * FROM "Groups" WHERE tournament_id = $1 ORDER BY group_id`,
      [tournamentId]
    ),
    client.query(`SELECT * FROM "Matches" WHERE tournament_id = $1`, [
      tournamentId
    ]),
    client.query(
      `SELECT s.* FROM "Sets" s
       JOIN "Matches" m ON m.match_id = s.match_id
       WHERE m.tournament_id = $1 AND s.voided = false`,
      [tournamentId]
    )
  ])

  const namesByTeamId = new Map<number, string>(
    teamsR.rows.map((t) => [
      t.team_id,
      teamDisplayName(t.player1_name, t.player2_name)
    ])
  )
  const standings = computeGroupStandings(
    teamsR.rows,
    groupsR.rows.map((g) => g.group_id),
    matchesR.rows,
    setsR.rows
  )
  const qualifiers = selectSeededQualifiers(
    standings,
    namesByTeamId,
    tournament.qualifiers_per_group
  )
  if (qualifiers.length < 2) return []

  const koMatches = buildSingleElimination(qualifiers)
  const scheduled = assignCourts(koMatches, tournament.court_count)
  await persistMatches(client, tournamentId, scheduled, null)

  const created = await client.query(
    `SELECT * FROM "Matches"
     WHERE tournament_id = $1 AND bracket <> 'group'
     ORDER BY round, position`,
    [tournamentId]
  )
  return created.rows
}
