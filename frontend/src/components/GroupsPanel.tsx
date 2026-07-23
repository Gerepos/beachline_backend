import type { Group, Match, Team } from '../types'
import { teamName } from '../teamName'

interface Props {
  groups: Group[]
  teams: Team[]
  matches: Match[]
}

export default function GroupsPanel({ groups, teams, matches }: Props) {
  if (groups.length === 0) return null

  return (
    <div className="groups-panel">
      {groups.map((group) => {
        const groupMatches = matches.filter((m) => m.group_id === group.group_id)
        return (
          <div key={group.group_id} className="group-card">
            <h4>{group.name}</h4>
            <ul>
              {groupMatches.map((m) => (
                <li key={m.match_id}>
                  {teamName(teams, m.team1_id)} vs {teamName(teams, m.team2_id)}
                  {m.status === 'done' && ' ✓'}
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
