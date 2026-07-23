import { createServer } from 'http'
import { AddressInfo } from 'net'
import WebSocket from 'ws'
import { attachRealtime, broadcastMatchUpdate } from './realtime'

function waitForMessage(socket: WebSocket): Promise<unknown> {
  return new Promise((resolve) => {
    socket.once('message', (raw) => resolve(JSON.parse(raw.toString())))
  })
}

function waitForOpen(socket: WebSocket): Promise<void> {
  return new Promise((resolve) => socket.once('open', () => resolve()))
}

describe('realtime', () => {
  let httpServer: ReturnType<typeof createServer>
  let url: string

  beforeAll((done) => {
    httpServer = createServer()
    attachRealtime(httpServer)
    httpServer.listen(0, () => {
      const { port } = httpServer.address() as AddressInfo
      url = `ws://localhost:${port}`
      done()
    })
  })

  afterAll((done) => {
    httpServer.close(() => done())
  })

  test('a subscribed client receives a broadcast for its tournament', async () => {
    const socket = new WebSocket(url)
    await waitForOpen(socket)
    socket.send(JSON.stringify({ type: 'subscribe', tournamentId: 42 }))

    // give the server a tick to process the subscribe message
    await new Promise((r) => setTimeout(r, 50))

    const received = waitForMessage(socket)
    broadcastMatchUpdate(42, { match_id: 1, status: 'done' })

    const message = await received
    expect(message).toEqual({
      type: 'match_update',
      match: { match_id: 1, status: 'done' }
    })
    socket.close()
  })

  test('a client subscribed to a different tournament does not receive it', async () => {
    const socket = new WebSocket(url)
    await waitForOpen(socket)
    socket.send(JSON.stringify({ type: 'subscribe', tournamentId: 1 }))
    await new Promise((r) => setTimeout(r, 50))

    let received = false
    socket.on('message', () => {
      received = true
    })

    broadcastMatchUpdate(999, { match_id: 2, status: 'done' })
    await new Promise((r) => setTimeout(r, 50))

    expect(received).toBe(false)
    socket.close()
  })
})
