export type TournamentFormat =
  | 'single_elim'
  | 'double_elim'
  | 'groups_ko'
  | 'groups_ko_tiered'
export type SportType = 'beach' | 'hall' | 'grass'

export interface Tournament {
  tournament_id?: number
  start: Date
  courts: string
  password: string
  format?: TournamentFormat
  court_count?: number
}

export interface Group {
  group_id?: number
  tournament_id: number
  name: string
}

export interface Team {
  team_id?: number
  tournament_id: number
  group_id: number
  player1_name: string
  player2_name?: string | null
  seed_points?: number
  seed_position?: number
}
