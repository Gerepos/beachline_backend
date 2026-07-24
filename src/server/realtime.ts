import { Server as HttpServer } from 'http'
import { WebSocket, WebSocketServer } from 'ws'

interface SubscribeMessage {
  type: 'subscribe'
  tournamentId: number
}

const clientsByTournament = new Map<number, Set<WebSocket>>()

export function attachRealtime(server: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server })

  wss.on('connection', (socket) => {
    let subscribedTournamentId: number | null = null

    socket.on('message', (raw) => {
      let message: SubscribeMessage
      try {
        message = JSON.parse(raw.toString())
      } catch {
        return
      }
      if (
        message.type === 'subscribe' &&
        Number.isInteger(message.tournamentId)
      ) {
        subscribedTournamentId = message.tournamentId
        if (!clientsByTournament.has(message.tournamentId)) {
          clientsByTournament.set(message.tournamentId, new Set())
        }
        clientsByTournament.get(message.tournamentId)?.add(socket)
      }
    })

    socket.on('close', () => {
      if (subscribedTournamentId !== null) {
        clientsByTournament.get(subscribedTournamentId)?.delete(socket)
      }
    })
  })

  return wss
}

export function broadcastMatchUpdate(
  tournamentId: number,
  match: unknown,
  sets?: unknown
): void {
  const clients = clientsByTournament.get(tournamentId)
  if (!clients) return
  // `sets` is omitted from the payload when undefined (JSON.stringify drops
  // undefined keys), so callers that only have a match still send a valid
  // { type, match } message.
  const payload = JSON.stringify({ type: 'match_update', match, sets })
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload)
    }
  }
}
