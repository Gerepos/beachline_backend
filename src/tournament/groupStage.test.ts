import { BracketTeam } from './types'
import { buildGroupStage } from './groupStage'

function makeTeams(n: number): BracketTeam[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    seed: i + 1
  }))
}

describe('buildGroupStage', () => {
  test('splits teams into the requested number of groups', () => {
    const { groups } = buildGroupStage(makeTeams(12), 3)
    expect(groups).toHaveLength(3)
    expect(groups.flat()).toHaveLength(12)
  })

  test('every team in a group plays every other team in that group exactly once', () => {
    const { groups, matches } = buildGroupStage(makeTeams(9), 3)
    groups.forEach((group, groupIndex) => {
      const groupMatches = matches.filter((m) => m.groupId === groupIndex)
      const expectedCount = (group.length * (group.length - 1)) / 2
      expect(groupMatches).toHaveLength(expectedCount)

      const pairs = new Set(
        groupMatches.map((m) => [m.team1!.id, m.team2!.id].sort().join('-'))
      )
      expect(pairs.size).toBe(expectedCount)
    })
  })

  test('odd-sized group still produces valid round robin (bye sits out per round)', () => {
    const { groups, matches } = buildGroupStage(makeTeams(7), 1)
    const groupMatches = matches.filter((m) => m.groupId === 0)
    expect(groupMatches).toHaveLength(
      (groups[0].length * (groups[0].length - 1)) / 2
    )
  })
})
