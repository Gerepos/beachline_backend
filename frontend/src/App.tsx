import { useState } from 'react'
import CodeEntry from './components/CodeEntry'
import BracketView from './components/BracketView'
import './App.css'

function App() {
  const [code, setCode] = useState<string | null>(null)

  return (
    <div className="app">
      <h1>Beachline Turnierbaum</h1>
      {code ? (
        <BracketView code={code} onBack={() => setCode(null)} />
      ) : (
        <CodeEntry onOpen={setCode} />
      )}
    </div>
  )
}

export default App
