import { BracketTeam } from './types'
import { buildDoubleElimination } from './doubleElimination'

function makeTeams(n: number): BracketTeam[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    seed: i + 1
  }))
}

describe('buildDoubleElimination', () => {
  test('8 teams: winner + loser + grand final wired up, unique ids', () => {
    const matches = buildDoubleElimination(makeTeams(8))
    const ids = matches.map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)

    const winner = matches.filter((m) => m.bracket === 'winner')
    const loser = matches.filter((m) => m.bracket === 'loser')
    const grandFinal = matches.filter((m) => m.bracket === 'grand_final')

    expect(winner).toHaveLength(7) // n-1
    expect(loser).toHaveLength(6) // bracketSize - 2
    expect(grandFinal).toHaveLength(1)
  })

  test('every winner-bracket match has a loser destination (except grand final)', () => {
    const matches = buildDoubleElimination(makeTeams(8))
    const winner = matches.filter((m) => m.bracket === 'winner')
    winner.forEach((m) => {
      expect(m.loserNextMatchId).not.toBeNull()
    })
  })

  test('grand final receives both the WB and LB champion', () => {
    const matches = buildDoubleElimination(makeTeams(8))
    const grandFinal = matches.find((m) => m.bracket === 'grand_final')!
    const feeders = matches.filter((m) => m.nextMatchId === grandFinal.id)
    expect(feeders).toHaveLength(2)
    expect(feeders.map((m) => m.bracket).sort()).toEqual(['loser', 'winner'])
  })

  test('16 teams with byes does not throw and stays internally consistent', () => {
    const matches = buildDoubleElimination(makeTeams(11))
    const ids = matches.map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
    const grandFinal = matches.find((m) => m.bracket === 'grand_final')
    expect(grandFinal).toBeDefined()
  })
})
