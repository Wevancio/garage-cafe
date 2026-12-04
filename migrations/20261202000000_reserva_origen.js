// Bases creadas antes de la normalización: agrega reserva.origen (texto).
// En el esquema normalizado no aplica (el origen vive en origen_reserva).
exports.up = async (knex) => {
  if (await knex.schema.hasColumn('reserva', 'origen_reserva_id')) return;
  if (await knex.schema.hasColumn('reserva', 'origen')) return;
  await knex.schema.alterTable('reserva', (t) => { t.string('origen', 10).notNullable().defaultTo('personal'); });
};
exports.down = async () => {};
