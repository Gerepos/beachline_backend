import { BracketTeam } from './types'
import {
  assignPlacementPools,
  buildPlacementPoolMatches,
  buildBand,
  crossSeedBandParticipants
} from './placementBands'

function team(id: number, name: string): BracketTeam {
  return { id, name, seed: id }
}

function rankedGroup(letter: string, size: number): BracketTeam[] {
  return Array.from({ length: size }, (_, i) => team(0, `${letter}${i + 1}`)).map(
    (t, i) => ({ ...t, id: letter.charCodeAt(0) * 100 + i + 1 })
  )
}

describe('assignPlacementPools', () => {
  test('worked example: 4 groups of 4, poolDepth 3 -> pool 3 absorbs ranks 3 and 4', () => {
    const groups = ['A', 'B', 'C', 'D'].map((l) => rankedGroup(l, 4))
    const pools = assignPlacementPools(groups, 3)

    expect(pools).toHaveLength(3)
    expect(pools[0].map((t) => t.name)).toEqual(['A1', 'B1', 'C1', 'D1'])
    expect(pools[1].map((t) => t.name)).toEqual(['A2', 'B2', 'C2', 'D2'])
    // Order within a pool doesn't matter for round-robin play - membership does.
    expect(new Set(pools[2].map((t) => t.name))).toEqual(
      new Set(['A3', 'B3', 'C3', 'D3', 'A4', 'B4', 'C4', 'D4'])
    )
  })

  test('poolDepth = group size: one pool per rank, no folding', () => {
    const groups = ['A', 'B', 'C', 'D'].map((l) => rankedGroup(l, 4))
    const pools = assignPlacementPools(groups, 4)

    expect(pools).toHaveLength(4)
    pools.forEach((pool) => expect(pool).toHaveLength(4))
    expect(pools[3].map((t) => t.name)).toEqual(['A4', 'B4', 'C4', 'D4'])
  })

  test('uneven group sizes still place every team exactly once', () => {
    const groupX = rankedGroup('X', 3)
    const groupY = rankedGroup('Y', 2)
    const pools = assignPlacementPools([groupX, groupY], 2)

    expect(pools[0].map((t) => t.name)).toEqual(['X1', 'Y1'])
    // X3 has no rank-3 counterpart in the smaller group Y, folds into the last pool
    expect(new Set(pools[1].map((t) => t.name))).toEqual(new Set(['X2', 'Y2', 'X3']))
    const allTeams = pools.flat()
    expect(allTeams).toHaveLength(5)
    expect(new Set(allTeams.map((t) => t.id)).size).toBe(5)
  })

  test('rejects poolDepth < 2', () => {
    expect(() => assignPlacementPools([rankedGroup('A', 4)], 1)).toThrow()
  })
})

describe('buildPlacementPoolMatches', () => {
  test('generates round-robin matches per pool with the pool index as groupId', () => {
    const pools = [rankedGroup('A', 3), rankedGroup('B', 2)]
    let id = 0
    const matches = buildPlacementPoolMatches(pools, () => ++id)

    const pool0Matches = matches.filter((m) => m.groupId === 0)
    const pool1Matches = matches.filter((m) => m.groupId === 1)
    expect(pool0Matches).toHaveLength(3) // C(3,2)
    expect(pool1Matches).toHaveLength(1) // C(2,2)
    expect(matches.every((m) => m.bracket === 'group')).toBe(true)
  })
})

describe('crossSeedBandParticipants', () => {
  test('interleaves rank-major so top seeds meet late', () => {
    const higher = [team(1, 'H1'), team(2, 'H2')]
    const lower = [team(3, 'L1'), team(4, 'L2')]
    const result = crossSeedBandParticipants(higher, lower)

    expect(result.map((t) => t.name)).toEqual(['H1', 'L1', 'H2', 'L2'])
    expect(result.map((t) => t.seed)).toEqual([1, 2, 3, 4])
  })

  test('tolerates unequal-length pools', () => {
    const higher = [team(1, 'H1'), team(2, 'H2'), team(3, 'H3')]
    const lower = [team(4, 'L1')]
    const result = crossSeedBandParticipants(higher, lower)
    expect(result.map((t) => t.name)).toEqual(['H1', 'L1', 'H2', 'H3'])
  })
})

describe('buildBand', () => {
  function ids() {
    let id = 0
    return () => ++id
  }

  test('8 participants, no byes: full bracket + bronze wired to both semifinal losers', () => {
    const participants = Array.from({ length: 8 }, (_, i) => team(i + 1, `T${i + 1}`))
    const { matches, round1 } = buildBand(participants, 1, ids())

    expect(matches.every((m) => m.tier === 1)).toBe(true)
    expect(round1).toHaveLength(4)
    expect(round1.every((m) => !m.isBye)).toBe(true)

    const bronze = matches.find((m) => m.bracket === 'bronze')
    expect(bronze).toBeDefined()
    const semifinal = matches.filter((m) => m.round === 2 && m.bracket === 'winner')
    expect(semifinal).toHaveLength(2)
    semifinal.forEach((m) => {
      expect(m.loserNextMatchId).toBe(bronze?.id)
    })
    expect(new Set(semifinal.map((m) => m.loserNextSlot))).toEqual(new Set([1, 2]))
    // 4 (R1) + 2 (semis) + 1 (final) + 1 (bronze)
    expect(matches).toHaveLength(8)
  })

  test('4 participants: semifinal IS round 1, bronze wired to round-1 losers', () => {
    const participants = Array.from({ length: 4 }, (_, i) => team(i + 1, `T${i + 1}`))
    const { matches, round1 } = buildBand(participants, 1, ids())

    expect(round1).toHaveLength(2)
    const bronze = matches.find((m) => m.bracket === 'bronze')
    expect(bronze).toBeDefined()
    round1.forEach((m) => expect(m.loserNextMatchId).toBe(bronze?.id))
  })

  test('2 participants: single match, no bronze', () => {
    const participants = [team(1, 'T1'), team(2, 'T2')]
    const { matches, round1 } = buildBand(participants, 1, ids())

    expect(matches).toHaveLength(1)
    expect(round1).toHaveLength(1)
    expect(matches.find((m) => m.bracket === 'bronze')).toBeUndefined()
  })

  test('non-power-of-two participants: byes excluded from round1 losers', () => {
    const participants = Array.from({ length: 5 }, (_, i) => team(i + 1, `T${i + 1}`))
    const { matches, round1 } = buildBand(participants, 1, ids())

    const round1All = matches.filter((m) => m.round === 1)
    const byes = round1All.filter((m) => m.isBye)
    expect(round1.length + byes.length).toBe(round1All.length)
    expect(round1.every((m) => !m.isBye && m.team1 !== null && m.team2 !== null)).toBe(true)
  })

  test('rejects fewer than 2 participants', () => {
    expect(() => buildBand([team(1, 'T1')], 1, ids())).toThrow()
    expect(() => buildBand([], 1, ids())).toThrow()
  })
})

