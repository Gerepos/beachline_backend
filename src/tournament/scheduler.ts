import { BracketMatch } from './types'

export interface ScheduledMatch extends BracketMatch {
  court: number | null
  courtOrder: number | null
}

// Only matches with both teams already known can be put on a court; later
// rounds stay unscheduled (court: null) until earlier results resolve them.
// Call this again after each round completes to schedule the newly-ready matches.
export function assignCourts(
  matches: BracketMatch[],
  courtCount: number
): ScheduledMatch[] {
  if (courtCount < 1) {
    throw new Error('courtCount must be >= 1')
  }

  const scheduled: ScheduledMatch[] = matches.map((m) => ({
    ...m,
    court: null,
    courtOrder: null
  }))

  const ready = scheduled
    .filter((m) => !m.isBye && m.team1 !== null && m.team2 !== null)
    .sort((a, b) => a.round - b.round || a.id - b.id)

  const nextOrderPerCourt = new Array(courtCount).fill(1)
  ready.forEach((match, idx) => {
    const court = (idx % courtCount) + 1
    match.court = court
    match.courtOrder = nextOrderPerCourt[court - 1]++
  })

  return scheduled
}
