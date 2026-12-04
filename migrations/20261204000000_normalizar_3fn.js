// Convierte una base creada con el esquema anterior a la tercera forma normal, conservando los datos:
//   mesa.ubicacion (texto)            → ubicacion + mesa.ubicacion_id
//   mesa.estado (texto)               → estado_mesa + mesa.estado_mesa_id («ocupada» pasa a ser derivado)
//   reserva.cliente_nombre/_telefono  → cliente + reserva.cliente_id
//   reserva.estado / reserva.origen   → estado_reserva / origen_reserva
//   pedido.tipo / pedido.estado       → tipo_pedido / estado_pedido
//   pedido.total, detalle.subtotal    → se eliminan (derivados; se calculan al consultar)
// Una base nueva ya nace normalizada y esta migración no hace nada.
const { crearCatalogosSistema } = require('../src/catalogos-sistema');

// SQLite reconstruye tablas para quitar columnas; necesita estar fuera de una transacción
exports.config = { transaction: false };

async function idPorClave(knex, tabla) {
  return Object.fromEntries((await knex(tabla).select('id', 'clave')).map((r) => [r.clave, r.id]));
}

exports.up = async (knex) => {
  if (!(await knex.schema.hasColumn('reserva', 'cliente_nombre'))) return;
  const sqlite = /sqlite/.test(knex.client.config.client?.prototype?.driverName || knex.client.driverName || '');
  if (sqlite) await knex.raw('PRAGMA foreign_keys = OFF');

  await crearCatalogosSistema(knex);

  // --- mesa ---
  await knex.schema.createTable('ubicacion', (t) => {
    t.increments('id').primary();
    t.string('nombre', 50).notNullable().unique();
  });
  const nombresUb = [...new Set((await knex('mesa').select('ubicacion')).map((m) => m.ubicacion).filter(Boolean))];
  for (const nombre of nombresUb) await knex('ubicacion').insert({ nombre });
  const ub = Object.fromEntries((await knex('ubicacion')).map((u) => [u.nombre, u.id]));
  const em = await idPorClave(knex, 'estado_mesa');
  await knex.schema.alterTable('mesa', (t) => {
    t.integer('ubicacion_id').unsigned().references('id').inTable('ubicacion');
    t.integer('estado_mesa_id').unsigned().references('id').inTable('estado_mesa');
  });
  for (const m of await knex('mesa')) {
    await knex('mesa').where('id', m.id).update({ ubicacion_id: ub[m.ubicacion] ?? null, estado_mesa_id: em[m.estado] ?? em.disponible });
  }
  await knex.schema.alterTable('mesa', (t) => { t.dropColumn('ubicacion'); t.dropColumn('estado'); });

  // --- reserva ---
  await knex.schema.createTable('cliente', (t) => {
    t.increments('id').primary();
    t.string('nombre', 100).notNullable();
    t.string('telefono', 20);
    t.timestamp('creado_en').defaultTo(knex.fn.now());
    t.index(['telefono']);
  });
  const er = await idPorClave(knex, 'estado_reserva');
  const orr = await idPorClave(knex, 'origen_reserva');
  await knex.schema.alterTable('reserva', (t) => {
    t.integer('cliente_id').unsigned().references('id').inTable('cliente');
    t.integer('estado_reserva_id').unsigned().references('id').inTable('estado_reserva');
    t.integer('origen_reserva_id').unsigned().references('id').inTable('origen_reserva');
  });
  const tieneOrigen = await knex.schema.hasColumn('reserva', 'origen');
  const clientes = new Map();
  for (const r of await knex('reserva').orderBy('id')) {
    const llave = `${r.cliente_nombre}|${r.cliente_telefono || ''}`;
    if (!clientes.has(llave)) {
      const [x] = await knex('cliente').insert({ nombre: r.cliente_nombre, telefono: r.cliente_telefono || null }, ['id']);
      clientes.set(llave, typeof x === 'object' ? x.id : x);
    }
    await knex('reserva').where('id', r.id).update({
      cliente_id: clientes.get(llave), estado_reserva_id: er[r.estado] ?? er.pendiente,
      origen_reserva_id: (tieneOrigen && orr[r.origen]) || orr.personal,
    });
  }
  await knex.schema.alterTable('reserva', (t) => {
    t.dropColumn('cliente_nombre'); t.dropColumn('cliente_telefono'); t.dropColumn('estado');
    if (tieneOrigen) t.dropColumn('origen');
  });

  // --- pedido y detalle ---
  const tp = await idPorClave(knex, 'tipo_pedido');
  const ep = await idPorClave(knex, 'estado_pedido');
  await knex.schema.alterTable('pedido', (t) => {
    t.integer('tipo_pedido_id').unsigned().references('id').inTable('tipo_pedido');
    t.integer('estado_pedido_id').unsigned().references('id').inTable('estado_pedido');
  });
  for (const [clave, id] of Object.entries(tp)) await knex('pedido').where('tipo', clave).update({ tipo_pedido_id: id });
  for (const [clave, id] of Object.entries(ep)) await knex('pedido').where('estado', clave).update({ estado_pedido_id: id });
  await knex('pedido').whereNull('tipo_pedido_id').update({ tipo_pedido_id: tp.mesa });
  await knex('pedido').whereNull('estado_pedido_id').update({ estado_pedido_id: ep.abierto });
  await knex.schema.alterTable('pedido', (t) => { t.dropColumn('tipo'); t.dropColumn('estado'); t.dropColumn('total'); });
  await knex.schema.alterTable('detalle_pedido', (t) => { t.dropColumn('subtotal'); });

  if (sqlite) await knex.raw('PRAGMA foreign_keys = ON');
};

// No se «desnormaliza» de vuelta: al revertir todo (npm run db:reset), la migración inicial borra las tablas.
exports.down = async () => {};
