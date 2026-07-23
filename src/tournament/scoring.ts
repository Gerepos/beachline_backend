export interface SetScore {
  set_number: number
  points_team1: number
  points_team2: number
}

export const SET_POINTS_TO_WIN = 21
// Best-of-3: sets 1+2 play to 21, the deciding 3rd set only to 15 (official
// beach volleyball rule) - both always require a 2-point lead.
export const DECIDING_SET_POINTS_TO_WIN = 15
export const SET_MIN_POINT_LEAD = 2

// Win at the target score or higher, but only with a lead of at least 2
// (so 21:20 isn't decided yet - it continues to 22:20, 23:21, ...).
export function setWinner(set: SetScore): 1 | 2 {
  const { points_team1, points_team2, set_number } = set
  if (points_team1 === points_team2) {
    throw new Error('Ein Satz kann nicht unentschieden enden')
  }

  const target = set_number >= 3 ? DECIDING_SET_POINTS_TO_WIN : SET_POINTS_TO_WIN
  const winnerPoints = Math.max(points_team1, points_team2)
  const loserPoints = Math.min(points_team1, points_team2)

  if (winnerPoints < target) {
    throw new Error(`Ein Satz braucht mindestens ${target} Punkte zum Gewinnen`)
  }
  if (winnerPoints - loserPoints < SET_MIN_POINT_LEAD) {
    throw new Error(
      `Ein Satz muss mit mindestens ${SET_MIN_POINT_LEAD} Punkten Vorsprung gewonnen werden`
    )
  }

  return points_team1 > points_team2 ? 1 : 2
}

// Best-of-3: the match is decided once one team has won two sets.
export function matchWinner(sets: SetScore[]): 1 | 2 | null {
  let wins1 = 0
  let wins2 = 0
  for (const set of sets) {
    if (setWinner(set) === 1) wins1++
    else wins2++
    if (wins1 === 2) return 1
    if (wins2 === 2) return 2
  }
  return null
}

export function totalPoints(sets: SetScore[]): {
  team1: number
  team2: number
} {
  return sets.reduce(
    (acc, set) => ({
      team1: acc.team1 + set.points_team1,
      team2: acc.team2 + set.points_team2
    }),
    { team1: 0, team2: 0 }
  )
}
