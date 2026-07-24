import { useState } from 'react'
import { createTournament } from '../api'
import type { CreateTeamInput, ParticipantType, SportType, TournamentFormat } from '../types'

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
  const [sportType, setSportType] = useState<SportType>('beach')
  const [pointsPerSet, setPointsPerSet] = useState(21)
  const [decidingSetPoints, setDecidingSetPoints] = useState(15)
  const [setsToWin, setSetsToWin] = useState(2)
  const [courtCount, setCourtCount] = useState(2)
  const [groupCount, setGroupCount] = useState(2)
  const [qualifiersPerGroup, setQualifiersPerGroup] = useState(2)
  const [poolDepth, setPoolDepth] = useState(4) // default: ceil(8 teams / 2 groups)
  const [teams, setTeams] = useState<CreateTeamInput[]>(
    Array.from({ length: 8 }, emptyTeam)
  )
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const twoPlayers = participantType === 'players'

  // Halle/Rasen: nur Team-Namen (kein "2 Spieler"-Modus), Punkte-pro-Satz
  // auf den sportüblichen Default zurücksetzen (Halle spielt bis 25).
  function handleSportTypeChange(next: SportType) {
    setSportType(next)
    setPointsPerSet(next === 'hall' ? 25 : 21)
    if (next !== 'beach') setParticipantType('team')
  }

  // poolDepth default = "one placement pool per rank" (largest phase-1 group
  // size, no folding) - grows automatically with groupCount, user can lower it.
  function handleGroupCountChange(value: number) {
    setGroupCount(value)
    setPoolDepth(Math.ceil(teams.length / value))
  }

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
        groupCount:
          format === 'groups_ko' || format === 'groups_ko_tiered' ? groupCount : undefined,
        qualifiersPerGroup: format === 'groups_ko' ? qualifiersPerGroup : undefined,
        poolDepth: format === 'groups_ko_tiered' ? poolDepth : undefined,
        sportType,
        pointsPerSet,
        decidingSetPoints: setsToWin > 1 ? decidingSetPoints : undefined,
        setsToWin,
        teams: teams.map((t) => ({
          player1_name: t.player1_name,
          player2_name: twoPlayers ? t.player2_name?.trim() || undefined : undefined,
          dvv_points: sportType === 'beach' ? t.dvv_points : undefined,
          wvv_points: sportType === 'beach' ? t.wvv_points : undefined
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
          <option value="groups_ko_tiered">Gruppenphase (mehrstufig) + K.O.</option>
        </select>
      </label>

      <label>
        Sportart
        <select
          value={sportType}
          onChange={(e) => handleSportTypeChange(e.target.value as SportType)}
        >
          <option value="beach">Beachvolleyball</option>
          <option value="hall">Hallenvolleyball</option>
          <option value="grass">Rasenvolleyball</option>
        </select>
      </label>

      <label>
        Gewinnsätze
        <select value={setsToWin} onChange={(e) => setSetsToWin(Number(e.target.value))}>
          <option value={1}>Best of 1 (1 Gewinnsatz)</option>
          <option value={2}>Best of 3 (2 Gewinnsätze)</option>
          <option value={3}>Best of 5 (3 Gewinnsätze)</option>
        </select>
      </label>

      <label>
        Punkte pro Satz
        <input
          type="number"
          min={1}
          value={pointsPerSet}
          onChange={(e) => setPointsPerSet(Number(e.target.value))}
        />
      </label>

      {setsToWin > 1 && (
        <label>
          Punkte im Entscheidungssatz
          <input
            type="number"
            min={1}
            value={decidingSetPoints}
            onChange={(e) => setDecidingSetPoints(Number(e.target.value))}
          />
        </label>
      )}

      {sportType === 'beach' && (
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
      )}

      {(format === 'groups_ko' || format === 'groups_ko_tiered') && (
        <label>
          Anzahl Gruppen
          <input
            type="number"
            min={1}
            value={groupCount}
            onChange={(e) => handleGroupCountChange(Number(e.target.value))}
          />
        </label>
      )}

      {format === 'groups_ko' && (
        <label>
          Qualifikanten pro Gruppe (K.O.)
          <input
            type="number"
            min={1}
            value={qualifiersPerGroup}
            onChange={(e) => setQualifiersPerGroup(Number(e.target.value))}
          />
        </label>
      )}

      {format === 'groups_ko_tiered' && (
        <label>
          Platzierungs-Pools (Phase 2)
          <input
            type="number"
            min={2}
            max={Math.ceil(teams.length / groupCount)}
            value={poolDepth}
            onChange={(e) => setPoolDepth(Number(e.target.value))}
          />
        </label>
      )}

      <h3>Teams ({teams.length})</h3>
      {sportType === 'beach' && (
        <p className="form-hint">Seeding: DVV vor WVV — 1 DVV-Punkt schlägt jede WVV-Zahl.</p>
      )}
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
          {sportType === 'beach' && (
            <>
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
            </>
          )}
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
