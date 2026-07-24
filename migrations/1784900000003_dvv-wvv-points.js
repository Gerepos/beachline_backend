/* eslint-disable no-undef */
// Split seeding points into DVV and WVV. DVV dominates WVV lexicographically
// (any DVV advantage outranks any WVV total). Existing single seed_points are
// treated as WVV (backfill).

exports.up = (pgm) => {
  pgm.addColumn('Teams', {
    dvv_points: { type: 'integer', notNull: false },
    wvv_points: { type: 'integer', notNull: false }
  })
  pgm.sql('UPDATE "Teams" SET wvv_points = seed_points WHERE seed_points IS NOT NULL')
}

exports.down = (pgm) => {
  pgm.dropColumn('Teams', ['dvv_points', 'wvv_points'])
}
