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

async function createTournament(prefix: string) {
  const code = `${prefix}-${Date.now()}`
  const adminCode = `admin-${prefix}-${Date.now()}`
  await request(server)
    .post('/tournaments')
    .send({
      start: new Date().toISOString(),
      courts: '1-2',
      password: code,
      adminCode,
      format: 'single_elim',
      court_count: 2,
      teams: eightTeams(prefix)
    })
  const getRes = await request(server).get(`/tournaments/${code}`)
  return { code, adminCode, ...getRes.body }
}

describe('POST /matches/:id/result', () => {
  test('rejects a write with a wrong admin code (403)', async () => {
    const { matches } = await createTournament('res-noauth')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)
    const res = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 15, code: 'wrong-code' })
    expect(res.status).toBe(403)
  })

  test('rejects a request without a code (400)', async () => {
    const { matches } = await createTournament('res-nocode')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)
    const res = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 15 })
    expect(res.status).toBe(400)
  })

  test('the view code cannot write, the admin code can', async () => {
    const { code, adminCode, matches } = await createTournament('res-roles')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)

    const viewRes = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 15, code })
    expect(viewRes.status).toBe(403)

    const adminRes = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 15, code: adminCode })
    expect(adminRes.status).toBe(200)
  })

  test('rejects a tied set', async () => {
    const { adminCode, matches } = await createTournament('res-tie')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)
    const res = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 20, points_team2: 20, code: adminCode })
    expect(res.status).toBe(400)
  })

  test('rejects negative points', async () => {
    const { adminCode, matches } = await createTournament('res-negative')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)
    const res = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: -1, points_team2: 15, code: adminCode })
    expect(res.status).toBe(400)
  })

  test('rejects non-integer points', async () => {
    const { adminCode, matches } = await createTournament('res-fraction')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)
    const res = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21.5, points_team2: 15, code: adminCode })
    expect(res.status).toBe(400)
  })

  test('rejects entering a result for a match whose teams are not both known', async () => {
    const { adminCode, matches } = await createTournament('res-tbd')
    const round2Match = matches.find((m: { round: number }) => m.round === 2)
    const res = await request(server)
      .post(`/matches/${round2Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 15, code: adminCode })
    expect(res.status).toBe(400)
  })

  test('two sets to love decides the match and advances the winner', async () => {
    const { code, adminCode, matches } = await createTournament('res-win')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)

    let res = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 18, code: adminCode })
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('live')
    expect(res.body.winner_id).toBeNull()

    res = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 15, code: adminCode })
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('done')
    expect(res.body.winner_id).toBe(round1Match.team1_id)

    const bracket = await request(server).get(`/tournaments/${code}`)
    const nextMatch = bracket.body.matches.find(
      (m: { match_id: number }) => m.match_id === round1Match.next_match_id
    )
    const slotColumn = round1Match.next_slot === 1 ? 'team1_id' : 'team2_id'
    expect(nextMatch[slotColumn]).toBe(round1Match.team1_id)
  })

  test('cannot add a result once the match is already done', async () => {
    const { adminCode, matches } = await createTournament('res-done')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)
    await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })
    await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })

    const res = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })
    expect(res.status).toBe(400)
  })
})

describe('POST /matches/:id/undo', () => {
  test('rejects undo with a wrong admin code (403)', async () => {
    const { adminCode, matches } = await createTournament('undo-noauth')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)
    await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })

    const res = await request(server)
      .post(`/matches/${round1Match.match_id}/undo`)
      .send({ code: 'wrong-code' })
    expect(res.status).toBe(403)
  })

  test('undoes the last set and clears the decided winner', async () => {
    const { adminCode, matches } = await createTournament('undo-basic')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)

    await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })
    await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })

    const undoRes = await request(server)
      .post(`/matches/${round1Match.match_id}/undo`)
      .send({ code: adminCode })
    expect(undoRes.status).toBe(200)
    expect(undoRes.body.status).toBe('live')
    expect(undoRes.body.winner_id).toBeNull()

    const again = await request(server)
      .post(`/matches/${round1Match.match_id}/result`)
      .send({ points_team1: 12, points_team2: 21, code: adminCode })
    expect(again.status).toBe(200)
  })

  test('rejects undo once the next round already has a result', async () => {
    const { adminCode, matches } = await createTournament('undo-locked')
    const round1Matches = matches.filter(
      (m: { round: number }) => m.round === 1
    )

    for (const m of round1Matches.slice(0, 2)) {
      await request(server)
        .post(`/matches/${m.match_id}/result`)
        .send({ points_team1: 21, points_team2: 5, code: adminCode })
      await request(server)
        .post(`/matches/${m.match_id}/result`)
        .send({ points_team1: 21, points_team2: 5, code: adminCode })
    }

    const round2Match = matches.find(
      (m: { round: number; match_id: number }) =>
        m.round === 2 && m.match_id === round1Matches[0].next_match_id
    )
    await request(server)
      .post(`/matches/${round2Match.match_id}/result`)
      .send({ points_team1: 21, points_team2: 10, code: adminCode })

    const undoRes = await request(server)
      .post(`/matches/${round1Matches[0].match_id}/undo`)
      .send({ code: adminCode })
    expect(undoRes.status).toBe(400)
  })

  test('rejects undo when there is nothing to undo', async () => {
    const { adminCode, matches } = await createTournament('undo-empty')
    const round1Match = matches.find((m: { round: number }) => m.round === 1)
    const res = await request(server)
      .post(`/matches/${round1Match.match_id}/undo`)
      .send({ code: adminCode })
    expect(res.status).toBe(400)
  })
})
