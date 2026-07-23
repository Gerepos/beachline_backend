import { BracketMatch, BracketTeam } from './types'
import { buildWinnerRounds, defaultIdGenerator } from './winnerBracket'

function emptyMatch(
  id: number,
  round: number,
  bracket: 'loser' | 'grand_final',
  isBye = false
): BracketMatch {
  return {
    id,
    round,
    bracket,
    team1: null,
    team2: null,
    winner: null,
    isBye,
    nextMatchId: null,
    nextSlot: null,
    loserNextMatchId: null,
    loserNextSlot: null
  }
}

// Builds the loser bracket from the winner-bracket rounds.
// Only WB round 1 can contain byes (see winnerBracket.ts), so the "gap" a
// bye leaves behind (no loser produced) only has to be handled once, in the
// very first loser-bracket round. Every later round merges real, always-full
// slots: winners of the previous LB round against losers freshly dropping
// from the next WB round.
function buildLoserRounds(
  winnerRounds: BracketMatch[][],
  nextId: () => number
): BracketMatch[] {
  const rounds = winnerRounds.length
  const lbMatches: BracketMatch[] = []
  let lbRound = 1

  const round1 = winnerRounds[0]
  let carry: BracketMatch[] = []
  for (let i = 0; i < round1.length; i += 2) {
    const isBye = round1[i].isBye || round1[i + 1].isBye
    const match = emptyMatch(nextId(), lbRound, 'loser', isBye)
    round1[i].loserNextMatchId = match.id
    round1[i].loserNextSlot = 1
    round1[i + 1].loserNextMatchId = match.id
    round1[i + 1].loserNextSlot = 2
    carry.push(match)
  }
  lbMatches.push(...carry)

  for (let m = 1; m <= rounds - 1; m++) {
    if (m > 1) {
      lbRound++
      const stage: BracketMatch[] = []
      for (let i = 0; i < carry.length; i += 2) {
        const match = emptyMatch(nextId(), lbRound, 'loser')
        carry[i].nextMatchId = match.id
        carry[i].nextSlot = 1
        carry[i + 1].nextMatchId = match.id
        carry[i + 1].nextSlot = 2
        stage.push(match)
      }
      lbMatches.push(...stage)
      carry = stage
    }

    lbRound++
    const wbLosers = winnerRounds[m]
    const stage: BracketMatch[] = []
    for (let i = 0; i < carry.length; i++) {
      const match = emptyMatch(nextId(), lbRound, 'loser')
      carry[i].nextMatchId = match.id
      carry[i].nextSlot = 1
      wbLosers[i].loserNextMatchId = match.id
      wbLosers[i].loserNextSlot = 2
      stage.push(match)
    }
    lbMatches.push(...stage)
    carry = stage
  }

  return lbMatches
}

export function buildDoubleElimination(teams: BracketTeam[]): BracketMatch[] {
  const nextId = defaultIdGenerator()
  const winnerRounds = buildWinnerRounds(teams, nextId)
  const loserMatches = buildLoserRounds(winnerRounds, nextId)

  const wbFinal = winnerRounds[winnerRounds.length - 1][0]
  const lbFinal = loserMatches[loserMatches.length - 1]
  const grandFinal = emptyMatch(nextId(), wbFinal.round + 1, 'grand_final')
  wbFinal.nextMatchId = grandFinal.id
  wbFinal.nextSlot = 1
  lbFinal.nextMatchId = grandFinal.id
  lbFinal.nextSlot = 2

  return [...winnerRounds.flat(), ...loserMatches, grandFinal]
}
