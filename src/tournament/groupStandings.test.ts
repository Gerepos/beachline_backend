import { computeGroupStandings, selectSeededQualifiers } from './groupStandings'

describe('computeGroupStandings', () => {
  const teams = [
    { team_id: 1, group_id: 10, name: 'A1' },
    { team_id: 2, group_id: 10, name: 'A2' },
    { team_id: 3, group_id: 10, name: 'A3' }
  ]
  const matches = [
    { match_id: 100, group_id: 10, bracket: 'group', team1_id: 1, team2_id: 2, winner_id: 1, status: 'done' },
    { match_id: 101, group_id: 10, bracket: 'group', team1_id: 1, team2_id: 3, winner_id: 1, status: 'done' },
    { match_id: 102, group_id: 10, bracket: 'group', team1_id: 3, team2_id: 2, winner_id: 3, status: 'done' }
  ]
  const sets = [
    { match_id: 100, points_team1: 21, points_team2: 10, voided: false },
    { match_id: 101, points_team1: 21, points_team2: 15, voided: false },
    { match_id: 102, points_team1: 21, points_team2: 12, voided: false }
  ]

  test('orders a group by wins, then point differential', () => {
    const [g] = computeGroupStandings(teams, [10], matches, sets)
    expect(g.rows.map((r) => r.teamId)).toEqual([1, 3, 2])
    expect(g.rows[0]).toMatchObject({ teamId: 1, wins: 2, diff: 17 })
    expect(g.rows[1]).toMatchObject({ teamId: 3, wins: 1, diff: 3 })
    expect(g.rows[2]).toMatchObject({ teamId: 2, wins: 0, diff: -20 })
  })

  test('ignores voided sets and undecided matches', () => {
    const withNoise = [
      ...matches,
      { match_id: 103, group_id: 10, bracket: 'group', team1_id: 2, team2_id: 3, winner_id: null, status: 'live' }
    ]
    const noisySets = [
      ...sets,
      { match_id: 103, points_team1: 21, points_team2: 0, voided: true }
    ]
    const [g] = computeGroupStandings(teams, [10], withNoise, noisySets)
    expect(g.rows.map((r) => r.teamId)).toEqual([1, 3, 2])
  })
})

describe('selectSeededQualifiers', () => {
  test('rank-major cross seeding across groups', () => {
    const standings = [
      { groupId: 10, rows: [
        { teamId: 1, wins: 2, diff: 0 },
        { teamId: 2, wins: 1, diff: 0 },
        { teamId: 3, wins: 0, diff: 0 }
      ] },
      { groupId: 20, rows: [
        { teamId: 4, wins: 2, diff: 0 },
        { teamId: 5, wins: 1, diff: 0 },
        { teamId: 6, wins: 0, diff: 0 }
      ] }
    ]
    const names = new Map([[1, 'a'], [2, 'b'], [4, 'c'], [5, 'd']])
    const q = selectSeededQualifiers(standings, names, 2)
    expect(q.map((t) => t.id)).toEqual([1, 4, 2, 5])
    expect(q.map((t) => t.seed)).toEqual([1, 2, 3, 4])
  })
})
