/* eslint-disable no-undef */
exports.up = (pgm) => {
  pgm.createTable('Matches', {
    match_id: {
      type: 'SERIAL',
      primaryKey: true,
      notNull: true
    },
    tournament_id: { type: 'integer', notNull: true },
    bracket: { type: 'string', notNull: true }, // 'winner' | 'loser' | 'group'
    round: { type: 'integer', notNull: true },
    court_number: { type: 'integer', notNull: false },
    court_order: { type: 'integer', notNull: false },
    team1_id: { type: 'integer', notNull: false },
    team2_id: { type: 'integer', notNull: false },
    winner_id: { type: 'integer', notNull: false },
    status: { type: 'string', notNull: true, default: 'pending' }, // 'pending' | 'live' | 'done'
    createdAt: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp')
    }
  })

  pgm.addConstraint('Matches', 'ForeignKey_Match_Tournament_ID', {
    foreignKeys: {
      columns: 'tournament_id',
      references: 'Tournaments'
    }
  })

  pgm.addConstraint('Matches', 'ForeignKey_Match_Team1_ID', {
    foreignKeys: {
      columns: 'team1_id',
      references: 'Teams'
    }
  })

  pgm.addConstraint('Matches', 'ForeignKey_Match_Team2_ID', {
    foreignKeys: {
      columns: 'team2_id',
      references: 'Teams'
    }
  })

  pgm.addConstraint('Matches', 'ForeignKey_Match_Winner_ID', {
    foreignKeys: {
      columns: 'winner_id',
      references: 'Teams'
    }
  })
}
