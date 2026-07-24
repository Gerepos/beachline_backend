import { Router } from 'express'
import { addSetResult, undoLastSet, AccessError } from '../../db/matchQueries'
import { broadcastMatchUpdate } from '../realtime'

const router = Router()

// A write error is 403 when the access code is wrong, 400 for anything else.
function sendWriteError(res: import('express').Response, err: unknown) {
  const status = err instanceof AccessError ? 403 : 400
  res.status(status).json({ error: (err as Error).message })
}

router.post('/:id/result', async (req, res) => {
  const matchId = Number(req.params.id)
  const { points_team1, points_team2, code } = req.body ?? {}

  if (
    !Number.isInteger(matchId) ||
    typeof points_team1 !== 'number' ||
    typeof points_team2 !== 'number'
  ) {
    res
      .status(400)
      .json({ error: 'points_team1 und points_team2 sind erforderlich' })
    return
  }
  if (typeof code !== 'string' || code.length === 0) {
    res.status(400).json({ error: 'Zugangscode ist erforderlich' })
    return
  }

  try {
    const { match, affected } = await addSetResult(
      matchId,
      points_team1,
      points_team2,
      code
    )
    broadcastMatchUpdate(match.tournament_id, match)
    affected.forEach((m) => broadcastMatchUpdate(m.tournament_id, m))
    res.status(200).json(match)
  } catch (err) {
    sendWriteError(res, err)
  }
})

router.post('/:id/undo', async (req, res) => {
  const matchId = Number(req.params.id)
  const { code } = req.body ?? {}
  if (!Number.isInteger(matchId)) {
    res.status(400).json({ error: 'ungültige match id' })
    return
  }
  if (typeof code !== 'string' || code.length === 0) {
    res.status(400).json({ error: 'Zugangscode ist erforderlich' })
    return
  }

  try {
    const { match, affected } = await undoLastSet(matchId, code)
    broadcastMatchUpdate(match.tournament_id, match)
    affected.forEach((m) => broadcastMatchUpdate(m.tournament_id, m))
    res.status(200).json(match)
  } catch (err) {
    sendWriteError(res, err)
  }
})

export default router
