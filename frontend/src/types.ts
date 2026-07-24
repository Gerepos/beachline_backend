export type TournamentFormat =
  | 'single_elim'
  | 'double_elim'
  | 'groups_ko'
  | 'groups_ko_tiered'
export type SportType = 'beach' | 'hall' | 'grass'

export interface Tournament {
  tournament_id: number
  start: string
  courts: string
  // Not returned by GET /tournaments/:code (the server strips it); the client
  // already holds the code it used to open the tournament.
  password?: string
  format: TournamentFormat
  court_count: number
  sport_type: SportType
  points_per_set: number
  deciding_set_points: number
  sets_to_win: number
  pool_depth: number | null
}

export interface Team {
  team_id: number
  tournament_id: number
  // The team's *current* group - for groups_ko_tiered this moves to the
  // placement pool once phase 2 starts. To find phase-1 membership, derive it
  // from phase-1 matches (group.phase === 1), not from this field.
  group_id: number
  player1_name: string
  player2_name: string | null
  dvv_points: number | null
  wvv_points: number | null
  seed_points: number | null
  seed_position: number | null
}

export interface Group {
  group_id: number
  tournament_id: number
  name: string
  // 1 = phase-1 group, 2 = phase-2 placement pool (groups_ko_tiered only).
  phase: number
}

export type MatchBracket = 'winner' | 'loser' | 'group' | 'grand_final' | 'bronze'
export type MatchStatus = 'pending' | 'live' | 'done' | 'bye'

export interface Match {
  match_id: number
  tournament_id: number
  bracket: MatchBracket
  round: number
  position: number
  group_id: number | null
  // Which placement band this match belongs to (groups_ko_tiered only) -
  // band 1 is the title band, band 2 the next placement band, and so on.
  tier: number | null
  court_number: number | null
  court_order: number | null
  team1_id: number | null
  team2_id: number | null
  winner_id: number | null
  status: MatchStatus
  next_match_id: number | null
  next_slot: number | null
  loser_next_match_id: number | null
  loser_next_slot: number | null
}

export interface SetResult {
  set_id: number
  match_id: number
  set_number: number
  points_team1: number
  points_team2: number
  voided: boolean
}

export interface Bracket {
  tournament: Tournament
  teams: Team[]
  groups: Group[]
  matches: Match[]
  sets: SetResult[]
}

// 'players' = two player names per team (both required, doubles).
// 'team'    = a single team name per team.
export type ParticipantType = 'players' | 'team'

export interface CreateTeamInput {
  player1_name: string
  player2_name?: string
  dvv_points?: number
  wvv_points?: number
}

export interface CreateTournamentInput {
  start: string
  courts: string
  password: string
  adminCode: string
  format: TournamentFormat
  court_count: number
  participantType: ParticipantType
  groupCount?: number
  qualifiersPerGroup?: number
  poolDepth?: number
  sportType: SportType
  pointsPerSet?: number
  decidingSetPoints?: number
  setsToWin?: number
  teams: CreateTeamInput[]
}
