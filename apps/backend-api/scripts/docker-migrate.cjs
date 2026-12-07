const { Client } = require('pg');
const { drizzle } = require('drizzle-orm/node-postgres');
const { migrate } = require('drizzle-orm/node-postgres/migrator');
const { join } = require('node:path');

async function main() {
  const connectionString = process.env.MIGRATION_DATABASE_URL;
  const password = process.env.PHARMACY_DB_APP_PASSWORD;
  if (!connectionString || !password) throw new Error('Missing local database configuration');

  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock(hashtext('pharmacy-docker-migrate'))");
    await migrate(drizzle(client), { migrationsFolder: join(__dirname, '../drizzle') });
    await client.query('BEGIN');
    await client.query(`DO $$ BEGIN
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'pharmacy_app') THEN
        CREATE ROLE pharmacy_app LOGIN;
      END IF;
    END $$`);
    const { rows: [{ statement }] } = await client.query(
      "SELECT format('ALTER ROLE pharmacy_app PASSWORD %L', $1::text) AS statement", [password],
    );
    await client.query(statement);
    await client.query(`GRANT USAGE ON SCHEMA public, drizzle TO pharmacy_app;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO pharmacy_app;
      GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO pharmacy_app;
      GRANT SELECT ON drizzle.__drizzle_migrations TO pharmacy_app`);
    await client.query('COMMIT');
    console.log('Local Pharmacy database is ready');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Local Pharmacy database initialization failed', error.code ?? error.cause?.code ?? error.name);
  process.exitCode = 1;
});
