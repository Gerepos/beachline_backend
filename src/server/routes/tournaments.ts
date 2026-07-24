import { Router } from 'express'
import {
  createTournamentWithBracket,
  getTournamentByCode,
  getBracket,
  CreateTournamentInput
} from '../../db/tournamentQueries'

const router = Router()

router.post('/', async (req, res) => {
  const body = req.body ?? {}
  const {
    start,
    courts,
    password,
    format,
    court_count,
    groupCount,
    qualifiersPerGroup,
    teams
  } = body

  if (
    !start ||
    !courts ||
    !password ||
    !format ||
    !court_count ||
    !Array.isArray(teams)
  ) {
    res.status(400).json({
      error:
        'start, courts, password, format, court_count und teams sind erforderlich'
    })
    return
  }

  const input: CreateTournamentInput = {
    start: new Date(start),
    courts,
    password,
    format,
    court_count,
    groupCount,
    qualifiersPerGroup,
    teams
  }

  try {
    const tournament = await createTournamentWithBracket(input)
    res.status(201).json(tournament)
  } catch (err) {
    res.status(400).json({ error: (err as Error).message })
  }
})

router.get('/:code', async (req, res) => {
  const tournament = await getTournamentByCode(req.params.code)
  if (!tournament) {
    res.status(404).json({ error: 'Turnier nicht gefunden' })
    return
  }
  const bracket = await getBracket(tournament.tournament_id)
  // The caller already holds the code (they used it to fetch), so echoing it
  // back adds no value and needlessly ships the secret in every response.
  delete tournament.password
  res.json({ tournament, ...bracket })
})

export default router
