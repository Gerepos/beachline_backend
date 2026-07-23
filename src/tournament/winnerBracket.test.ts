import { BracketTeam } from './types'
import { buildSingleElimination } from './winnerBracket'

function makeTeams(n: number): BracketTeam[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    seed: i + 1
  }))
}

describe('buildSingleElimination', () => {
  test('8 teams: 7 real matches, no byes', () => {
    const matches = buildSingleElimination(makeTeams(8))
    expect(matches).toHaveLength(7)
    expect(matches.filter((m) => m.isBye)).toHaveLength(0)
    expect(matches.filter((m) => m.round === 1)).toHaveLength(4)
    expect(matches.filter((m) => m.round === 3)).toHaveLength(1)
  })

  test('13 teams: byes fill up to next power of two, no double-bye', () => {
    const matches = buildSingleElimination(makeTeams(13))
    const round1 = matches.filter((m) => m.round === 1)
    expect(round1).toHaveLength(8) // bracketSize 16 / 2
    const byes = round1.filter((m) => m.isBye)
    expect(byes).toHaveLength(3) // 16 - 13
    byes.forEach((m) => {
      expect(m.winner).not.toBeNull()
      expect(m.team1 === null || m.team2 === null).toBe(true)
    })
    // no match with both slots empty
    expect(round1.some((m) => m.team1 === null && m.team2 === null)).toBe(false)
  })

  test('no team plays itself', () => {
    const matches = buildSingleElimination(makeTeams(16))
    matches.forEach((m) => {
      if (m.team1 && m.team2) {
        expect(m.team1.id).not.toBe(m.team2.id)
      }
    })
  })

  test('bracket links round1 winners into round2 slots', () => {
    const matches = buildSingleElimination(makeTeams(8))
    const round1 = matches.filter((m) => m.round === 1)
    round1.forEach((m) => {
      expect(m.nextMatchId).not.toBeNull()
    })
  })
})
