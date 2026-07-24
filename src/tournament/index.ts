import { BracketMatch, BracketTeam } from './types'
import { buildSingleElimination } from './winnerBracket'
import { buildDoubleElimination } from './doubleElimination'

export * from './types'
export {
  generateSeedOrder,
  nextPowerOfTwo,
  sortBySeed,
  compareSeedPoints,
  SeedPoints
} from './seeding'
export { buildSingleElimination } from './winnerBracket'
export { buildDoubleElimination } from './doubleElimination'
export { buildGroupStage, GroupStage } from './groupStage'
export {
  assignPlacementPools,
  buildPlacementPoolMatches,
  crossSeedBandParticipants,
  buildBand,
  Band
} from './placementBands'
export { assignCourts, ScheduledMatch } from './scheduler'
export {
  setWinner,
  matchWinner,
  totalPoints,
  validateSetPoints,
  SetScore,
  SetRules
} from './scoring'
export {
  computeGroupStandings,
  selectSeededQualifiers,
  StandingsTeam,
  StandingsMatch,
  StandingsSet,
  GroupStanding
} from './groupStandings'

export const MIN_TEAMS = 8

export function buildKnockoutBracket(
  format: 'single_elim' | 'double_elim',
  teams: BracketTeam[]
): BracketMatch[] {
  if (teams.length < MIN_TEAMS) {
    throw new Error(`Turnier braucht mindestens ${MIN_TEAMS} Teams`)
  }
  return format === 'double_elim'
    ? buildDoubleElimination(teams)
    : buildSingleElimination(teams)
}
