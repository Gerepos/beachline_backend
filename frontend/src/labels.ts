import type { TournamentFormat } from './types'

export function formatLabel(format: TournamentFormat): string {
  switch (format) {
    case 'single_elim':
      return 'Single Out'
    case 'double_elim':
      return 'Double Out'
    case 'groups_ko':
      return 'Gruppenphase + K.O.'
    case 'groups_ko_tiered':
      return 'Gruppenphase (mehrstufig) + K.O.'
    default:
      return format
  }
}

// "Felder" is a free-text label field (e.g. "A,B,C,D" or "1-4"). If the user
// gave one label per court, use it; otherwise fall back to the plain number.
export function courtLabel(courtsField: string, courtNumber: number): string {
  const labels = courtsField
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return labels[courtNumber - 1] ?? String(courtNumber)
}

// Standard bracket naming: a round's match count alone determines the name
// (1 match = Finale, 2 = Halbfinale, ...), regardless of the round number.
export function roundLabel(matchesInRound: number, roundNumber: number): string {
  switch (matchesInRound) {
    case 1:
      return 'Finale'
    case 2:
      return 'Halbfinale'
    case 4:
      return 'Viertelfinale'
    case 8:
      return 'Achtelfinale'
    case 16:
      return 'Sechzehntelfinale'
    default:
      return `Runde ${roundNumber}`
  }
}
