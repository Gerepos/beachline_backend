import { Pool } from 'pg'

async function setup() {
  // print info
  const test_db = process.env.PGDATABASE

  // Safety guard: this script DROPs the target database. Refuse to run unless
  // the name clearly marks a test database, so a mis-pointed PGDATABASE can
  // never wipe production/dev data.
  if (!test_db || !/test/i.test(test_db)) {
    console.error(
      `Refusing to run setup-test-db: PGDATABASE ("${test_db ?? ''}") must contain "test".`
    )
    process.exit(1)
  }

  console.log(
    `preparing 
      test-db:    ${test_db}
      on host:    ${process.env.PGHOST}:${process.env.PGPORT} 
      with user:  ${process.env.PGUSER}`
  )
  console.log(process.argv)

  // connect
  const pool = new Pool({
    host: process.env.PGHOST,
    database: 'postgres', // connect to standard db in order to setup the test-db
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000
  })

  // drop
  let res = await pool.query(
    `DROP DATABASE IF EXISTS "${test_db}" WITH (FORCE)`
  )
  console.log(res.command, test_db)

  // create
  res = await pool.query(`CREATE DATABASE "${test_db}"`)
  console.log(res.command, test_db)

  // list
  res = await pool.query(
    'SELECT datname FROM pg_database WHERE datistemplate = false'
  )
  console.log('all databases: ')
  console.log(res.rows)

  process.exit(0)
}

setup()
