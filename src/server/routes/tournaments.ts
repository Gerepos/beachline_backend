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
    adminCode,
    format,
    court_count,
    participantType,
    groupCount,
    qualifiersPerGroup,
    poolDepth,
    sportType,
    pointsPerSet,
    decidingSetPoints,
    setsToWin,
    teams
  } = body

  if (
    !start ||
    !courts ||
    !password ||
    !adminCode ||
    !format ||
    !court_count ||
    !Array.isArray(teams)
  ) {
    res.status(400).json({
      error:
        'start, courts, password, adminCode, format, court_count und teams sind erforderlich'
    })
    return
  }

  const input: CreateTournamentInput = {
    start: new Date(start),
    courts,
    password,
    adminCode,
    format,
    court_count,
    participantType,
    groupCount,
    qualifiersPerGroup,
    poolDepth,
    sportType,
    pointsPerSet,
    decidingSetPoints,
    setsToWin,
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
  // Never ship the codes in the response: the caller already holds the view
  // code, and the admin code must not leak to read-only viewers.
  delete tournament.password
  delete tournament.admin_code
  res.json({ tournament, ...bracket })
})

export default router
