import express from 'express'
import tournamentsRouter from './routes/tournaments'
import matchesRouter from './routes/matches'

export const setupExpressServer = () => {
  return new Promise<express.Express>((resolve) => {
    const app = express()
    app.use(express.json())

    app.get('/', (req, res) => {
      res.json('Hello World! This is the beachline backend')
    })

    app.use('/tournaments', tournamentsRouter)
    app.use('/matches', matchesRouter)

    resolve(app)
  })
}
