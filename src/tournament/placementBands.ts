import { BracketMatch, BracketTeam } from './types'
import { buildWinnerRounds } from './winnerBracket'
import { roundRobinMatches } from './groupStage'

// Phase 1 -> Phase 2: every team moves into placement pool `min(rank, poolDepth) - 1`
// (0-indexed), where `rank` is its 1-indexed position in its own phase-1 group
// table (best first). The last pool absorbs every rank >= poolDepth, so groups
// smaller than poolDepth (or poolDepth < the largest group) still work - every
// team lands in exactly one pool.
export function assignPlacementPools(
  rankedGroups: BracketTeam[][],
  poolDepth: number
): BracketTeam[][] {
  if (poolDepth < 2) {
    throw new Error('poolDepth must be >= 2')
  }
  const pools: BracketTeam[][] = Array.from({ length: poolDepth }, () => [])
  for (const group of rankedGroups) {
    group.forEach((team, idx) => {
      const rank = idx + 1
      const poolIndex = Math.min(rank, poolDepth) - 1
      pools[poolIndex].push(team)
    })
  }
  return pools
}

// Round-robin matches for every placement pool, reusing the same pairing logic
// as phase-1 groups. `groupId` on each match is the pool's local index (0-based) -
// the caller maps that to the real DB "Groups" row, exactly like buildGroupStage's
// matches already do for phase-1 groups.
export function buildPlacementPoolMatches(
  pools: BracketTeam[][],
  nextId: () => number
): BracketMatch[] {
  const matches: BracketMatch[] = []
  pools.forEach((pool, poolIndex) => {
    matches.push(...roundRobinMatches(pool, poolIndex, nextId))
  })
  return matches
}

// Cross-seeds two ranked team lists into one band's participant list: rank-major
// interleave (higher[0], lower[0], higher[1], lower[1], ...) with fresh seeds
// 1..n, so buildWinnerRounds' standard seed order (1 vs N, 2 vs N-1, ...) keeps
// the two source pools apart for as long as possible - the best of `higher` and
// the best of `lower` can only meet in the final. Same "rank-major" idea as
// selectSeededQualifiers, generalized to exactly two input pools.
export function crossSeedBandParticipants(
  higher: BracketTeam[],
  lower: BracketTeam[]
): BracketTeam[] {
  const interleaved: BracketTeam[] = []
  const max = Math.max(higher.length, lower.length)
  for (let i = 0; i < max; i++) {
    if (higher[i]) interleaved.push(higher[i])
    if (lower[i]) interleaved.push(lower[i])
  }
  return interleaved.map((team, idx) => ({ ...team, seed: idx + 1 }))
}

export interface Band {
  matches: BracketMatch[]
  // The band's real (non-bye) round-1 matches - once played, their losers are
  // the pool for the next band. Bye matches produce no loser (nobody played),
  // so they're excluded here.
  round1: BracketMatch[]
}

// One placement band: a single-elimination bracket over `participants`, tagged
// with `tier`, plus a bronze match (new - doesn't exist for single/double_elim)
// wired to the two semifinal losers via the existing loserNextMatchId/loserNextSlot
// mechanism, so the generic match-application code needs no changes to route a
// semifinal loser into it.
export function buildBand(
  participants: BracketTeam[],
  tier: number,
  nextId: () => number
): Band {
  if (participants.length < 2) {
    throw new Error('a band needs at least 2 participants')
  }
  // Trust array order as the priority order (best first) and reseed 1..n here,
  // rather than relying on each team's `seed` field: once round-1 losers cascade
  // into a band with no fresh pool to merge with, they'd otherwise still carry
  // whatever seed they had in the *previous* band (e.g. 9-12), which
  // buildWinnerRounds' seed lookup wouldn't find among seeds 1..n - producing an
  // all-bye round with no real matches at all.
  const seeded = participants.map((t, idx) => ({ ...t, seed: idx + 1 }))

  const rounds = buildWinnerRounds(seeded, nextId)
  rounds.forEach((round) => round.forEach((m) => { m.tier = tier }))
  const matches = rounds.flat()

  const semifinal = rounds.length >= 2 ? rounds[rounds.length - 2] : null
  if (semifinal && semifinal.length === 2) {
    const bronze: BracketMatch = {
      id: nextId(),
      round: rounds[rounds.length - 1][0].round,
      bracket: 'bronze',
      tier,
      team1: null,
      team2: null,
      winner: null,
      isBye: false,
      nextMatchId: null,
      nextSlot: null,
      loserNextMatchId: null,
      loserNextSlot: null
    }
    semifinal[0].loserNextMatchId = bronze.id
    semifinal[0].loserNextSlot = 1
    semifinal[1].loserNextMatchId = bronze.id
    semifinal[1].loserNextSlot = 2
    matches.push(bronze)
  }

  const round1 = rounds[0].filter((m) => !m.isBye)
  return { matches, round1 }
}
