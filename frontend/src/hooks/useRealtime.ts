import { useEffect, useRef } from 'react'
import { WS_BASE } from '../api'
import type { Match } from '../types'

export function useRealtime(tournamentId: number | undefined, onMatchUpdate: (match: Match) => void) {
  const handlerRef = useRef(onMatchUpdate)
  handlerRef.current = onMatchUpdate

  useEffect(() => {
    if (!tournamentId) return

    const socket = new WebSocket(WS_BASE)
    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'subscribe', tournamentId }))
    }
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'match_update') {
        handlerRef.current(data.match as Match)
      }
    }

    return () => socket.close()
  }, [tournamentId])
}
