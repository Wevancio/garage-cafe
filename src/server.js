require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const db = require('./db');
const crearApp = require('./app');

async function iniciar() {
  fs.mkdirSync(path.join(__dirname, '..', 'data'), { recursive: true });
  // Aplica migraciones pendientes y carga datos demo si la BD está vacía
  await db.migrate.latest();
  const hay = await db('tipo_usuario').count({ n: '*' }).first();
  if (Number(hay.n) === 0) {
    console.log('Base de datos vacía: cargando datos de demostración…');
    await db.seed.run();
  }
  const puerto = Number(process.env.PORT || 3000);
  crearApp().listen(puerto, () => {
    console.log(`☕ Garage Café en http://localhost:${puerto}  (BD: ${db.client.config.client})`);
  });
}

iniciar().catch((e) => { console.error(e); process.exit(1); });
