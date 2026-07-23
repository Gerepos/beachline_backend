import type { Match, Team } from '../types'
import { teamName } from '../teamName'
import { courtLabel } from '../labels'

interface Props {
  match: Match
  teams: Team[]
  courts: string
  onClick: () => void
}

export default function MatchCard({ match, teams, courts, onClick }: Props) {
  const isBye = match.status === 'bye'
  return (
    <button className={`match-card status-${match.status}`} onClick={onClick} disabled={isBye}>
      <div className={match.winner_id !== null && match.winner_id === match.team1_id ? 'winner' : ''}>
        {teamName(teams, match.team1_id)}
      </div>
      <div className={match.winner_id !== null && match.winner_id === match.team2_id ? 'winner' : ''}>
        {teamName(teams, match.team2_id)}
      </div>
      {match.court_number && (
        <div className="court-info">
          Feld {courtLabel(courts, match.court_number)} · #{match.court_order}
        </div>
      )}
    </button>
  )
}
