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
})
