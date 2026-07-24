import request from 'supertest'
import { Express } from 'express'
import { setupExpressServer } from './server'

let server: Express
beforeAll(async () => {
  server = await setupExpressServer()
})

describe('GET /api', () => {
  it('should return 200 & hello world', (done) => {
    request(server)
      .get(`/api`)
      .expect('Content-Type', /json/)
      .expect(200)
      .end(function (err, res) {
        if (err) return done(err)
        expect(res.body).toContain('Hello World!')
        console.log(res.body)
        return done()
      })
  })
})
