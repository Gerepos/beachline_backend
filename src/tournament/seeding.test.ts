import { generateSeedOrder, nextPowerOfTwo } from './seeding'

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
