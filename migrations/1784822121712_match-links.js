/* eslint-disable no-undef */
exports.up = (pgm) => {
  pgm.addColumn('Matches', {
    position: { type: 'integer', notNull: true, default: 0 }, // stable order within a round
    group_id: { type: 'integer', notNull: false }, // only set for bracket = 'group'
    next_match_id: { type: 'integer', notNull: false },
    next_slot: { type: 'integer', notNull: false }, // 1 or 2
    loser_next_match_id: { type: 'integer', notNull: false },
    loser_next_slot: { type: 'integer', notNull: false }
  })

  pgm.addConstraint('Matches', 'ForeignKey_Match_Next_Match_ID', {
    foreignKeys: {
      columns: 'next_match_id',
      references: 'Matches'
    }
  })

  pgm.addConstraint('Matches', 'ForeignKey_Match_Loser_Next_Match_ID', {
    foreignKeys: {
      columns: 'loser_next_match_id',
      references: 'Matches'
    }
  })

  pgm.addConstraint('Matches', 'ForeignKey_Match_Group_ID', {
    foreignKeys: {
      columns: 'group_id',
      references: 'Groups'
    }
  })
}
