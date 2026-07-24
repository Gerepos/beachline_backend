import { useState } from 'react'
import { createTournament } from '../api'
import type { CreateTeamInput, ParticipantType, TournamentFormat } from '../types'

interface Props {
  onCreated: (code: string) => void
}

function emptyTeam(): CreateTeamInput {
  return { player1_name: '', player2_name: '' }
}

const SAMPLE_PAIRS: [string, string][] = [
  ['Anna Berg', 'Ben Cole'],
  ['Clara Dorn', 'David Erle'],
  ['Eva Fried', 'Finn Gross'],
  ['Greta Hahn', 'Hugo Iller'],
  ['Ida Jung', 'Jan Klein'],
  ['Kim Lang', 'Leo Mann'],
  ['Mia Nolte', 'Nik Ott'],
  ['Ole Ruf', 'Pia Stein']
]
const SAMPLE_TEAMS = [
  'Team Alpha',
  'Team Bravo',
  'Team Charlie',
  'Team Delta',
  'Team Echo',
  'Team Foxtrot',
  'Team Golf',
  'Team Hotel'
]
const SAMPLE_POINTS: { dvv_points?: number; wvv_points?: number }[] = [
  { dvv_points: 2 },
  { dvv_points: 1 },
  { wvv_points: 800 },
  { wvv_points: 650 },
  { wvv_points: 500 },
  { wvv_points: 400 },
  { wvv_points: 300 },
  { wvv_points: 150 }
]

export default function CreateTournamentForm({ onCreated }: Props) {
  const [courts, setCourts] = useState('1-4')
  const [password, setPassword] = useState('')
  const [adminCode, setAdminCode] = useState('')
  const [format, setFormat] = useState<TournamentFormat>('single_elim')
  const [participantType, setParticipantType] = useState<ParticipantType>('players')
  const [courtCount, setCourtCount] = useState(2)
  const [groupCount, setGroupCount] = useState(2)
  const [qualifiersPerGroup, setQualifiersPerGroup] = useState(2)
  const [teams, setTeams] = useState<CreateTeamInput[]>(
    Array.from({ length: 8 }, emptyTeam)
  )
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const twoPlayers = participantType === 'players'

  function updateName(index: number, field: 'player1_name' | 'player2_name', value: string) {
    setTeams((prev) => prev.map((t, i) => (i === index ? { ...t, [field]: value } : t)))
  }

  function updatePoints(index: number, field: 'dvv_points' | 'wvv_points', value: string) {
    setTeams((prev) =>
      prev.map((t, i) =>
        i === index ? { ...t, [field]: value === '' ? undefined : Number(value) } : t
      )
    )
  }

  // Fill everything needed to create a tournament in one click, for quick testing.
  function fillTestData() {
    setTeams(
      SAMPLE_POINTS.map((pts, i) => ({
        player1_name: twoPlayers ? SAMPLE_PAIRS[i][0] : SAMPLE_TEAMS[i],
        player2_name: twoPlayers ? SAMPLE_PAIRS[i][1] : '',
        dvv_points: pts.dvv_points,
        wvv_points: pts.wvv_points
      }))
    )
    if (!password.trim()) setPassword(`test-${Date.now().toString().slice(-5)}`)
    if (!adminCode.trim()) setAdminCode('admin')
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
        participantType,
        groupCount: format === 'groups_ko' ? groupCount : undefined,
        qualifiersPerGroup: format === 'groups_ko' ? qualifiersPerGroup : undefined,
        teams: teams.map((t) => ({
          player1_name: t.player1_name,
          player2_name: twoPlayers ? t.player2_name?.trim() || undefined : undefined,
          dvv_points: t.dvv_points,
          wvv_points: t.wvv_points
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

      <label>
        Eingabe pro Team
        <select
          value={participantType}
          onChange={(e) => setParticipantType(e.target.value as ParticipantType)}
        >
          <option value="players">2 Spieler</option>
          <option value="team">Ein Team (Name)</option>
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
      <p className="form-hint">Seeding: DVV vor WVV — 1 DVV-Punkt schlägt jede WVV-Zahl.</p>
      <button type="button" className="test-data-btn" onClick={fillTestData}>
        ⚡ Testdaten einfügen
      </button>

      {teams.map((team, i) => (
        <div className={twoPlayers ? 'team-row' : 'team-row single'} key={i}>
          <input
            placeholder={twoPlayers ? 'Spieler 1' : 'Teamname'}
            value={team.player1_name}
            onChange={(e) => updateName(i, 'player1_name', e.target.value)}
            required
          />
          {twoPlayers && (
            <input
              placeholder="Spieler 2"
              value={team.player2_name ?? ''}
              onChange={(e) => updateName(i, 'player2_name', e.target.value)}
              required
            />
          )}
          <input
            placeholder="DVV"
            type="number"
            min={0}
            value={team.dvv_points ?? ''}
            onChange={(e) => updatePoints(i, 'dvv_points', e.target.value)}
          />
          <input
            placeholder="WVV"
            type="number"
            min={0}
            value={team.wvv_points ?? ''}
            onChange={(e) => updatePoints(i, 'wvv_points', e.target.value)}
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
