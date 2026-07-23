/* eslint-disable no-undef */
exports.up = (pgm) => {
  pgm.createTable('Sets', {
    set_id: {
      type: 'SERIAL',
      primaryKey: true,
      notNull: true
    },
    match_id: { type: 'integer', notNull: true },
    set_number: { type: 'integer', notNull: true },
    points_team1: { type: 'integer', notNull: true },
    points_team2: { type: 'integer', notNull: true },
    voided: { type: 'boolean', notNull: true, default: false }, // undo = void, never hard-delete
    createdAt: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp')
    }
  })

  pgm.addConstraint('Sets', 'ForeignKey_Set_Match_ID', {
    foreignKeys: {
      columns: 'match_id',
      references: 'Matches'
    }
  })
}
