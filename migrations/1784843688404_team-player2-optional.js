/* eslint-disable no-undef */
exports.up = (pgm) => {
  pgm.alterColumn('Teams', 'player2_name', { notNull: false })
}
