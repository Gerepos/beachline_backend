import request from 'supertest'
import { Express } from 'express'
import { setupExpressServer } from '../server'
import Pool from '../../db/pool'

let server: Express
beforeAll(async () => {
  server = await setupExpressServer()
})

afterAll(() => {
  Pool.end()
})

function eightTeams(prefix: string) {
  return Array.from({ length: 8 }, (_, i) => ({
    player1_name: `${prefix}${i + 1}a`,
    player2_name: `${prefix}${i + 1}b`
  }))
}

describe('POST /tournaments', () => {
  test('rejects fewer than 8 teams', async () => {
    const res = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-2',
        password: 'short-code',
        adminCode: 'admin-short-code',
        format: 'single_elim',
        court_count: 2,
        teams: eightTeams('x').slice(0, 3)
      })
    expect(res.status).toBe(400)
  })

  test('creates a single_elim tournament and its bracket is retrievable', async () => {
    const code = `code-single-${Date.now()}`
    const createRes = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-2',
        password: code,
        adminCode: `admin-${code}`,
        format: 'single_elim',
        court_count: 2,
        teams: eightTeams('single')
      })
    expect(createRes.status).toBe(201)
    expect(createRes.body.format).toBe('single_elim')

    const getRes = await request(server).get(`/tournaments/${code}`)
    expect(getRes.status).toBe(200)
    expect(getRes.body.teams).toHaveLength(8)
    expect(getRes.body.matches).toHaveLength(7)
    const round1 = getRes.body.matches.filter(
      (m: { round: number }) => m.round === 1
    )
    expect(round1).toHaveLength(4)
    round1.forEach((m: { court_number: number | null }) => {
      expect(m.court_number).not.toBeNull()
    })
  })

  test('creates a double_elim tournament with winner/loser/grand_final matches', async () => {
    const code = `code-double-${Date.now()}`
    const createRes = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-2',
        password: code,
        adminCode: `admin-${code}`,
        format: 'double_elim',
        court_count: 3,
        teams: eightTeams('double')
      })
    expect(createRes.status).toBe(201)

    const getRes = await request(server).get(`/tournaments/${code}`)
    const brackets = new Set(
      getRes.body.matches.map((m: { bracket: string }) => m.bracket)
    )
    expect(brackets).toEqual(new Set(['winner', 'loser', 'grand_final']))
  })

  test('creates a groups_ko tournament with grouped teams', async () => {
    const code = `code-groups-${Date.now()}`
    const createRes = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-4',
        password: code,
        adminCode: `admin-${code}`,
        format: 'groups_ko',
        court_count: 2,
        groupCount: 2,
        qualifiersPerGroup: 2,
        teams: eightTeams('group')
      })
    expect(createRes.status).toBe(201)

    const getRes = await request(server).get(`/tournaments/${code}`)
    expect(getRes.body.groups).toHaveLength(2)
    // Before any group result the tournament is group-only (no KO yet).
    getRes.body.matches.forEach(
      (m: { bracket: string; group_id: number | null }) => {
        expect(m.bracket).toBe('group')
        expect(m.group_id).not.toBeNull()
      }
    )
  })

  test('groups_ko without qualifiersPerGroup is rejected', async () => {
    const res = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-4',
        password: `code-groups-noq-${Date.now()}`,
        adminCode: 'admin-noq',
        format: 'groups_ko',
        court_count: 2,
        groupCount: 2,
        teams: eightTeams('noq')
      })
    expect(res.status).toBe(400)
  })

  test('groups_ko generates a knockout stage once all group matches are done', async () => {
    // 4 groups of 2 with top 1 qualifying: only 4 group matches to play, so the
    // test stays light while still exercising the group -> knockout transition.
    const code = `code-groupsko-full-${Date.now()}`
    const adminCode = `admin-${code}`
    await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-4',
        password: code,
        adminCode,
        format: 'groups_ko',
        court_count: 2,
        groupCount: 4,
        qualifiersPerGroup: 1,
        teams: eightTeams('gk')
      })

    let getRes = await request(server).get(`/tournaments/${code}`)
    const groupMatches = getRes.body.matches.filter(
      (m: { bracket: string }) => m.bracket === 'group'
    )
    expect(
      getRes.body.matches.every((m: { bracket: string }) => m.bracket === 'group')
    ).toBe(true)

    for (const m of groupMatches) {
      await request(server)
        .post(`/matches/${m.match_id}/result`)
        .send({ points_team1: 21, points_team2: 10, code: adminCode })
      await request(server)
        .post(`/matches/${m.match_id}/result`)
        .send({ points_team1: 21, points_team2: 10, code: adminCode })
    }

    getRes = await request(server).get(`/tournaments/${code}`)
    const koMatches = getRes.body.matches.filter(
      (m: { bracket: string }) => m.bracket !== 'group'
    )
    // 4 groups x top 1 = 4 qualifiers -> single elimination = 3 matches
    expect(koMatches.filter((m: { bracket: string }) => m.bracket === 'winner')).toHaveLength(3)
    koMatches.forEach((m: { team1_id: number | null; team2_id: number | null; round: number }) => {
      if (m.round === 1) {
        expect(m.team1_id).not.toBeNull()
        expect(m.team2_id).not.toBeNull()
      }
    })
  }, 20000)

  test('participant type "team" allows single-name entries', async () => {
    const code = `code-team-${Date.now()}`
    const namedTeams = Array.from({ length: 8 }, (_, i) => ({
      player1_name: `Team ${i + 1}`
    }))
    const createRes = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-2',
        password: code,
        adminCode: `admin-${code}`,
        format: 'single_elim',
        court_count: 2,
        participantType: 'team',
        teams: namedTeams
      })
    expect(createRes.status).toBe(201)

    const getRes = await request(server).get(`/tournaments/${code}`)
    expect(getRes.body.teams).toHaveLength(8)
    getRes.body.teams.forEach((t: { player2_name: string | null }) =>
      expect(t.player2_name).toBeNull()
    )
  })

  test('"2 Spieler" mode rejects a team without a second player', async () => {
    const teams = Array.from({ length: 8 }, (_, i) => ({
      player1_name: `A${i}`,
      player2_name: `B${i}`
    }))
    teams[0].player2_name = ''
    const res = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-2',
        password: `code-noteam-${Date.now()}`,
        adminCode: 'admin-noteam',
        format: 'single_elim',
        court_count: 2,
        participantType: 'players',
        teams
      })
    expect(res.status).toBe(400)
  })

  test('unknown code returns 404', async () => {
    const res = await request(server).get('/tournaments/does-not-exist')
    expect(res.status).toBe(404)
  })

  test('"2 Spieler" mode is rejected for sportType "hall"', async () => {
    const res = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-2',
        password: `code-hall-players-${Date.now()}`,
        adminCode: 'admin-hall-players',
        format: 'single_elim',
        court_count: 2,
        sportType: 'hall',
        participantType: 'players',
        teams: eightTeams('hallplayers')
      })
    expect(res.status).toBe(400)
  })

  test('sportType "hall" strips dvv/wvv points and defaults points_per_set to 25', async () => {
    const code = `code-hall-${Date.now()}`
    const teams = Array.from({ length: 8 }, (_, i) => ({
      player1_name: `Hallenteam ${i + 1}`,
      dvv_points: 5,
      wvv_points: 500
    }))
    const createRes = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-2',
        password: code,
        adminCode: `admin-${code}`,
        format: 'single_elim',
        court_count: 2,
        sportType: 'hall',
        participantType: 'team',
        teams
      })
    expect(createRes.status).toBe(201)
    expect(createRes.body.sport_type).toBe('hall')
    expect(createRes.body.points_per_set).toBe(25)
    expect(createRes.body.deciding_set_points).toBe(15)
    expect(createRes.body.sets_to_win).toBe(2)

    const getRes = await request(server).get(`/tournaments/${code}`)
    getRes.body.teams.forEach((t: { dvv_points: number | null; wvv_points: number | null }) => {
      expect(t.dvv_points).toBeNull()
      expect(t.wvv_points).toBeNull()
    })
  })

  test('invalid setsToWin is rejected', async () => {
    const res = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-2',
        password: `code-badsets-${Date.now()}`,
        adminCode: 'admin-badsets',
        format: 'single_elim',
        court_count: 2,
        setsToWin: 4,
        teams: eightTeams('badsets')
      })
    expect(res.status).toBe(400)
  })
})

