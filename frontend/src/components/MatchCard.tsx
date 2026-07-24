import type { Match, SetResult, Team } from '../types'
import { teamName } from '../teamName'
import { courtLabel } from '../labels'
import { slotText, type BracketMeta } from '../bracketMeta'

interface Props {
  match: Match
  teams: Team[]
  courts: string
  sets: SetResult[]
  meta?: BracketMeta
  onClick: () => void
}

export default function MatchCard({ match, teams, courts, sets, meta, onClick }: Props) {
  const isBye = match.status === 'bye'
  const name1 = meta ? slotText(teams, match, 1, meta) : teamName(teams, match.team1_id)
  const name2 = meta ? slotText(teams, match, 2, meta) : teamName(teams, match.team2_id)
  const matchSets = sets
    .filter((s) => s.match_id === match.match_id)
    .sort((a, b) => a.set_number - b.set_number)

  const setsWon1 = matchSets.filter((s) => s.points_team1 > s.points_team2).length
  const setsWon2 = matchSets.filter((s) => s.points_team2 > s.points_team1).length

  return (
    <button className={`match-card status-${match.status}`} onClick={onClick} disabled={isBye}>
      <div className="match-team-row">
        <div className={match.winner_id !== null && match.winner_id === match.team1_id ? 'winner' : ''}>
          {name1}
        </div>
        {matchSets.length > 0 && (
          <div className="set-points">{matchSets.map((s) => s.points_team1).join(' · ')}</div>
        )}
      </div>
      <div className="match-team-row">
        <div className={match.winner_id !== null && match.winner_id === match.team2_id ? 'winner' : ''}>
          {name2}
        </div>
        {matchSets.length > 0 && (
          <div className="set-points">{matchSets.map((s) => s.points_team2).join(' · ')}</div>
        )}
      </div>
      {matchSets.length > 0 && (
        <div className="sets-won">
          Sätze {setsWon1}:{setsWon2}
        </div>
      )}
      {match.court_number && (
        <div className="court-info">
          Feld {courtLabel(courts, match.court_number)} · Runde {match.court_order}
        </div>
      )}
    </button>
  )
}
