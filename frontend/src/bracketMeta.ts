import type { Match, Team, TournamentFormat } from './types'

// Full round name from the number of matches in that round.
// In double elimination the grand final is the real final, so the winner
// bracket names are shifted one level down (named as if there were 2x matches).
function winnerRoundName(matchesInRound: number, isDouble: boolean): string {
  const m = isDouble ? matchesInRound * 2 : matchesInRound
  switch (m) {
    case 1: return 'Finale'
    case 2: return 'Halbfinale'
    case 4: return 'Viertelfinale'
    case 8: return 'Achtelfinale'
    case 16: return 'Sechzehntelfinale'
    default: return `Letzte ${m}`
  }
}

export interface BracketMeta {
  // match_id -> round name ("Viertelfinale", "Verlierer-Achtelfinale", "Finale")
  roundName: Map<number, string>
  // match_id -> reference used in labels ("Viertelfinale 1", "Verlierer-Finale")
  refName: Map<number, string>
  // "<matchId>.<slot>" -> which match feeds it and how
  slotSource: Map<string, { kind: 'winner' | 'loser'; fromMatchId: number }>
}

export function computeBracketMeta(matches: Match[], format: TournamentFormat): BracketMeta {
  const isDouble = format === 'double_elim'
  const winner = matches.filter((m) => m.bracket === 'winner')
  const loser = matches.filter((m) => m.bracket === 'loser')
  const gf = matches.find((m) => m.bracket === 'grand_final')
  const byId = new Map(matches.map((m) => [m.match_id, m]))

  const roundName = new Map<number, string>()
  const refName = new Map<number, string>()

  const setNames = (list: Match[], name: string) => {
    const sorted = [...list].sort((a, b) => a.position - b.position)
    sorted.forEach((m, i) => {
      roundName.set(m.match_id, name)
      refName.set(m.match_id, sorted.length > 1 ? `${name} ${i + 1}` : name)
    })
  }

  const wbRounds = [...new Set(winner.map((m) => m.round))].sort((a, b) => a - b)
  wbRounds.forEach((r) => {
    const inR = winner.filter((m) => m.round === r)
    setNames(inR, winnerRoundName(inR.length, isDouble))
  })
  if (gf) { roundName.set(gf.match_id, 'Finale'); refName.set(gf.match_id, 'Finale') }

  // Loser-bracket naming: name each round after the winner-bracket round whose
  // losers drop into it; the pure consolidation rounds (no fresh drop-in) get a
  // "· Zwischenrunde" suffix. The final loser round is simply "Verlierer-Finale".
  const lbRounds = [...new Set(loser.map((m) => m.round))].sort((a, b) => a - b)
  const dropWbRound = new Map<number, number>()
  for (const w of winner) {
    if (w.loser_next_match_id != null) {
      const t = byId.get(w.loser_next_match_id)
      if (t && t.bracket === 'loser') dropWbRound.set(t.round, w.round)
    }
  }
  const wbCount = (round: number) => winner.filter((m) => m.round === round).length
  const maxLb = lbRounds[lbRounds.length - 1]
  let lastDrop = 'Verlierer-Runde'
  lbRounds.forEach((r) => {
    const inR = loser.filter((m) => m.round === r)
    let name: string
    if (r === maxLb) name = 'Verlierer-Finale'
    else if (dropWbRound.has(r)) {
      name = 'Verlierer-' + winnerRoundName(wbCount(dropWbRound.get(r)!), isDouble)
      lastDrop = name
    } else name = `${lastDrop} · Zwischenrunde`
    setNames(inR, name)
  })

  const slotSource = new Map<string, { kind: 'winner' | 'loser'; fromMatchId: number }>()
  for (const m of matches) {
    if (m.next_match_id != null && m.next_slot != null)
      slotSource.set(`${m.next_match_id}.${m.next_slot}`, { kind: 'winner', fromMatchId: m.match_id })
    if (m.loser_next_match_id != null && m.loser_next_slot != null)
      slotSource.set(`${m.loser_next_match_id}.${m.loser_next_slot}`, { kind: 'loser', fromMatchId: m.match_id })
  }

  return { roundName, refName, slotSource }
}

// Text for a match slot: the team name if known, otherwise what it is waiting for
// ("Wartet auf Gewinner/Verlierer aus <Runde>"), or "Freilos" for a bye.
export function slotText(teams: Team[], match: Match, slot: 1 | 2, meta: BracketMeta): string {
  const teamId = slot === 1 ? match.team1_id : match.team2_id
  if (teamId != null) {
    const t = teams.find((x) => x.team_id === teamId)
    if (t) return t.player2_name ? `${t.player1_name} / ${t.player2_name}` : t.player1_name
  }
  const src = meta.slotSource.get(`${match.match_id}.${slot}`)
  if (!src) return match.status === 'bye' ? 'Freilos' : 'offen'
  const from = meta.refName.get(src.fromMatchId) ?? 'Spiel'
  return `Wartet auf ${src.kind === 'winner' ? 'Gewinner' : 'Verlierer'} aus ${from}`
}
