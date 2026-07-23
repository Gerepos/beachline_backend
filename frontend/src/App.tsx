import { useEffect, useState } from 'react'
import Landing from './components/Landing'
import BracketView from './components/BracketView'
import { applyTheme, getStoredTheme, type Theme } from './theme'
import './App.css'

function App() {
  const [code, setCode] = useState<string | null>(null)
  const [theme, setTheme] = useState<Theme>(getStoredTheme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  return (
    <div className="app">
      {code ? (
        <BracketView
          code={code}
          onBack={() => setCode(null)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      ) : (
        <Landing onOpen={setCode} theme={theme} onToggleTheme={toggleTheme} />
      )}
    </div>
  )
}

export default App
