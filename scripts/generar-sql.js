// Genera el DDL del esquema para cada motor a partir de las migraciones de Knex.
// Uso: node scripts/generar-sql.js  → escribe docs/sql/esquema_<motor>.sql
const fs = require('fs');
const path = require('path');
const knex = require('knex');

const motores = { postgresql: 'pg', mysql: 'mysql2', sqlserver: 'mssql', sqlite: 'better-sqlite3' };
const dirMig = path.join(__dirname, '..', 'migrations');

(async () => {
  for (const [nombre, client] of Object.entries(motores)) {
    const k = knex({ client, useNullAsDefault: true });
    const sentencias = [];
    const capturar = (builder) => { sentencias.push(builder.toString()); return Promise.resolve(); };
    const falso = {
      fn: k.fn, raw: k.raw.bind(k),
      schema: {
        createTable: (n, cb) => capturar(k.schema.createTable(n, cb)),
        alterTable: (n, cb) => capturar(k.schema.alterTable(n, cb)),
      },
    };
    for (const archivo of fs.readdirSync(dirMig).sort()) await require(path.join(dirMig, archivo)).up(falso);
    const sql = `-- Esquema Garage Café para ${nombre} (generado desde migrations/ con scripts/generar-sql.js)\n\n`
      + sentencias.join(';\n').replace(/;\s*;/g, ';').split(';\n').map((s) => s.trim()).filter(Boolean).join(';\n\n') + ';\n';
    fs.writeFileSync(path.join(__dirname, '..', 'docs', 'sql', `esquema_${nombre}.sql`), sql);
    console.log(`docs/sql/esquema_${nombre}.sql`);
    await k.destroy();
  }
})();
