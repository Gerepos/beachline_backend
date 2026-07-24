import express from 'express'
import path from 'path'
import rateLimit from 'express-rate-limit'
import tournamentsRouter from './routes/tournaments'
import matchesRouter from './routes/matches'

// CORS_ALLOWED_ORIGINS: comma-separated allowlist. Empty/unset falls back to
// '*' so local dev (Vite on its own port) keeps working; set concrete origins
// in production.
const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

// Basic abuse protection: a generous global cap plus a stricter cap on
// tournament creation to stop spam-creation of tournaments.
const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false
})
const createLimiter = rateLimit({
  windowMs: 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false
})

export const setupExpressServer = () => {
  return new Promise<express.Express>((resolve) => {
    const app = express()
    app.set('trust proxy', 1)
    app.use(express.json())

    app.use((req, res, next) => {
      const origin = req.headers.origin
      if (allowedOrigins.length === 0) {
        res.header('Access-Control-Allow-Origin', '*')
      } else if (origin && allowedOrigins.includes(origin)) {
        res.header('Access-Control-Allow-Origin', origin)
        res.header('Vary', 'Origin')
      }
      res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
      res.header('Access-Control-Allow-Headers', 'Content-Type')
      if (req.method === 'OPTIONS') {
        res.sendStatus(204)
        return
      }
      next()
    })

    app.use(apiLimiter)

    app.get('/api', (req, res) => {
      res.json('Hello World! This is the beachline backend')
    })

    // Stricter limiter only on tournament creation, not on reads (live viewers
    // re-fetch the bracket and must not be throttled by the create cap).
    app.use('/tournaments', (req, res, next) =>
      req.method === 'POST' ? createLimiter(req, res, next) : next()
    )
    app.use('/tournaments', tournamentsRouter)
    app.use('/matches', matchesRouter)

    app.use(express.static(path.join(__dirname, '../../public')))

    resolve(app)
  })
}
