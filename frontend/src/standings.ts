import type { Bracket, Match, SetResult } from './types'

export interface StandingEntry {
  place: number
  teamId: number
  tied: boolean
}

function isDone(m: Match | undefined): m is Match {
  return !!m && m.status === 'done' && m.winner_id !== null
}

function otherTeam(m: Match): number | null {
  return m.winner_id === m.team1_id ? m.team2_id : m.team1_id
}

// Ranking key beyond the podium: how far a team got. Any loser-bracket
// appearance means they survived a first loss, so it outranks a same-round
// single-elimination exit - this is an approximation, not exact chronology.
function progressKey(m: Match): number {
  return (m.bracket === 'loser' ? 1000 : 0) + m.round
}

// Bracket formats (single_elim / double_elim) resolve to one champion via
// the final match, so the full 1st-Nth podium can be derived from it.
export function computeBracketStandings(bracket: Bracket): StandingEntry[] | null {
  const winnerMatches = bracket.matches.filter((m) => m.bracket === 'winner')
  const grandFinal = bracket.matches.find((m) => m.bracket === 'grand_final')
  const final =
    grandFinal ?? winnerMatches.reduce<Match | undefined>((best, m) => (!best || m.round > best.round ? m : best), undefined)

  if (!isDone(final)) return null

  const champion = final.winner_id as number
  const runnerUp = otherTeam(final) as number
  const placed = new Set([champion, runnerUp])
  const entries: StandingEntry[] = [
    { place: 1, teamId: champion, tied: false },
    { place: 2, teamId: runnerUp, tied: false }
  ]

  let thirdPlace: number[] = []
  if (grandFinal) {
    const loserFinal = bracket.matches
      .filter((m) => m.bracket === 'loser')
      .reduce<Match | undefined>((best, m) => (!best || m.round > best.round ? m : best), undefined)
    if (isDone(loserFinal)) {
      const loser = otherTeam(loserFinal)
      if (loser !== null) thirdPlace = [loser]
    }
  } else {
    const finalRound = final.round
    thirdPlace = winnerMatches
      .filter((m) => m.round === finalRound - 1 && isDone(m))
      .map((m) => otherTeam(m))
      .filter((id): id is number => id !== null)
  }
  thirdPlace.forEach((id) => placed.add(id))
  thirdPlace.forEach((id) => entries.push({ place: 3, teamId: id, tied: thirdPlace.length > 1 }))

  const remaining = bracket.teams
    .map((t) => t.team_id)
    .filter((id) => !placed.has(id))
    .map((teamId) => {
      const lossMatches = bracket.matches.filter(
        (m) => isDone(m) && m.winner_id !== teamId && (m.team1_id === teamId || m.team2_id === teamId)
      )
      const furthest = lossMatches.reduce<Match | undefined>(
        (best, m) => (!best || progressKey(m) > progressKey(best) ? m : best),
        undefined
      )
      return { teamId, key: furthest ? progressKey(furthest) : -1 }
    })
    .sort((a, b) => b.key - a.key)

  let nextPlace = 3 + thirdPlace.length
  for (const { teamId } of remaining) {
    entries.push({ place: nextPlace, teamId, tied: false })
    nextPlace++
  }

  return entries
}

export interface GroupStandingRow {
  teamId: number
  wins: number
  losses: number
  pointsFor: number
  pointsAgainst: number
}

export interface GroupStandings {
  groupId: number
  groupName: string
  rows: GroupStandingRow[]
}

// groups_ko doesn't (yet) generate a KO stage after the groups, so there is
// no overall champion to crown - only per-group tables can be shown honestly.
export function computeGroupStandings(bracket: Bracket): GroupStandings[] {
  const setsByMatch = new Map<number, SetResult[]>()
  for (const s of bracket.sets) {
    if (!setsByMatch.has(s.match_id)) setsByMatch.set(s.match_id, [])
    setsByMatch.get(s.match_id)?.push(s)
  }

  return bracket.groups.map((group) => {
    const groupMatches = bracket.matches.filter((m) => m.group_id === group.group_id)
    const teamIds = bracket.teams.filter((t) => t.group_id === group.group_id).map((t) => t.team_id)

    const rows: GroupStandingRow[] = teamIds.map((teamId) => {
      let wins = 0
      let losses = 0
      let pointsFor = 0
      let pointsAgainst = 0

      for (const m of groupMatches) {
        if (!isDone(m) || (m.team1_id !== teamId && m.team2_id !== teamId)) continue
        if (m.winner_id === teamId) wins++
        else losses++
        for (const s of setsByMatch.get(m.match_id) ?? []) {
          const [own, opp] = m.team1_id === teamId ? [s.points_team1, s.points_team2] : [s.points_team2, s.points_team1]
          pointsFor += own
          pointsAgainst += opp
        }
      }
      return { teamId, wins, losses, pointsFor, pointsAgainst }
    })

    rows.sort((a, b) => b.wins - a.wins || b.pointsFor - b.pointsAgainst - (a.pointsFor - a.pointsAgainst))

    return { groupId: group.group_id, groupName: group.name, rows }
  })
}
