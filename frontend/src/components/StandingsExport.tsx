import type { Bracket } from '../types'
import { teamName } from '../teamName'
import { formatLabel } from '../labels'
import { computeBracketStandings, computeGroupStandings } from '../standings'

interface Props {
  bracket: Bracket
  onClose: () => void
}

const MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

export default function StandingsExport({ bracket, onClose }: Props) {
  const isBracketFormat = bracket.tournament.format !== 'groups_ko'
  const standings = isBracketFormat ? computeBracketStandings(bracket) : null
  const groupStandings = !isBracketFormat ? computeGroupStandings(bracket) : null

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel standings-panel" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose}>
          ×
        </button>
        <div className="standings-print">
          <h3>Endstand</h3>
          <p className="standings-meta">
            {bracket.tournament.courts} · {formatLabel(bracket.tournament.format)}
          </p>

          {isBracketFormat && standings === null && (
            <p>Turnier ist noch nicht beendet - das Finale hat noch kein Ergebnis.</p>
          )}

          {isBracketFormat && standings && (
            <ol className="standings-list">
              {standings.map((entry) => (
                <li key={entry.teamId}>
                  <span className="standings-place">{MEDALS[entry.place] ?? `${entry.place}.`}</span>
                  <span className="standings-name">
                    {teamName(bracket.teams, entry.teamId)}
                    {entry.tied ? ' (geteilt)' : ''}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {groupStandings &&
            groupStandings.map((group) => (
              <div key={group.groupId} className="standings-group">
                <h4>{group.groupName}</h4>
                <table>
                  <thead>
                    <tr>
                      <th></th>
                      <th>Team</th>
                      <th>S</th>
                      <th>N</th>
                      <th>Punkte</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row, i) => (
                      <tr key={row.teamId}>
                        <td>{MEDALS[i + 1] ?? `${i + 1}.`}</td>
                        <td>{teamName(bracket.teams, row.teamId)}</td>
                        <td>{row.wins}</td>
                        <td>{row.losses}</td>
                        <td>
                          {row.pointsFor}:{row.pointsAgainst}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
        </div>

        <button className="submit" onClick={() => window.print()}>
          Drucken
        </button>
      </div>
    </div>
  )
}
