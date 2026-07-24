import { BracketMatch, BracketTeam } from './types'
import { sortBySeed } from './seeding'

export interface GroupStage {
  groups: BracketTeam[][]
  matches: BracketMatch[]
}

// Snake-draft distribution (1,2,3,3,2,1,...) so group strength stays balanced.
export function buildGroupStage(
  teams: BracketTeam[],
  groupCount: number
): GroupStage {
  if (groupCount < 1) {
    throw new Error('groupCount must be >= 1')
  }
  const sorted = sortBySeed(teams)
  const groups: BracketTeam[][] = Array.from({ length: groupCount }, () => [])
  sorted.forEach((team, idx) => {
    const cycle = Math.floor(idx / groupCount)
    const posInCycle = idx % groupCount
    const groupIndex =
      cycle % 2 === 0 ? posInCycle : groupCount - 1 - posInCycle
    groups[groupIndex].push(team)
  })

  let matchId = 0
  const matches: BracketMatch[] = []
  groups.forEach((group, groupIndex) => {
    matches.push(...roundRobinMatches(group, groupIndex, () => ++matchId))
  })

  return { groups, matches }
}

// Circle method: fix one participant, rotate the rest each round.
// A `null` participant (added for odd-sized groups) means that slot sits out.
// Exported so other group-round-generators (e.g. placement pools) can reuse it
// without duplicating the pairing logic.
export function roundRobinMatches(
  group: BracketTeam[],
  groupIndex: number,
  nextId: () => number
): BracketMatch[] {
  const participants: (BracketTeam | null)[] = [...group]
  if (participants.length % 2 !== 0) {
    participants.push(null)
  }
  const n = participants.length
  if (n < 2) return []

  const matches: BracketMatch[] = []
  const arr = [...participants]
  for (let round = 0; round < n - 1; round++) {
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i]
      const b = arr[n - 1 - i]
      if (a !== null && b !== null) {
        matches.push({
          id: nextId(),
          round: round + 1,
          bracket: 'group',
          groupId: groupIndex,
          team1: a,
          team2: b,
          winner: null,
          isBye: false,
          nextMatchId: null,
          nextSlot: null,
          loserNextMatchId: null,
          loserNextSlot: null
        })
      }
    }
    const fixed = arr[0]
    const rest = arr.slice(1)
    rest.unshift(rest.pop() as BracketTeam | null)
    arr.splice(0, arr.length, fixed, ...rest)
  }
  return matches
}
