import { Router } from 'express'
import { addSetResult, undoLastSet } from '../../db/matchQueries'
import { broadcastMatchUpdate } from '../realtime'

const router = Router()

router.post('/:id/result', async (req, res) => {
  const matchId = Number(req.params.id)
  const { points_team1, points_team2 } = req.body ?? {}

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

  try {
    const { match, affected } = await addSetResult(
      matchId,
      points_team1,
      points_team2
    )
    broadcastMatchUpdate(match.tournament_id, match)
    affected.forEach((m) => broadcastMatchUpdate(m.tournament_id, m))
    res.status(200).json(match)
  } catch (err) {
    res.status(400).json({ error: (err as Error).message })
  }
})

router.post('/:id/undo', async (req, res) => {
  const matchId = Number(req.params.id)
  if (!Number.isInteger(matchId)) {
    res.status(400).json({ error: 'ungültige match id' })
    return
  }

  try {
    const { match, affected } = await undoLastSet(matchId)
    broadcastMatchUpdate(match.tournament_id, match)
    affected.forEach((m) => broadcastMatchUpdate(m.tournament_id, m))
    res.status(200).json(match)
  } catch (err) {
    res.status(400).json({ error: (err as Error).message })
  }
})

export default router
