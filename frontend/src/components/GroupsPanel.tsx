import type { Group, Match, Team } from '../types'
import MatchCard from './MatchCard'

interface Props {
  groups: Group[]
  teams: Team[]
  matches: Match[]
  courts: string
  onSelectMatch: (match: Match) => void
}

export default function GroupsPanel({ groups, teams, matches, courts, onSelectMatch }: Props) {
  if (groups.length === 0) return null

  return (
    <div className="groups-panel">
      {groups.map((group) => {
        const groupMatches = matches.filter((m) => m.group_id === group.group_id)
        return (
          <div key={group.group_id} className="group-card">
            <h4>{group.name}</h4>
            <div className="group-matches">
              {groupMatches.map((m) => (
                <MatchCard
                  key={m.match_id}
                  match={m}
                  teams={teams}
                  courts={courts}
                  onClick={() => onSelectMatch(m)}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
