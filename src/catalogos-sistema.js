// Catálogos del sistema (3FN): estados, tipos y orígenes que antes eran texto repetido.
// `clave` es fija y la usa el código; `nombre` es lo que ve el usuario y se puede editar.
// Las filas listadas aquí son del sistema: no se pueden borrar ni cambiar su clave.
const SISTEMA = {
  estado_mesa: [[1, 'disponible', 'Disponible'], [2, 'reservada', 'Reservada'], [3, 'fuera_servicio', 'Fuera de servicio']],
  estado_reserva: [[1, 'pendiente', 'Pendiente'], [2, 'confirmada', 'Confirmada'], [3, 'completada', 'Completada'], [4, 'cancelada', 'Cancelada']],
  origen_reserva: [[1, 'personal', 'Personal del café'], [2, 'web', 'Sitio web']],
  tipo_pedido: [[1, 'mesa', 'En mesa'], [2, 'llevar', 'Para llevar']],
  estado_pedido: [[1, 'abierto', 'Abierto'], [2, 'pagado', 'Pagado'], [3, 'cancelado', 'Cancelado']],
};

// Crea las tablas clave/nombre y sus filas del sistema
async function crearCatalogosSistema(knex) {
  for (const [tabla, filas] of Object.entries(SISTEMA)) {
    if (!(await knex.schema.hasTable(tabla))) {
      await knex.schema.createTable(tabla, (t) => {
        t.increments('id').primary();
        t.string('clave', 20).notNullable().unique();
        t.string('nombre', 50).notNullable();
      });
    }
    for (const [id, clave, nombre] of filas) {
      if (!(await knex(tabla).where('clave', clave).first())) await knex(tabla).insert({ id, clave, nombre });
    }
    if (knex.client.config.client === 'pg') {
      await knex.raw(`SELECT setval(pg_get_serial_sequence('${tabla}', 'id'), (SELECT MAX(id) FROM ${tabla}))`);
    }
  }
}

const esDelSistema = (tabla, clave) => (SISTEMA[tabla] || []).some(([, c]) => c === clave);

module.exports = { SISTEMA, crearCatalogosSistema, esDelSistema };
