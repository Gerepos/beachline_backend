import express from 'express'
import path from 'path'
import tournamentsRouter from './routes/tournaments'
import matchesRouter from './routes/matches'

export const setupExpressServer = () => {
  return new Promise<express.Express>((resolve) => {
    const app = express()
    app.use(express.json())

    // Local dev only: the Vite dev server runs on its own port and calls the
    // API cross-origin. The built frontend is served same-origin (below), so
    // this header is harmless there too.
    app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*')
      res.header('Access-Control-Allow-Methods', 'GET,POST')
      res.header('Access-Control-Allow-Headers', 'Content-Type')
      next()
    })

    app.get('/api', (req, res) => {
      res.json('Hello World! This is the beachline backend')
    })

    app.use('/tournaments', tournamentsRouter)
    app.use('/matches', matchesRouter)

    app.use(express.static(path.join(__dirname, '../../public')))

    resolve(app)
  })
}
