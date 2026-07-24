/* eslint-disable no-undef */
// Format 'groups_ko_tiered': a second group phase (placement pools by rank)
// followed by a cascading placement bracket. Additive - existing tournaments
// are unaffected (Groups.phase defaults to 1, the phase they already are).

exports.up = (pgm) => {
  pgm.addColumn('Tournaments', {
    pool_depth: { type: 'integer', notNull: false }
  })
  pgm.addColumn('Groups', {
    phase: { type: 'integer', notNull: true, default: 1 }
  })
  pgm.addColumn('Matches', {
    tier: { type: 'integer', notNull: false }
  })
}

exports.down = (pgm) => {
  pgm.dropColumn('Tournaments', 'pool_depth')
  pgm.dropColumn('Groups', 'phase')
  pgm.dropColumn('Matches', 'tier')
}
