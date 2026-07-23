import type { TournamentFormat } from './types'

export function formatLabel(format: TournamentFormat): string {
  switch (format) {
    case 'single_elim':
      return 'Single Out'
    case 'double_elim':
      return 'Double Out'
    case 'groups_ko':
      return 'Gruppenphase + K.O.'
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
