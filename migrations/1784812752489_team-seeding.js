/* eslint-disable no-undef */
exports.up = (pgm) => {
  pgm.addColumn('Teams', {
    seed_points: { type: 'integer', notNull: false },
    seed_position: { type: 'integer', notNull: false }
  })
}
