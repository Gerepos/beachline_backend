import { useState } from 'react'
import { addResult, undoResult } from '../api'
import type { Match, Team } from '../types'
import { teamName } from '../teamName'

interface Props {
  match: Match
  teams: Team[]
  adminCode: string
  onAdminCodeChange: (code: string) => void
  onClose: () => void
  onUpdated: (match: Match) => void
}

export default function ResultPanel({
  match,
  teams,
  adminCode,
  onAdminCodeChange,
  onClose,
  onUpdated
}: Props) {
  const [points1, setPoints1] = useState('')
  const [points2, setPoints2] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const canEnterResult =
    match.team1_id !== null && match.team2_id !== null && match.status !== 'done'

  async function submitResult(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const updated = await addResult(match.match_id, Number(points1), Number(points2), adminCode)
      onUpdated(updated)
      setPoints1('')
      setPoints2('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function handleUndo() {
    setError(null)
    setBusy(true)
    try {
      const updated = await undoResult(match.match_id, adminCode)
      onUpdated(updated)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose}>
          ×
        </button>
        <h3>
          {teamName(teams, match.team1_id)} vs {teamName(teams, match.team2_id)}
        </h3>
        <p>Status: {match.status}</p>

        {match.status === 'bye' && <p>Freilos, kein Spiel nötig.</p>}

        {match.status !== 'bye' && (
          <label className="admin-code-field">
            Admin-Code
            <input
              type="password"
              placeholder="Admin-Code für Ergebnis-Eingabe"
              value={adminCode}
              onChange={(e) => onAdminCodeChange(e.target.value)}
            />
          </label>
        )}

        {canEnterResult && (
          <form onSubmit={submitResult} className="result-form">
            <input
              type="number"
              placeholder="Punkte Team 1"
              value={points1}
              onChange={(e) => setPoints1(e.target.value)}
              min={0}
              step={1}
              required
            />
            <input
              type="number"
              placeholder="Punkte Team 2"
              value={points2}
              onChange={(e) => setPoints2(e.target.value)}
              min={0}
              step={1}
              required
            />
            <button type="submit" disabled={busy}>
              Satz eintragen
            </button>
          </form>
        )}

        <button onClick={handleUndo} disabled={busy} className="undo">
          Letzten Satz rückgängig machen
        </button>

        {error && <p className="error">{error}</p>}
      </div>
    </div>
  )
}