// End-to-end structural check of the full recursive cascade rule from the plan:
// band = (previous band's round-1 losers, if any) U (next pool, if any); repeat
// until fewer than 2 participants remain. Uses the 16-team / 4x4 groups /
// poolDepth=3 example. Match outcomes are simulated (loser = team2 of every
// real round-1 match) since this is pure bracket-shape logic, not scoring.
describe('full cascade (16 teams, 4x4 groups, poolDepth=3)', () => {
  test('terminates with every team resolved, no team lost or duplicated', () => {
    const groups = ['A', 'B', 'C', 'D'].map((l) => rankedGroup(l, 4))
    const pools = assignPlacementPools(groups, 3)
    expect(pools.map((p) => p.length)).toEqual([4, 4, 8])

    let id = 0
    const nextId = () => ++id
    const allMatches: ReturnType<typeof buildBand>['matches'] = []
    const seenTeamIds = new Set<number>()

    let tier = 1
    let participants = crossSeedBandParticipants(pools[0], pools[1])
    let nextPoolIndex = 2 // pool 3 (index 2) still waiting to join

    const bandSizes: number[] = []
    while (participants.length >= 2) {
      participants.forEach((t) => seenTeamIds.add(t.id))
      const { matches, round1 } = buildBand(participants, tier, nextId)
      allMatches.push(...matches)
      bandSizes.push(participants.length)

      const losers = round1.map((m) => m.team2 as BracketTeam)
      const nextPool = nextPoolIndex < pools.length ? pools[nextPoolIndex] : []
      nextPoolIndex++
      participants =
        nextPool.length > 0 ? crossSeedBandParticipants(losers, nextPool) : losers
      tier++
    }

    // Leftover after the cascade ends: at most 1 team (nothing to play for it).
    expect(participants.length).toBeLessThanOrEqual(1)
    if (participants.length === 1) seenTeamIds.add(participants[0].id)

    // Every one of the 16 original teams appears in exactly one band as a participant.
    expect(seenTeamIds.size).toBe(16)

    // band1 = pool1+pool2 (8), band2 = band1 round1 losers (4) + pool3 (8) = 12,
    // band3 = band2 round1 losers (4, no pool left) = 4, band4 = band3 round1
    // losers (2) = 2, then 1 leftover team with nothing left to play.
    expect(bandSizes).toEqual([8, 12, 4, 2])

    const bronzeMatches = allMatches.filter((m) => m.bracket === 'bronze')
    // A band gets a bronze match whenever it has a real semifinal round (>= 2
    // rounds total): band1 (8), band2 (12, byes only thin out round 1, the
    // round count/shape is unaffected) and band3 (4) all qualify. band4 (2
    // participants) has only a single round - no semifinal, no bronze.
    expect(bronzeMatches).toHaveLength(3)
  })

  test('scales to more/uneven groups (18 teams, 4 groups of 5,5,4,4), poolDepth 3', () => {
    const groups = [rankedGroup('A', 5), rankedGroup('B', 5), rankedGroup('C', 4), rankedGroup('D', 4)]
    const totalTeams = groups.reduce((sum, g) => sum + g.length, 0)
    expect(totalTeams).toBe(18)
    const pools = assignPlacementPools(groups, 3)
    // rank 1/2 pools = one per group (4 each); rank>=3 pool absorbs ranks 3,4,5
    expect(pools.map((p) => p.length)).toEqual([4, 4, 10])

    let id = 0
    const nextId = () => ++id
    const seenTeamIds = new Set<number>()
    let tier = 1
    let participants = crossSeedBandParticipants(pools[0], pools[1])
    let nextPoolIndex = 2
    let iterations = 0

    while (participants.length >= 2) {
      iterations++
      expect(iterations).toBeLessThan(20) // guard against a runaway/non-terminating cascade
      participants.forEach((t) => seenTeamIds.add(t.id))
      const { round1 } = buildBand(participants, tier, nextId)
      const losers = round1.map((m) => m.team2 as BracketTeam)
      const nextPool = nextPoolIndex < pools.length ? pools[nextPoolIndex] : []
      nextPoolIndex++
      participants = crossSeedBandParticipants(losers, nextPool)
      tier++
    }
    if (participants.length === 1) seenTeamIds.add(participants[0].id)

    expect(seenTeamIds.size).toBe(18)
    expect(participants.length).toBeLessThanOrEqual(1)
  })
})
