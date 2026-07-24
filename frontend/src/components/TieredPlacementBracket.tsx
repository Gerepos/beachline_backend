import type { Match, SetResult, Team } from '../types'
import MatchCard from './MatchCard'
import { roundLabel } from '../labels'

interface Props {
  matches: Match[]
  teams: Team[]
  courts: string
  sets: SetResult[]
  onSelectMatch: (match: Match) => void
}

function tierLabel(tier: number): string {
  return tier === 1 ? 'Finalrunde' : `Platzierungsrunde ${tier}`
}

export default function TieredPlacementBracket({
  matches,
  teams,
  courts,
  sets,
  onSelectMatch
}: Props) {
  const tiers = [...new Set(matches.map((m) => m.tier).filter((t): t is number => t !== null))].sort(
    (a, b) => a - b
  )

  return (
    <>
      {tiers.map((tier) => {
        const tierMatches = matches.filter((m) => m.tier === tier)
        const winnerMatches = tierMatches.filter((m) => m.bracket === 'winner')
        const bronzeMatch = tierMatches.find((m) => m.bracket === 'bronze')
        const rounds = [...new Set(winnerMatches.map((m) => m.round))].sort((a, b) => a - b)

        return (
          <div key={tier} className="tier-block">
            <h3>{tierLabel(tier)}</h3>
            <div className="rounds">
              {rounds.map((round) => {
                const roundMatches = winnerMatches
                  .filter((m) => m.round === round)
                  .sort((a, b) => a.position - b.position)
                return (
                  <div className="round-column" key={`t${tier}-r${round}`}>
                    <h4>{roundLabel(roundMatches.length, round)}</h4>
                    {roundMatches.map((m) => (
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
                )
              })}
              {bronzeMatch && (
                <div className="round-column" key={`t${tier}-bronze`}>
                  <h4>Spiel um Platz 3</h4>
                  <MatchCard
                    match={bronzeMatch}
                    teams={teams}
                    courts={courts}
                    sets={sets}
                    onClick={() => onSelectMatch(bronzeMatch)}
                  />
                </div>
              )}
            </div>
          </div>
        )
      })}
    </>
  )
}
