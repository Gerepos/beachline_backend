import { useState } from 'react'
import Landing from './components/Landing'
import BracketView from './components/BracketView'
import './App.css'

function App() {
  const [code, setCode] = useState<string | null>(null)

  return (
    <div className="app">
      {code ? (
        <BracketView code={code} onBack={() => setCode(null)} />
      ) : (
        <Landing onOpen={setCode} />
      )}
    </div>
  )
}

export default App
