export interface BracketTeam {
  id: number
  name: string
  seed: number // 1 = best seed
}

export type MatchBracket = 'winner' | 'loser' | 'group' | 'grand_final' | 'bronze'

export interface BracketMatch {
  id: number
  round: number
  bracket: MatchBracket
  groupId?: number
  // Which placement band this match belongs to (groups_ko_tiered only - band 1
  // is the title band, band 2 the next placement band, and so on).
  tier?: number
  team1: BracketTeam | null
  team2: BracketTeam | null
  // only pre-filled for byes resolved at generation time; otherwise filled later once real matches are played
  winner: BracketTeam | null
  // true when no match will actually be played here (a team advances without playing)
  isBye: boolean
  nextMatchId: number | null
  nextSlot: 1 | 2 | null
  loserNextMatchId: number | null
  loserNextSlot: 1 | 2 | null
}