describe('POST /tournaments - groups_ko_tiered', () => {
  function nineTeams(prefix: string) {
    return Array.from({ length: 9 }, (_, i) => ({ player1_name: `${prefix}${i + 1}` }))
  }

  async function playMatch(matchId: number, adminCode: string) {
    await request(server)
      .post(`/matches/${matchId}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })
    await request(server)
      .post(`/matches/${matchId}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })
  }

  async function playPending(
    code: string,
    adminCode: string,
    filter: (m: { status: string; team1_id: number | null; team2_id: number | null }) => boolean
  ) {
    const before = await request(server).get(`/tournaments/${code}`)
    const toPlay = before.body.matches.filter(
      (m: { status: string; team1_id: number | null; team2_id: number | null }) =>
        m.status === 'pending' && m.team1_id !== null && m.team2_id !== null && filter(m)
    )
    for (const m of toPlay) {
      await playMatch(m.match_id, adminCode)
    }
    return request(server).get(`/tournaments/${code}`)
  }

  test('rejects poolDepth outside [2, largest phase-1 group]', async () => {
    const res = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-3',
        password: `code-tiered-badpool-${Date.now()}`,
        adminCode: 'admin-tiered-badpool',
        format: 'groups_ko_tiered',
        court_count: 3,
        participantType: 'team',
        groupCount: 3,
        poolDepth: 4, // groups of 3 -> max valid poolDepth is 3
        teams: nineTeams('tbp')
      })
    expect(res.status).toBe(400)
  })

  test('phase 1 -> placement pools -> band 1 -> band 2 (merging with the next pool)', async () => {
    const code = `code-tiered-${Date.now()}`
    const adminCode = `admin-${code}`
    const createRes = await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-3',
        password: code,
        adminCode,
        format: 'groups_ko_tiered',
        court_count: 3,
        participantType: 'team',
        groupCount: 3,
        poolDepth: 3,
        teams: nineTeams('tier')
      })
    expect(createRes.status).toBe(201)
    expect(createRes.body.pool_depth).toBe(3)

    let bracket = await request(server).get(`/tournaments/${code}`)
    expect(bracket.body.groups).toHaveLength(3)
    expect(bracket.body.groups.every((g: { phase: number }) => g.phase === 1)).toBe(true)
    expect(bracket.body.matches).toHaveLength(9) // 3 groups of 3 -> 3 matches each

    // Play out phase 1 -> should transition into 3 placement pools (phase 2).
    bracket = await playPending(code, adminCode, () => true)
    const phase2Groups = bracket.body.groups.filter((g: { phase: number }) => g.phase === 2)
    expect(phase2Groups).toHaveLength(3)
    const phase2Matches = bracket.body.matches.filter((m: { group_id: number | null }) =>
      phase2Groups.some((g: { group_id: number }) => g.group_id === m.group_id)
    )
    expect(phase2Matches).toHaveLength(9) // 3 pools of 3 -> 3 matches each
    expect(bracket.body.matches.filter((m: { tier: number | null }) => m.tier !== null)).toHaveLength(0)

    // Play out phase 2 -> should transition into band 1 (pool 1 + pool 2, 6 participants).
    bracket = await playPending(code, adminCode, (m) =>
      phase2Groups.some((g: { group_id: number }) => g.group_id === (m as { group_id?: number }).group_id)
    )
    const band1Matches = bracket.body.matches.filter((m: { tier: number | null }) => m.tier === 1)
    expect(band1Matches.length).toBeGreaterThan(0)
    expect(band1Matches.every((m: { bracket: string }) => m.bracket === 'winner' || m.bracket === 'bronze')).toBe(
      true
    )

    // Play out band 1's round 1 -> should transition into band 2 (round-1 losers + pool 3).
    bracket = await playPending(code, adminCode, (m) => (m as { tier?: number; round?: number }).tier === 1 && (m as { round?: number }).round === 1)
    const band2Matches = bracket.body.matches.filter((m: { tier: number | null }) => m.tier === 2)
    expect(band2Matches.length).toBeGreaterThan(0)
  }, 90000)

  test('undo is rejected once a downstream stage was generated from it', async () => {
    const code = `code-tiered-undo-${Date.now()}`
    const adminCode = `admin-${code}`
    await request(server)
      .post('/tournaments')
      .send({
        start: new Date().toISOString(),
        courts: '1-3',
        password: code,
        adminCode,
        format: 'groups_ko_tiered',
        court_count: 3,
        participantType: 'team',
        groupCount: 3,
        poolDepth: 3,
        teams: nineTeams('tundo')
      })

    let bracket = await playPending(code, adminCode, () => true) // finishes phase 1 -> generates phase 2
    const phase1Match = bracket.body.matches.find(
      (m: { status: string; group_id: number | null }) =>
        m.status === 'done' &&
        bracket.body.groups.find((g: { group_id: number; phase: number }) => g.group_id === m.group_id)
          ?.phase === 1
    )
    expect(phase1Match).toBeDefined()

    const undoRes = await request(server)
      .post(`/matches/${phase1Match.match_id}/undo`)
      .send({ code: adminCode })
    expect(undoRes.status).toBe(400)
  }, 20000)
})
