import { setWinner, matchWinner, totalPoints } from './scoring'

describe('setWinner', () => {
  test('team1 wins a set', () => {
    expect(
      setWinner({ set_number: 1, points_team1: 21, points_team2: 18 })
    ).toBe(1)
  })

  test('team2 wins a set', () => {
    expect(
      setWinner({ set_number: 1, points_team1: 15, points_team2: 21 })
    ).toBe(2)
  })

  test('a tied set is invalid', () => {
    expect(() =>
      setWinner({ set_number: 1, points_team1: 20, points_team2: 20 })
    ).toThrow()
  })

  test('21:20 is not decided yet - needs a 2 point lead', () => {
    expect(() =>
      setWinner({ set_number: 1, points_team1: 21, points_team2: 20 })
    ).toThrow()
  })

  test('22:20 wins with the required 2 point lead', () => {
    expect(
      setWinner({ set_number: 1, points_team1: 22, points_team2: 20 })
    ).toBe(1)
  })

  test('deadlock keeps extending: 25:23 wins', () => {
    expect(
      setWinner({ set_number: 1, points_team1: 23, points_team2: 25 })
    ).toBe(2)
  })

  test('below 21 points never wins a regular set, even with a 2 point lead', () => {
    expect(() =>
      setWinner({ set_number: 1, points_team1: 15, points_team2: 13 })
    ).toThrow()
  })

  test('deciding 3rd set only needs 15 points', () => {
    expect(
      setWinner({ set_number: 3, points_team1: 15, points_team2: 13 })
    ).toBe(1)
  })

  test('deciding 3rd set: 15:14 is not enough, still needs a 2 point lead', () => {
    expect(() =>
      setWinner({ set_number: 3, points_team1: 15, points_team2: 14 })
    ).toThrow()
  })

  test('negative points are rejected', () => {
    expect(() =>
      setWinner({ set_number: 1, points_team1: -1, points_team2: 5 })
    ).toThrow()
  })

  test('non-integer points are rejected', () => {
    expect(() =>
      setWinner({ set_number: 1, points_team1: 21.5, points_team2: 18 })
    ).toThrow()
  })

  test('custom pointsPerSet applies to regular sets', () => {
    expect(
      setWinner(
        { set_number: 1, points_team1: 25, points_team2: 20 },
        { pointsPerSet: 25 }
      )
    ).toBe(1)
    expect(() =>
      setWinner(
        { set_number: 1, points_team1: 21, points_team2: 18 },
        { pointsPerSet: 25 }
      )
    ).toThrow()
  })

  test('best-of-1: set 1 is not a deciding set, uses pointsPerSet not decidingSetPoints', () => {
    expect(
      setWinner(
        { set_number: 1, points_team1: 21, points_team2: 18 },
        { setsToWin: 1, decidingSetPoints: 10 }
      )
    ).toBe(1)
    expect(() =>
      setWinner(
        { set_number: 1, points_team1: 10, points_team2: 8 },
        { setsToWin: 1, decidingSetPoints: 10 }
      )
    ).toThrow()
  })

  test('best-of-5: set 5 is the deciding set', () => {
    expect(
      setWinner(
        { set_number: 5, points_team1: 15, points_team2: 12 },
        { setsToWin: 3, decidingSetPoints: 15 }
      )
    ).toBe(1)
    expect(() =>
      setWinner(
        { set_number: 4, points_team1: 15, points_team2: 12 },
        { setsToWin: 3, decidingSetPoints: 15 }
      )
    ).toThrow()
  })
})

describe('matchWinner', () => {
  test('undecided with only one set played', () => {
    const sets = [{ set_number: 1, points_team1: 21, points_team2: 15 }]
    expect(matchWinner(sets)).toBeNull()
  })

  test('team1 wins in straight sets', () => {
    const sets = [
      { set_number: 1, points_team1: 21, points_team2: 15 },
      { set_number: 2, points_team1: 21, points_team2: 18 }
    ]
    expect(matchWinner(sets)).toBe(1)
  })

  test('team2 wins after dropping the first set', () => {
    const sets = [
      { set_number: 1, points_team1: 21, points_team2: 18 },
      { set_number: 2, points_team1: 15, points_team2: 21 },
      { set_number: 3, points_team1: 10, points_team2: 15 }
    ]
    expect(matchWinner(sets)).toBe(2)
  })

  test('best-of-1: a single set decides the match', () => {
    const sets = [{ set_number: 1, points_team1: 21, points_team2: 18 }]
    expect(matchWinner(sets, { setsToWin: 1 })).toBe(1)
  })

  test('best-of-5: needs three sets, deciding set 5 uses decidingSetPoints', () => {
    const sets = [
      { set_number: 1, points_team1: 25, points_team2: 20 },
      { set_number: 2, points_team1: 20, points_team2: 25 },
      { set_number: 3, points_team1: 25, points_team2: 22 },
      { set_number: 4, points_team1: 18, points_team2: 25 },
      { set_number: 5, points_team1: 15, points_team2: 10 }
    ]
    const rules = { pointsPerSet: 25, decidingSetPoints: 15, setsToWin: 3 }
    expect(matchWinner(sets, rules)).toBe(1)
  })
})

describe('totalPoints', () => {
  test('sums points across all sets', () => {
    const sets = [
      { set_number: 1, points_team1: 21, points_team2: 15 },
      { set_number: 2, points_team1: 18, points_team2: 21 },
      { set_number: 3, points_team1: 15, points_team2: 10 }
    ]
    expect(totalPoints(sets)).toEqual({ team1: 54, team2: 46 })
  })
})
