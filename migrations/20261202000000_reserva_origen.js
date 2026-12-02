// Distingue las reservas hechas por el personal de las que llegan del sitio público
exports.up = (knex) => knex.schema.alterTable('reserva', (t) => {
  t.string('origen', 10).notNullable().defaultTo('personal'); // personal | web
});
exports.down = (knex) => knex.schema.alterTable('reserva', (t) => t.dropColumn('origen'));
