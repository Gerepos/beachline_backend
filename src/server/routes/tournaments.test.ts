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
        format: 'groups_ko',
        court_count: 2,
        groupCount: 2,
        teams: eightTeams('group')
      })
    expect(createRes.status).toBe(201)

    const getRes = await request(server).get(`/tournaments/${code}`)
    expect(getRes.body.groups).toHaveLength(2)
    getRes.body.matches.forEach(
      (m: { bracket: string; group_id: number | null }) => {
        expect(m.bracket).toBe('group')
        expect(m.group_id).not.toBeNull()
      }
    )
  })

  test('unknown code returns 404', async () => {
    const res = await request(server).get('/tournaments/does-not-exist')
    expect(res.status).toBe(404)
  })
})
