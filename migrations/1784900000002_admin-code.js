/* eslint-disable no-undef */
// Split access into two codes: `password` becomes the view code (open/read),
// `admin_code` is required for writing results. Existing tournaments are
// backfilled with admin_code = password so their single code keeps working.

exports.up = (pgm) => {
  pgm.addColumn('Tournaments', {
    admin_code: { type: 'string', notNull: false }
  })
  pgm.sql('UPDATE "Tournaments" SET admin_code = password WHERE admin_code IS NULL')
}

exports.down = (pgm) => {
  pgm.dropColumn('Tournaments', 'admin_code')
}
