import { BracketTeam } from './types'

export function nextPowerOfTwo(n: number): number {
  let p = 1
  while (p < n) p *= 2
  return p
}

// Standard bracket seed order (1 vs N, 2 vs N-1, ...) so top seeds meet as late as possible.
export function generateSeedOrder(size: number): number[] {
  if (size < 1 || (size & (size - 1)) !== 0) {
    throw new Error('size must be a power of two')
  }
  let seeds = [1]
  while (seeds.length < size) {
    const s = seeds.length * 2
    const next: number[] = []
    for (const seed of seeds) {
      next.push(seed, s + 1 - seed)
    }
    seeds = next
  }
  return seeds
}

export function sortBySeed(teams: BracketTeam[]): BracketTeam[] {
  return [...teams].sort((a, b) => a.seed - b.seed)
}
