/* eslint-disable no-undef */
exports.up = (pgm) => {
  pgm.addColumn('Tournaments', {
    format: {
      type: 'string',
      notNull: true,
      default: 'single_elim'
    },
    court_count: {
      type: 'integer',
      notNull: true,
      default: 1
    }
  })
}
