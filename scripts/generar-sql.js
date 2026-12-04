// Genera el DDL del esquema (3FN) para cada motor a partir de la migración inicial de Knex,
// incluidas las filas de los catálogos del sistema (estados, tipos y orígenes).
// Uso: node scripts/generar-sql.js  → escribe docs/sql/esquema_<motor>.sql
const fs = require('fs');
const path = require('path');
const knex = require('knex');

const motores = { postgresql: 'pg', mysql: 'mysql2', sqlserver: 'mssql', sqlite: 'better-sqlite3' };
const inicial = path.join(__dirname, '..', 'migrations', '20261111000000_esquema_inicial.js');

(async () => {
  for (const [nombre, client] of Object.entries(motores)) {
    const k = knex({ client, useNullAsDefault: true });
    const sentencias = [];
    const capturar = (texto) => { sentencias.push(texto); return Promise.resolve(); };
    // Knex «falso»: en vez de ejecutar, guarda el SQL que se ejecutaría
    const falso = (tabla) => ({
      where() { return this; },
      first: () => Promise.resolve(undefined),
      insert: (filas) => capturar(k(tabla).insert(filas).toString()),
    });
    Object.assign(falso, {
      fn: k.fn, client: { config: { client } },
      raw: (sql) => capturar(k.raw(sql).toString()),
      schema: {
        createTable: (n, cb) => capturar(k.schema.createTable(n, cb).toString()),
        alterTable: (n, cb) => capturar(k.schema.alterTable(n, cb).toString()),
        hasTable: () => Promise.resolve(false),
      },
    });
    await require(inicial).up(falso);
    const sql = `-- Esquema Garage Café en 3FN para ${nombre} (generado desde migrations/ con scripts/generar-sql.js)\n\n`
      + sentencias.join(';\n').replace(/;\s*;/g, ';').split(';\n').map((s) => s.trim()).filter(Boolean).join(';\n\n') + ';\n';
    fs.writeFileSync(path.join(__dirname, '..', 'docs', 'sql', `esquema_${nombre}.sql`), sql);
    console.log(`docs/sql/esquema_${nombre}.sql`);
    await k.destroy();
  }
})();
