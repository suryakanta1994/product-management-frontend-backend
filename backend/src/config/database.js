require('dotenv').config();

const baseConfig = {
  username: process.env.DBUSER || 'postgres',
  password: process.env.DBPASSWORD || 'postgres',
  database: process.env.DBNAME || 'productmanagement',
  host: process.env.DBHOST || 'localhost',
  port: Number(process.env.DBPORT) || 5432,
  dialect: 'postgres',
  logging: false,
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
};

module.exports = {
  development: baseConfig,
  test: {
    username: process.env.DBUSER_TEST || process.env.DBUSER || baseConfig.username,
    password: process.env.DBPASSWORD_TEST || process.env.DBPASSWORD || baseConfig.password,
    database: process.env.DBNAME_TEST || process.env.DBNAME || `${baseConfig.database}_test`,
    host: process.env.DBHOST_TEST || process.env.DBHOST || baseConfig.host,
    port: Number(process.env.DBPORT_TEST) || Number(process.env.DBPORT) || baseConfig.port,
    dialect: 'postgres',
    logging: false,
    pool: baseConfig.pool
  },
  production: baseConfig
};
