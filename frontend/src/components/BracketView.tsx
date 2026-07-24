import { useEffect, useState } from 'react'
import { getTournament } from '../api'
import type { Bracket, Match } from '../types'
import { useRealtime } from '../hooks/useRealtime'
import { formatLabel, roundLabel } from '../labels'
import MatchCard from './MatchCard'
import ResultPanel from './ResultPanel'
import GroupsPanel from './GroupsPanel'
import StandingsExport from './StandingsExport'
import ThemeToggle from './ThemeToggle'
import type { Theme } from '../theme'

interface Props {
  code: string
  onBack: () => void
  theme: Theme
  onToggleTheme: () => void
}

function groupByRound(matches: Match[]) {
  const rounds = new Map<number, Match[]>()
  for (const m of matches) {
    if (!rounds.has(m.round)) rounds.set(m.round, [])
    rounds.get(m.round)?.push(m)
  }
  return [...rounds.entries()].sort(([a], [b]) => a - b)
}

export default function BracketView({ code, onBack, theme, onToggleTheme }: Props) {
  const [bracket, setBracket] = useState<Bracket | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null)
  const [showStandings, setShowStandings] = useState(false)
  // Admin code for writing results; the view code (`code` prop) only grants read
  // access. Kept here so it persists across matches within the session.
  const [adminCode, setAdminCode] = useState('')

  useEffect(() => {
    getTournament(code)
      .then(setBracket)
      .catch((err) => setError(err.message))
  }, [code])

  useRealtime(bracket?.tournament.tournament_id, (updatedMatch, updatedSets) => {
    setBracket((prev) => {
      if (!prev) return prev
      // Upsert: an existing match is replaced; a brand-new one (e.g. a knockout
      // match created when the group stage completes) is appended, so the KO
      // bracket appears live without a reload.
      const exists = prev.matches.some((m) => m.match_id === updatedMatch.match_id)
      const matches = exists
        ? prev.matches.map((m) => (m.match_id === updatedMatch.match_id ? updatedMatch : m))
        : [...prev.matches, updatedMatch]
      // Replace this match's sets with the freshly broadcast ones so every
      // viewer sees live per-set scores, not just the match status.
      const otherSets = prev.sets.filter((s) => s.match_id !== updatedMatch.match_id)
      return { ...prev, matches, sets: [...otherSets, ...updatedSets] }
    })
    setSelectedMatch((prev) => (prev && prev.match_id === updatedMatch.match_id ? updatedMatch : prev))
  })

  if (error) {
    return (
      <div className="card">
        <p className="error">{error}</p>
        <button onClick={onBack}>Zurück</button>
      </div>
    )
  }

  if (!bracket) return <p>Lade Turnier ...</p>

  const knockoutMatches = bracket.matches.filter((m) => m.bracket !== 'group')
  const winnerRounds = groupByRound(knockoutMatches.filter((m) => m.bracket === 'winner'))
  const loserRounds = groupByRound(knockoutMatches.filter((m) => m.bracket === 'loser'))
  const grandFinal = knockoutMatches.filter((m) => m.bracket === 'grand_final')

  return (
    <div className="bracket-view">
      <div className="bracket-header">
        <button className="back-btn" onClick={onBack}>
          ← Zurück
        </button>
        <div className="bracket-header-title">
          <div className="kicker">Beachline Turnierbaum</div>
          <h2>
            {bracket.tournament.courts} · {formatLabel(bracket.tournament.format)}
          </h2>
        </div>
        <div className="bracket-header-actions">
          <button className="back-btn standings-btn" onClick={() => setShowStandings(true)}>
            🏆 Endstand
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>

      <div className="bracket-layout">
        <GroupsPanel
          groups={bracket.groups}
          teams={bracket.teams}
          matches={bracket.matches.filter((m) => m.bracket === 'group')}
          courts={bracket.tournament.courts}
          sets={bracket.sets}
          onSelectMatch={setSelectedMatch}
        />

        <div className="knockout">
          {winnerRounds.length > 0 && (
            <>
              <h3>Gewinner-Baum</h3>
              <div className="rounds">
                {winnerRounds.map(([round, matches]) => (
                  <div className="round-column" key={`w-${round}`}>
                    <h4>{roundLabel(matches.length, round)}</h4>
                    {matches.map((m) => (
                      <MatchCard
                        key={m.match_id}
                        match={m}
                        teams={bracket.teams}
                        courts={bracket.tournament.courts}
                        sets={bracket.sets}
                        onClick={() => setSelectedMatch(m)}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}

          {loserRounds.length > 0 && (
            <>
              <h3>Verlierer-Baum</h3>
              <div className="rounds">
                {loserRounds.map(([round, matches]) => (
                  <div className="round-column" key={`l-${round}`}>
                    <h4>Runde {round}</h4>
                    {matches.map((m) => (
                      <MatchCard
                        key={m.match_id}
                        match={m}
                        teams={bracket.teams}
                        courts={bracket.tournament.courts}
                        sets={bracket.sets}
                        onClick={() => setSelectedMatch(m)}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}

          {grandFinal.length > 0 && (
            <>
              <h3>Grand Final</h3>
              <div className="round-column">
                {grandFinal.map((m) => (
                  <MatchCard
                    key={m.match_id}
                    match={m}
                    teams={bracket.teams}
                    courts={bracket.tournament.courts}
                    sets={bracket.sets}
                    onClick={() => setSelectedMatch(m)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {selectedMatch && (
        <ResultPanel
          match={selectedMatch}
          teams={bracket.teams}
          adminCode={adminCode}
          onAdminCodeChange={setAdminCode}
          onClose={() => setSelectedMatch(null)}
          onUpdated={(m) => {
            // The WS broadcast (which the submitter also receives) now carries
            // the updated match AND its sets, so no full re-fetch is needed.
            setSelectedMatch(m)
          }}
        />
      )}

      {showStandings && <StandingsExport bracket={bracket} onClose={() => setShowStandings(false)} />}
    </div>
  )
}
