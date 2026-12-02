const knex = require('knex');
const config = require('../knexfile');

const db = knex(config);

// Normaliza fechas: SQLite guarda milisegundos, PG/MySQL devuelven Date o string
db.aFecha = (v) => {
  if (v == null) return null;
  if (v instanceof Date) return v;
  if (typeof v === 'number') return new Date(v);
  if (/^\d+$/.test(v)) return new Date(Number(v));
  return new Date(String(v).replace(' ', 'T'));
};

module.exports = db;
