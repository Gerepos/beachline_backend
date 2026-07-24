import type { Bracket, CreateTournamentInput, Match, Tournament } from './types'

// In dev, Vite serves the frontend on its own port while the backend runs on
// 3000; in the built version the frontend is served BY the backend itself,
// so relative paths already point to the right place.
export const API_BASE = import.meta.env.DEV ? 'http://localhost:3000' : ''
export const WS_BASE = import.meta.env.DEV
  ? 'ws://localhost:3000'
  : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`

async function parseOrThrow(res: Response) {
  const body = await res.json()
  if (!res.ok) {
    throw new Error(body.error ?? `Request failed (${res.status})`)
  }
  return body
}

export async function createTournament(input: CreateTournamentInput): Promise<Tournament> {
  const res = await fetch(`${API_BASE}/tournaments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  })
  return parseOrThrow(res)
}

export async function getTournament(code: string): Promise<Bracket> {
  const res = await fetch(`${API_BASE}/tournaments/${encodeURIComponent(code)}`)
  return parseOrThrow(res)
}

export async function addResult(
  matchId: number,
  points_team1: number,
  points_team2: number,
  code: string
): Promise<Match> {
  const res = await fetch(`${API_BASE}/matches/${matchId}/result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ points_team1, points_team2, code })
  })
  return parseOrThrow(res)
}

export async function undoResult(matchId: number, code: string): Promise<Match> {
  const res = await fetch(`${API_BASE}/matches/${matchId}/undo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  })
  return parseOrThrow(res)
}
