import CodeEntry from './CodeEntry'
import ThemeToggle from './ThemeToggle'
import type { Theme } from '../theme'

interface Props {
  onOpen: (code: string) => void
  theme: Theme
  onToggleTheme: () => void
}

export default function Landing({ onOpen, theme, onToggleTheme }: Props) {
  return (
    <div className="landing">
      <div className="topbar">
        <div className="brand">
          <span className="brand-dot" />
          Beachline
        </div>
        <div className="topbar-right">
          <span className="live-pill">
            <span className="live-blip" />
            Live
          </span>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>

      <div className="landing-wrap">
        <div className="hero">
          <div className="kicker">Beach Volleyball · Turnierplanung</div>
          <h1>
            Beachline
            <br />
            <span className="hero-accent">Turnierbaum</span>
          </h1>
          <p>
            Turnierbaum planen, Teams verwalten, Ergebnisse in Echtzeit verfolgen — für jedes
            Feld, jede Runde.
          </p>
          <div className="scoreboard">
            <div className="score-cell">
              <b>8+</b>
              <span>Teams min.</span>
            </div>
            <div className="score-cell">
              <b>3</b>
              <span>Formate</span>
            </div>
            <div className="score-cell">
              <b>Live</b>
              <span>Ergebnisse</span>
            </div>
          </div>
        </div>

        <div className="landing-panel">
          <CodeEntry onOpen={onOpen} />
        </div>
      </div>
    </div>
  )
}
