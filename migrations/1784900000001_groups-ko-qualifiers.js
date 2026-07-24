/* eslint-disable no-undef */
// How many teams per group advance to the knockout stage (format 'groups_ko').
// Nullable: only meaningful for that format.

exports.up = (pgm) => {
  pgm.addColumn('Tournaments', {
    qualifiers_per_group: { type: 'integer', notNull: false }
  })
}

exports.down = (pgm) => {
  pgm.dropColumn('Tournaments', 'qualifiers_per_group')
}
