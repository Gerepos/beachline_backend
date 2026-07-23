import { BracketMatch, BracketTeam } from './types'
import { generateSeedOrder, nextPowerOfTwo } from './seeding'

// Byes can only ever occur in round 1: bracketSize = nextPowerOfTwo(teams.length),
// and teams.length is always > bracketSize / 2, so no round-1 match can face
// a bye on both sides, and no later round can produce a bye at all.
export function buildWinnerRounds(
  teams: BracketTeam[],
  nextId: () => number = defaultIdGenerator()
): BracketMatch[][] {
  const bracketSize = nextPowerOfTwo(teams.length)
  const seedOrder = generateSeedOrder(bracketSize)
  const bySeed = new Map(teams.map((t) => [t.seed, t]))
  const slots: (BracketTeam | null)[] = seedOrder.map(
    (seed) => bySeed.get(seed) ?? null
  )

  const round1: BracketMatch[] = []
  for (let i = 0; i < slots.length; i += 2) {
    const team1 = slots[i]
    const team2 = slots[i + 1]
    const isBye = team1 === null || team2 === null
    round1.push({
      id: nextId(),
      round: 1,
      bracket: 'winner',
      team1,
      team2,
      winner: isBye ? team1 ?? team2 : null,
      isBye,
      nextMatchId: null,
      nextSlot: null,
      loserNextMatchId: null,
      loserNextSlot: null
    })
  }

  const rounds: BracketMatch[][] = [round1]
  let prev = round1
  let roundNum = 1
  while (prev.length > 1) {
    roundNum++
    const current: BracketMatch[] = []
    for (let i = 0; i < prev.length; i += 2) {
      const match: BracketMatch = {
        id: nextId(),
        round: roundNum,
        bracket: 'winner',
        team1: prev[i].isBye ? prev[i].winner : null,
        team2: prev[i + 1].isBye ? prev[i + 1].winner : null,
        winner: null,
        isBye: false,
        nextMatchId: null,
        nextSlot: null,
        loserNextMatchId: null,
        loserNextSlot: null
      }
      prev[i].nextMatchId = match.id
      prev[i].nextSlot = 1
      prev[i + 1].nextMatchId = match.id
      prev[i + 1].nextSlot = 2
      current.push(match)
    }
    rounds.push(current)
    prev = current
  }

  return rounds
}

export function buildSingleElimination(teams: BracketTeam[]): BracketMatch[] {
  return buildWinnerRounds(teams).flat()
}

export function defaultIdGenerator(): () => number {
  let id = 0
  return () => ++id
}
