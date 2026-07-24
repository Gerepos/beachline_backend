export interface SetScore {
  set_number: number
  points_team1: number
  points_team2: number
}

// Historical defaults - official beach volleyball rule (best-of-3, sets 1+2
// to 21, deciding 3rd set to 15, always 2-point lead). Callers that don't
// pass rules get exactly this, unchanged from before rules became
// configurable per tournament.
export const SET_POINTS_TO_WIN = 21
export const DECIDING_SET_POINTS_TO_WIN = 15
export const SET_MIN_POINT_LEAD = 2
export const SETS_TO_WIN = 2

export interface SetRules {
  pointsPerSet?: number
  decidingSetPoints?: number
  setsToWin?: number
}

interface ResolvedSetRules {
  pointsPerSet: number
  decidingSetPoints: number
  setsToWin: number
}

function resolveRules(rules?: SetRules): ResolvedSetRules {
  return {
    pointsPerSet: rules?.pointsPerSet ?? SET_POINTS_TO_WIN,
    decidingSetPoints: rules?.decidingSetPoints ?? DECIDING_SET_POINTS_TO_WIN,
    setsToWin: rules?.setsToWin ?? SETS_TO_WIN
  }
}

// A set is "deciding" when it's the last set the match could possibly need
// (score tied at setsToWin-1 apiece) - e.g. set 3 in a Best-of-3, set 5 in a
// Best-of-5. Best-of-1 has no tie to break, so it never counts as deciding.
function isDecidingSet(setNumber: number, setsToWin: number): boolean {
  return setsToWin > 1 && setNumber === 2 * setsToWin - 1
}

export function validateSetPoints(points_team1: number, points_team2: number) {
  if (
    !Number.isInteger(points_team1) ||
    !Number.isInteger(points_team2) ||
    points_team1 < 0 ||
    points_team2 < 0
  ) {
    throw new Error('Punkte müssen ganze, nicht-negative Zahlen sein')
  }
}

// Win at the target score or higher, but only with a lead of at least 2
// (so 21:20 isn't decided yet - it continues to 22:20, 23:21, ...).
export function setWinner(set: SetScore, rules?: SetRules): 1 | 2 {
  const { points_team1, points_team2, set_number } = set
  validateSetPoints(points_team1, points_team2)
  if (points_team1 === points_team2) {
    throw new Error('Ein Satz kann nicht unentschieden enden')
  }

  const { pointsPerSet, decidingSetPoints, setsToWin } = resolveRules(rules)
  const target = isDecidingSet(set_number, setsToWin)
    ? decidingSetPoints
    : pointsPerSet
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

// The match is decided once one team has won rules.setsToWin sets
// (Best-of-1 = 1, Best-of-3 = 2, Best-of-5 = 3).
export function matchWinner(sets: SetScore[], rules?: SetRules): 1 | 2 | null {
  const { setsToWin } = resolveRules(rules)
  let wins1 = 0
  let wins2 = 0
  for (const set of sets) {
    if (setWinner(set, rules) === 1) wins1++
    else wins2++
    if (wins1 === setsToWin) return 1
    if (wins2 === setsToWin) return 2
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
