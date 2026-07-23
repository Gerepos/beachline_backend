import type { Team } from './types'

export function teamName(teams: Team[], teamId: number | null): string {
  if (teamId === null) return 'TBD'
  const team = teams.find((t) => t.team_id === teamId)
  if (!team) return 'TBD'
  return team.player2_name ? `${team.player1_name} / ${team.player2_name}` : team.player1_name
}
