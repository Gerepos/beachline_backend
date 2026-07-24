/* eslint-disable no-undef */
// Perf: FK columns are not auto-indexed in Postgres, but every read path filters
// by them (getBracket: WHERE tournament_id; standings/join: match_id).
// Integrity: a tournament code must be unique - getTournamentByCode returns
// rows[0], so a duplicate code would silently resolve to the wrong tournament.

exports.up = (pgm) => {
  pgm.createIndex('Matches', 'tournament_id')
  pgm.createIndex('Matches', 'group_id')
  pgm.createIndex('Teams', 'tournament_id')
  pgm.createIndex('Teams', 'group_id')
  pgm.createIndex('Groups', 'tournament_id')
  pgm.createIndex('Sets', 'match_id')

  // Enforces one tournament per access code. If existing rows already contain
  // duplicate codes this migration fails on purpose - resolve the duplicates first.
  pgm.addConstraint('Tournaments', 'unique_tournament_password', {
    unique: 'password'
  })
}

exports.down = (pgm) => {
  pgm.dropConstraint('Tournaments', 'unique_tournament_password')
  pgm.dropIndex('Sets', 'match_id')
  pgm.dropIndex('Groups', 'tournament_id')
  pgm.dropIndex('Teams', 'group_id')
  pgm.dropIndex('Teams', 'tournament_id')
  pgm.dropIndex('Matches', 'group_id')
  pgm.dropIndex('Matches', 'tournament_id')
}
