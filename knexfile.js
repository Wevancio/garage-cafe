// Configuración de base de datos. Se elige el motor con DB_CLIENT en .env
// Valores admitidos: sqlite (por defecto), pg, mysql, mssql
require('dotenv').config({ quiet: true });
const path = require('path');

const client = (process.env.DB_CLIENT || 'sqlite').toLowerCase();

const comunes = {
  migrations: { directory: path.join(__dirname, 'migrations') },
  seeds: { directory: path.join(__dirname, 'seeds') },
};

const configs = {
  sqlite: {
    client: 'better-sqlite3',
    connection: { filename: process.env.DB_FILE || path.join(__dirname, 'data', 'garage_cafe.sqlite') },
    useNullAsDefault: true,
    pool: { afterCreate: (conn, done) => { conn.pragma('foreign_keys = ON'); done(); } },
  },
  pg: {
    client: 'pg',
    connection: process.env.DATABASE_URL || {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'garage',
      password: process.env.DB_PASSWORD || 'garage',
      database: process.env.DB_NAME || 'garage_cafe',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    },
  },
  mysql: {
    client: 'mysql2',
    connection: process.env.DATABASE_URL || {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'garage',
      password: process.env.DB_PASSWORD || 'garage',
      database: process.env.DB_NAME || 'garage_cafe',
      dateStrings: false,
    },
  },
  mssql: {
    client: 'mssql',
    connection: {
      server: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 1433),
      user: process.env.DB_USER || 'sa',
      password: process.env.DB_PASSWORD || 'Garage_Cafe_2026',
      database: process.env.DB_NAME || 'garage_cafe',
      options: { trustServerCertificate: true },
    },
  },
};

if (!configs[client]) {
  throw new Error(`DB_CLIENT no válido: "${client}". Usa sqlite, pg, mysql o mssql.`);
}

module.exports = { ...comunes, ...configs[client] };
