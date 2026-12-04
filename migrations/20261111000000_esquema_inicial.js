// Esquema de Garage Café en tercera forma normal (3FN), según el Diagrama de BD del plan (tarea 19).
// - Estados, tipos, orígenes y ubicaciones viven en sus propias tablas (sin texto repetido).
// - Los datos del cliente de una reserva viven en `cliente` (sin dependencias transitivas).
// - No se guardan datos derivados: el total del pedido, el subtotal de un renglón y si una
//   mesa está ocupada se calculan al consultar.
const { crearCatalogosSistema } = require('../src/catalogos-sistema');

exports.up = async (knex) => {
  await knex.schema.createTable('tipo_usuario', (t) => {
    t.increments('id').primary();
    t.string('nombre', 50).notNullable().unique();
    t.string('descripcion', 200);
  });

  await knex.schema.createTable('usuario', (t) => {
    t.increments('id').primary();
    t.string('nombre', 100).notNullable();
    t.string('email', 120).notNullable().unique();
    t.string('password_hash', 100).notNullable();
    t.integer('tipo_usuario_id').unsigned().notNullable().references('id').inTable('tipo_usuario');
    t.boolean('activo').notNullable().defaultTo(true);
    t.timestamp('creado_en').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('categoria', (t) => {
    t.increments('id').primary();
    t.string('nombre', 60).notNullable().unique();
    t.string('descripcion', 200);
    t.boolean('activo').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('producto', (t) => {
    t.increments('id').primary();
    t.string('nombre', 100).notNullable();
    t.string('descripcion', 255);
    t.decimal('precio', 10, 2).notNullable();
    t.integer('categoria_id').unsigned().notNullable().references('id').inTable('categoria');
    t.boolean('disponible').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('metodo_pago', (t) => {
    t.increments('id').primary();
    t.string('nombre', 50).notNullable().unique();
    t.boolean('activo').notNullable().defaultTo(true);
  });

  // estado_mesa, estado_reserva, origen_reserva, tipo_pedido, estado_pedido
  await crearCatalogosSistema(knex);

  await knex.schema.createTable('ubicacion', (t) => {
    t.increments('id').primary();
    t.string('nombre', 50).notNullable().unique();
  });

  await knex.schema.createTable('mesa', (t) => {
    t.increments('id').primary();
    t.integer('numero').notNullable().unique();
    t.integer('capacidad').notNullable();
    t.integer('ubicacion_id').unsigned().references('id').inTable('ubicacion');
    // Estado manual (disponible / reservada / fuera de servicio); «ocupada» se deriva de los pedidos abiertos
    t.integer('estado_mesa_id').unsigned().notNullable().defaultTo(1).references('id').inTable('estado_mesa');
  });

  await knex.schema.createTable('cliente', (t) => {
    t.increments('id').primary();
    t.string('nombre', 100).notNullable();
    t.string('telefono', 20);
    t.timestamp('creado_en').defaultTo(knex.fn.now());
    t.index(['telefono']);
  });

  await knex.schema.createTable('reserva', (t) => {
    t.increments('id').primary();
    t.integer('cliente_id').unsigned().notNullable().references('id').inTable('cliente');
    t.integer('mesa_id').unsigned().notNullable().references('id').inTable('mesa');
    t.date('fecha').notNullable();
    t.string('hora', 5).notNullable(); // HH:MM
    t.integer('personas').notNullable();
    t.integer('estado_reserva_id').unsigned().notNullable().defaultTo(1).references('id').inTable('estado_reserva');
    t.integer('origen_reserva_id').unsigned().notNullable().defaultTo(1).references('id').inTable('origen_reserva');
    t.string('notas', 255);
    t.timestamp('creado_en').defaultTo(knex.fn.now());
    t.index(['fecha', 'mesa_id']);
  });

  await knex.schema.createTable('pedido', (t) => {
    t.increments('id').primary();
    t.integer('mesa_id').unsigned().references('id').inTable('mesa');
    t.integer('usuario_id').unsigned().notNullable().references('id').inTable('usuario');
    t.timestamp('fecha').notNullable().defaultTo(knex.fn.now());
    t.integer('tipo_pedido_id').unsigned().notNullable().defaultTo(1).references('id').inTable('tipo_pedido');
    t.integer('estado_pedido_id').unsigned().notNullable().defaultTo(1).references('id').inTable('estado_pedido');
    t.string('notas', 255);
    t.index(['fecha']);
  });

  await knex.schema.createTable('detalle_pedido', (t) => {
    t.increments('id').primary();
    t.integer('pedido_id').unsigned().notNullable().references('id').inTable('pedido').onDelete('CASCADE');
    t.integer('producto_id').unsigned().notNullable().references('id').inTable('producto');
    t.integer('cantidad').notNullable();
    // Precio al momento de la venta (no depende del precio actual del producto)
    t.decimal('precio_unitario', 10, 2).notNullable();
  });

  await knex.schema.createTable('pago', (t) => {
    t.increments('id').primary();
    t.integer('pedido_id').unsigned().notNullable().references('id').inTable('pedido');
    t.integer('metodo_pago_id').unsigned().notNullable().references('id').inTable('metodo_pago');
    t.decimal('monto', 10, 2).notNullable();
    t.decimal('propina', 10, 2).notNullable().defaultTo(0);
    t.string('referencia', 60);
    t.timestamp('fecha').notNullable().defaultTo(knex.fn.now());
  });
};

exports.down = async (knex) => {
  for (const t of ['pago', 'detalle_pedido', 'pedido', 'reserva', 'cliente', 'mesa', 'ubicacion',
    'estado_pedido', 'tipo_pedido', 'origen_reserva', 'estado_reserva', 'estado_mesa',
    'metodo_pago', 'producto', 'categoria', 'usuario', 'tipo_usuario']) {
    await knex.schema.dropTableIfExists(t);
  }
};
