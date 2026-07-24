import { useState } from 'react'
import { createTournament } from '../api'
import type { CreateTeamInput, TournamentFormat } from '../types'

interface Props {
  onCreated: (code: string) => void
}

function emptyTeam(): CreateTeamInput {
  return { player1_name: '', player2_name: '' }
}

export default function CreateTournamentForm({ onCreated }: Props) {
  const [courts, setCourts] = useState('1-4')
  const [password, setPassword] = useState('')
  const [adminCode, setAdminCode] = useState('')
  const [format, setFormat] = useState<TournamentFormat>('single_elim')
  const [courtCount, setCourtCount] = useState(2)
  const [groupCount, setGroupCount] = useState(2)
  const [qualifiersPerGroup, setQualifiersPerGroup] = useState(2)
  const [teams, setTeams] = useState<CreateTeamInput[]>(
    Array.from({ length: 8 }, emptyTeam)
  )
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function updateTeam(index: number, field: keyof CreateTeamInput, value: string) {
    setTeams((prev) =>
      prev.map((t, i) =>
        i === index
          ? { ...t, [field]: field === 'seed_points' ? Number(value) || undefined : value }
          : t
      )
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!password.trim()) {
      setError('Zugangscode (Ansehen) ist erforderlich')
      return
    }
    if (!adminCode.trim()) {
      setError('Admin-Code (Ergebnis-Eingabe) ist erforderlich')
      return
    }
    setSubmitting(true)
    try {
      await createTournament({
        start: new Date().toISOString(),
        courts,
        password,
        adminCode,
        format,
        court_count: courtCount,
        groupCount: format === 'groups_ko' ? groupCount : undefined,
        qualifiersPerGroup: format === 'groups_ko' ? qualifiersPerGroup : undefined,
        teams: teams.map((t) => ({
          ...t,
          player2_name: t.player2_name?.trim() || undefined
        }))
      })
      onCreated(password)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Neues Turnier anlegen</h2>

      <label>
        Zugangscode (Ansehen)
        <input value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>

      <label>
        Admin-Code (Ergebnis-Eingabe)
        <input value={adminCode} onChange={(e) => setAdminCode(e.target.value)} required />
      </label>

      <label>
        Felder (Courts, Bezeichnung)
        <input value={courts} onChange={(e) => setCourts(e.target.value)} />
      </label>

      <label>
        Anzahl Felder
        <input
          type="number"
          min={1}
          value={courtCount}
          onChange={(e) => setCourtCount(Number(e.target.value))}
        />
      </label>

      <label>
        Format
        <select value={format} onChange={(e) => setFormat(e.target.value as TournamentFormat)}>
          <option value="single_elim">Single Out</option>
          <option value="double_elim">Double Out</option>
          <option value="groups_ko">Gruppenphase + K.O.</option>
        </select>
      </label>

      {format === 'groups_ko' && (
        <>
          <label>
            Anzahl Gruppen
            <input
              type="number"
              min={1}
              value={groupCount}
              onChange={(e) => setGroupCount(Number(e.target.value))}
            />
          </label>
          <label>
            Qualifikanten pro Gruppe (K.O.)
            <input
              type="number"
              min={1}
              value={qualifiersPerGroup}
              onChange={(e) => setQualifiersPerGroup(Number(e.target.value))}
            />
          </label>
        </>
      )}

      <h3>Teams ({teams.length})</h3>
      {teams.map((team, i) => (
        <div className="team-row" key={i}>
          <input
            placeholder="Spieler 1"
            value={team.player1_name}
            onChange={(e) => updateTeam(i, 'player1_name', e.target.value)}
            required
          />
          <input
            placeholder="Spieler 2 (optional)"
            value={team.player2_name ?? ''}
            onChange={(e) => updateTeam(i, 'player2_name', e.target.value)}
          />
          <input
            placeholder="Punkte"
            type="number"
            onChange={(e) => updateTeam(i, 'seed_points', e.target.value)}
          />
          <button
            type="button"
            title="Team entfernen"
            aria-label="Team entfernen"
            onClick={() => setTeams((prev) => prev.filter((_, idx) => idx !== i))}
            disabled={teams.length <= 8}
          >
            ✕
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setTeams((prev) => [...prev, emptyTeam()])}>
        + Team hinzufügen
      </button>

      {error && <p className="error">{error}</p>}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Lege an ...' : 'Turnier anlegen'}
      </button>
    </form>
  )
}
