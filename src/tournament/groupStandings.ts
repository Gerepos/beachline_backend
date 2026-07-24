import { BracketTeam } from './types'

// Minimal DB-agnostic shapes so this stays pure domain logic (testable without
// a database) - the caller maps its rows onto these.
export interface StandingsTeam {
  team_id: number
  group_id: number | null
  name: string
}
export interface StandingsMatch {
  match_id: number
  group_id: number | null
  bracket: string
  team1_id: number | null
  team2_id: number | null
  winner_id: number | null
  status: string
}
export interface StandingsSet {
  match_id: number
  points_team1: number
  points_team2: number
  voided: boolean
}

export interface StandingsRow {
  teamId: number
  wins: number
  diff: number
}

export interface GroupStanding {
  groupId: number
  rows: StandingsRow[]
}

// Orders each group's teams best-first by wins, then point differential - the
// same key the frontend group table uses, kept here so the backend can pick
// knockout qualifiers without trusting the client.
export function computeGroupStandings(
  teams: StandingsTeam[],
  groupIds: number[],
  matches: StandingsMatch[],
  sets: StandingsSet[]
): GroupStanding[] {
  const setsByMatch = new Map<number, StandingsSet[]>()
  for (const s of sets) {
    if (s.voided) continue
    if (!setsByMatch.has(s.match_id)) setsByMatch.set(s.match_id, [])
    setsByMatch.get(s.match_id)?.push(s)
  }

  const isDone = (m: StandingsMatch) =>
    m.status === 'done' && m.winner_id !== null

  return groupIds.map((groupId) => {
    const groupTeamIds = teams
      .filter((t) => t.group_id === groupId)
      .map((t) => t.team_id)
    const groupMatches = matches.filter(
      (m) => m.bracket === 'group' && m.group_id === groupId
    )

    const rows: StandingsRow[] = groupTeamIds.map((teamId) => {
      let wins = 0
      let diff = 0
      for (const m of groupMatches) {
        if (!isDone(m) || (m.team1_id !== teamId && m.team2_id !== teamId)) {
          continue
        }
        if (m.winner_id === teamId) wins++
        for (const s of setsByMatch.get(m.match_id) ?? []) {
          const [own, opp] =
            m.team1_id === teamId
              ? [s.points_team1, s.points_team2]
              : [s.points_team2, s.points_team1]
          diff += own - opp
        }
      }
      return { teamId, wins, diff }
    })

    rows.sort((a, b) => b.wins - a.wins || b.diff - a.diff)
    return { groupId, rows }
  })
}

// Rank-major cross seeding: all group winners first (seeded best), then all
// runners-up, and so on, ordered by group. Fed into the single-elim seed order
// this keeps group winners apart in the knockout bracket.
export function selectSeededQualifiers(
  standings: GroupStanding[],
  namesByTeamId: Map<number, string>,
  qualifiersPerGroup: number
): BracketTeam[] {
  const picked: number[] = []
  for (let rank = 0; rank < qualifiersPerGroup; rank++) {
    for (const g of standings) {
      const row = g.rows[rank]
      if (row) picked.push(row.teamId)
    }
  }
  return picked.map((teamId, idx) => ({
    id: teamId,
    name: namesByTeamId.get(teamId) ?? String(teamId),
    seed: idx + 1
  }))
}
