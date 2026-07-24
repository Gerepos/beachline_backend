import type { Group, Match, SetResult, Team } from '../types'
import MatchCard from './MatchCard'

interface Props {
  groups: Group[]
  teams: Team[]
  matches: Match[]
  courts: string
  sets: SetResult[]
  onSelectMatch: (match: Match) => void
}

function GroupCards({
  groups,
  teams,
  matches,
  courts,
  sets,
  onSelectMatch
}: Props) {
  return (
    <>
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
                  sets={sets}
                  onClick={() => onSelectMatch(m)}
                />
              ))}
            </div>
          </div>
        )
      })}
    </>
  )
}

export default function GroupsPanel({ groups, teams, matches, courts, sets, onSelectMatch }: Props) {
  if (groups.length === 0) return null

  const phase1Groups = groups.filter((g) => g.phase === 1)
  const phase2Groups = groups.filter((g) => g.phase === 2)
  const hasPhase2 = phase2Groups.length > 0

  return (
    <div className="groups-panel">
      {hasPhase2 && <h3 className="groups-phase-heading">Gruppenphase</h3>}
      <GroupCards
        groups={phase1Groups}
        teams={teams}
        matches={matches}
        courts={courts}
        sets={sets}
        onSelectMatch={onSelectMatch}
      />
      {hasPhase2 && (
        <>
          <h3 className="groups-phase-heading">Platzierungsgruppen</h3>
          <GroupCards
            groups={phase2Groups}
            teams={teams}
            matches={matches}
            courts={courts}
            sets={sets}
            onSelectMatch={onSelectMatch}
          />
        </>
      )}
    </div>
  )
}
