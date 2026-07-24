import { generateSeedOrder, nextPowerOfTwo, compareSeedPoints } from './seeding'

describe('nextPowerOfTwo', () => {
  test.each([
    [8, 8],
    [13, 16],
    [16, 16],
    [1, 1],
    [9, 16]
  ])('%i -> %i', (input, expected) => {
    expect(nextPowerOfTwo(input)).toBe(expected)
  })
})

describe('generateSeedOrder', () => {
  test('size 8 matches standard bracket seed order', () => {
    expect(generateSeedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6])
  })

  test('every seed 1..size appears exactly once', () => {
    const order = generateSeedOrder(16)
    expect([...order].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 16 }, (_, i) => i + 1)
    )
  })

  test('rejects non power of two', () => {
    expect(() => generateSeedOrder(6)).toThrow()
  })
})

describe('compareSeedPoints', () => {
  test('1 DVV point outranks any WVV total', () => {
    // a (1 DVV) must sort before b (9999 WVV) -> negative
    expect(
      compareSeedPoints(
        { dvv_points: 1, wvv_points: 0 },
        { dvv_points: 0, wvv_points: 9999 }
      )
    ).toBeLessThan(0)
  })

  test('WVV only breaks ties when DVV is equal', () => {
    expect(
      compareSeedPoints(
        { dvv_points: 2, wvv_points: 10 },
        { dvv_points: 2, wvv_points: 50 }
      )
    ).toBeGreaterThan(0) // b has more WVV at equal DVV -> b ranks first
  })

  test('more DVV always wins regardless of WVV', () => {
    expect(
      compareSeedPoints(
        { dvv_points: 3, wvv_points: 0 },
        { dvv_points: 2, wvv_points: 100000 }
      )
    ).toBeLessThan(0)
  })

  test('missing points count as zero', () => {
    expect(compareSeedPoints({ wvv_points: 5 }, {})).toBeLessThan(0)
    expect(compareSeedPoints({ dvv_points: 1 }, { wvv_points: 999 })).toBeLessThan(0)
  })
})
