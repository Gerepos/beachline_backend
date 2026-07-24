/* eslint-disable no-undef */
// Sportart pro Turnier (Beach/Halle/Rasen) + konfigurierbares Satz-Scoring.
// Defaults entsprechen exakt dem bisherigen hart codierten Verhalten
// (Beach, 21 Punkte, Entscheidungssatz 15, Best-of-3) - bestehende Turniere
// verhalten sich nach der Migration unveraendert.

exports.up = (pgm) => {
  pgm.addColumn('Tournaments', {
    sport_type: { type: 'string', notNull: true, default: 'beach' },
    points_per_set: { type: 'integer', notNull: true, default: 21 },
    deciding_set_points: { type: 'integer', notNull: true, default: 15 },
    sets_to_win: { type: 'integer', notNull: true, default: 2 }
  })
}

exports.down = (pgm) => {
  pgm.dropColumn('Tournaments', [
    'sport_type',
    'points_per_set',
    'deciding_set_points',
    'sets_to_win'
  ])
}
