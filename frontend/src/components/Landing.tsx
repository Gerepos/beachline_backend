import { useEffect, useRef } from 'react'
import CodeEntry from './CodeEntry'

interface Props {
  onOpen: (code: string) => void
}

export default function Landing({ onOpen }: Props) {
  const heroBgRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleMove(e: MouseEvent) {
      const x = e.clientX / window.innerWidth - 0.5
      const y = e.clientY / window.innerHeight - 0.5
      if (heroBgRef.current) {
        heroBgRef.current.style.transform = `translate(${x * 24}px, ${y * 24}px)`
      }
    }
    window.addEventListener('mousemove', handleMove)
    return () => window.removeEventListener('mousemove', handleMove)
  }, [])

  return (
    <div className="landing">
      <div className="hero">
        <div className="hero-bg" ref={heroBgRef} />
        <div className="hero-top">
          <div className="kicker">Beach Volleyball · Turnierplanung</div>
          <h1>
            Beachline
            <br />
            Turnierbaum
          </h1>
          <p>Turnierbaum planen, Teams verwalten, Ergebnisse live verfolgen.</p>
          <div className="stat-strip">
            <div className="stat">
              <b>8+</b>
              <span>Teams min.</span>
            </div>
            <div className="stat">
              <b>3</b>
              <span>Formate</span>
            </div>
            <div className="stat">
              <b>Live</b>
              <span>Ergebnisse</span>
            </div>
          </div>
        </div>
        <div className="ball" />
      </div>

      <div className="landing-panel">
        <CodeEntry onOpen={onOpen} />
      </div>
    </div>
  )
}
