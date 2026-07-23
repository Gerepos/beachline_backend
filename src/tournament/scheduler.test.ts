import { BracketTeam } from './types'
import { buildSingleElimination } from './winnerBracket'
import { assignCourts } from './scheduler'

function makeTeams(n: number): BracketTeam[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    seed: i + 1
  }))
}

describe('assignCourts', () => {
  test('only assigns matches with both teams already known', () => {
    const matches = buildSingleElimination(makeTeams(8))
    const scheduled = assignCourts(matches, 2)
    const round1 = scheduled.filter((m) => m.round === 1)
    const round2 = scheduled.filter((m) => m.round === 2)
    round1.forEach((m) => expect(m.court).not.toBeNull())
    round2.forEach((m) => expect(m.court).toBeNull())
  })

  test('distributes matches evenly across courts', () => {
    const matches = buildSingleElimination(makeTeams(8))
    const scheduled = assignCourts(matches, 2)
    const perCourt = new Map<number, number>()
    scheduled
      .filter((m) => m.court !== null)
      .forEach((m) => perCourt.set(m.court!, (perCourt.get(m.court!) ?? 0) + 1))
    expect([...perCourt.values()]).toEqual([2, 2])
  })

  test('bye matches never get a court', () => {
    const matches = buildSingleElimination(makeTeams(13))
    const scheduled = assignCourts(matches, 3)
    scheduled.filter((m) => m.isBye).forEach((m) => expect(m.court).toBeNull())
  })

  test('rejects courtCount < 1', () => {
    const matches = buildSingleElimination(makeTeams(8))
    expect(() => assignCourts(matches, 0)).toThrow()
  })
})
