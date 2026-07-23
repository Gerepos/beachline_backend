export interface SetScore {
  set_number: number
  points_team1: number
  points_team2: number
}

export function setWinner(set: SetScore): 1 | 2 {
  if (set.points_team1 === set.points_team2) {
    throw new Error('Ein Satz kann nicht unentschieden enden')
  }
  return set.points_team1 > set.points_team2 ? 1 : 2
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
