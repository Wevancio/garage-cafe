// Esquema inicial de Garage Café (según el Diagrama de BD del plan, tarea 19)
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
    t.integer('tipo_usuario_id').unsigned().notNullable()
      .references('id').inTable('tipo_usuario');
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
    t.integer('categoria_id').unsigned().notNullable()
      .references('id').inTable('categoria');
    t.boolean('disponible').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('metodo_pago', (t) => {
    t.increments('id').primary();
    t.string('nombre', 50).notNullable().unique();
    t.boolean('activo').notNullable().defaultTo(true);
  });

  await knex.schema.createTable('mesa', (t) => {
    t.increments('id').primary();
    t.integer('numero').notNullable().unique();
    t.integer('capacidad').notNullable();
    t.string('ubicacion', 50);
    // disponible | ocupada | reservada | fuera_servicio
    t.string('estado', 20).notNullable().defaultTo('disponible');
  });

  await knex.schema.createTable('reserva', (t) => {
    t.increments('id').primary();
    t.integer('mesa_id').unsigned().notNullable().references('id').inTable('mesa');
    t.string('cliente_nombre', 100).notNullable();
    t.string('cliente_telefono', 20);
    t.date('fecha').notNullable();
    t.string('hora', 5).notNullable(); // HH:MM
    t.integer('personas').notNullable();
    // pendiente | confirmada | cancelada | completada
    t.string('estado', 20).notNullable().defaultTo('pendiente');
    t.string('notas', 255);
    t.timestamp('creado_en').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('pedido', (t) => {
    t.increments('id').primary();
    t.integer('mesa_id').unsigned().references('id').inTable('mesa');
    t.integer('usuario_id').unsigned().notNullable().references('id').inTable('usuario');
    t.timestamp('fecha').notNullable().defaultTo(knex.fn.now());
    // mesa | llevar
    t.string('tipo', 10).notNullable().defaultTo('mesa');
    // abierto | pagado | cancelado
    t.string('estado', 15).notNullable().defaultTo('abierto');
    t.decimal('total', 10, 2).notNullable().defaultTo(0);
    t.string('notas', 255);
  });

  await knex.schema.createTable('detalle_pedido', (t) => {
    t.increments('id').primary();
    t.integer('pedido_id').unsigned().notNullable()
      .references('id').inTable('pedido').onDelete('CASCADE');
    t.integer('producto_id').unsigned().notNullable().references('id').inTable('producto');
    t.integer('cantidad').notNullable();
    t.decimal('precio_unitario', 10, 2).notNullable();
    t.decimal('subtotal', 10, 2).notNullable();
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

  await knex.schema.alterTable('pedido', (t) => t.index(['fecha']));
  await knex.schema.alterTable('reserva', (t) => t.index(['fecha', 'mesa_id']));
};

exports.down = async (knex) => {
  for (const t of ['pago', 'detalle_pedido', 'pedido', 'reserva', 'mesa', 'metodo_pago',
    'producto', 'categoria', 'usuario', 'tipo_usuario']) {
    await knex.schema.dropTableIfExists(t);
  }
};
