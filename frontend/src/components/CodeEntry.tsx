import { useState } from 'react'
import CreateTournamentForm from './CreateTournamentForm'

interface Props {
  onOpen: (code: string) => void
}

export default function CodeEntry({ onOpen }: Props) {
  const [mode, setMode] = useState<'open' | 'create'>('open')
  const [code, setCode] = useState('')

  return (
    <div className="code-entry">
      <div className="tabs">
        <button className={mode === 'open' ? 'active' : ''} onClick={() => setMode('open')}>
          Turnier öffnen
        </button>
        <button className={mode === 'create' ? 'active' : ''} onClick={() => setMode('create')}>
          Neues Turnier
        </button>
      </div>

      {mode === 'open' ? (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault()
            if (code.trim()) onOpen(code.trim())
          }}
        >
          <h2>Turnier öffnen</h2>
          <label>
            Zugangscode
            <input value={code} onChange={(e) => setCode(e.target.value)} required autoFocus />
          </label>
          <button type="submit">Öffnen</button>
        </form>
      ) : (
        <CreateTournamentForm onCreated={onOpen} />
      )}
    </div>
  )
}
