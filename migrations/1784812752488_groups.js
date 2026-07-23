/* eslint-disable no-undef */
exports.up = (pgm) => {
  pgm.createTable('Groups', {
    group_id: {
      type: 'SERIAL',
      primaryKey: true,
      notNull: true
    },
    tournament_id: { type: 'integer', notNull: true },
    name: { type: 'string', notNull: true },
    createdAt: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp')
    }
  })

  pgm.addConstraint('Groups', 'ForeignKey_Group_Tournament_ID', {
    foreignKeys: {
      columns: 'tournament_id',
      references: 'Tournaments'
    }
  })

  pgm.addConstraint('Teams', 'ForeignKey_Team_Group_ID', {
    foreignKeys: {
      columns: 'group_id',
      references: 'Groups'
    }
  })
}
