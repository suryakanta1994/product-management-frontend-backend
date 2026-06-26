const { sequelize } = require('./src/models');
const { Client } = require('pg');
const config = require('./src/config/database');

async function ensureTestDatabaseExists() {
  const testCfg = config.test;

  // Connect to maintenance DB to create the test database if needed
  // (Postgres commonly uses 'postgres' as maintenance DB.)
  const client = new Client({
    host: testCfg.host,
    port: testCfg.port,
    user: testCfg.username,
    password: testCfg.password,
    database: 'postgres'
  });

  await client.connect();
  const dbName = testCfg.database;

  await client.query(`CREATE DATABASE "${dbName}"`);
  await client.end();
}

module.exports = async () => {
  // Ensure test DB exists + is synchronized before tests run
  try {
    try {
      await ensureTestDatabaseExists();
    } catch (err) {
      // Ignore duplicate database errors
      const msg = String(err && err.message ? err.message : err);
      if (!msg.includes('already exists')) {
        throw err;
      }
    }

    await sequelize.authenticate();
    await sequelize.sync({ force: true });
  } catch (err) {
    console.warn('Jest setup failed to sync DB:', err.message || err);
  }
};

