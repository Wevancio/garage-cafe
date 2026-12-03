// Tablas administrables: definición compartida + reglas de negocio del servidor.
const db = require('./db');
const { CATALOGOS, UNICOS } = require('../public/js/catalogos-def');
const { ErrorValidacion, dinero } = require('./util');

// Recalcula pedido.total a partir de sus renglones
async function recalcularTotal(trx, pedidoId) {
  if (!pedidoId) return;
  const r = await trx('detalle_pedido').where('pedido_id', pedidoId).sum({ s: 'subtotal' }).first();
  await trx('pedido').where('id', pedidoId).update({ total: dinero(r?.s || 0) });
}

// Mesa ocupada ⇔ tiene un pedido abierto (respeta «reservada» y «fuera de servicio»)
async function sincronizarMesas(trx) {
  const abiertas = (await trx('pedido').where('estado', 'abierto').whereNotNull('mesa_id').select('mesa_id')).map((p) => p.mesa_id);
  if (abiertas.length) await trx('mesa').whereIn('id', abiertas).whereNot('estado', 'fuera_servicio').update({ estado: 'ocupada' });
  const q = trx('mesa').where('estado', 'ocupada');
  if (abiertas.length) q.whereNotIn('id', abiertas);
  await q.update({ estado: 'disponible' });
}

const REGLAS = {
  reservas: {
    // Mismas reglas que la agenda: capacidad, horario y choques de 90 min
    async validar(fila, { id }) {
      const reservas = require('./routes/reservas');
      const r = await reservas.validar(fila, id);
      return { ...r, origen: fila.origen || 'personal' };
    },
  },
  pedidos: {
    async validar(fila, { creando }) {
      if (fila.tipo === 'llevar') fila.mesa_id = null;
      else if (!fila.mesa_id) throw new ErrorValidacion('Un pedido en mesa necesita mesa');
      if (!fila.fecha) { if (creando) fila.fecha = new Date(); else delete fila.fecha; }
      if (creando) fila.total = 0;
      return fila;
    },
    async despues(trx) { await sincronizarMesas(trx); },
    // Borra en cascada sus renglones y pagos
    async eliminar(trx, id) {
      await trx('pago').where('pedido_id', id).del();
      await trx('detalle_pedido').where('pedido_id', id).del();
      const n = await trx('pedido').where('id', id).del();
      await sincronizarMesas(trx);
      return n;
    },
    avisoEliminar: 'Se eliminarán también sus productos y pagos.',
  },
  'detalle-pedido': {
    async validar(fila) {
      const pr = await db('producto').where('id', fila.producto_id).first();
      if (fila.precio_unitario == null) fila.precio_unitario = Number(pr.precio);
      fila.subtotal = dinero(fila.precio_unitario * fila.cantidad);
      return fila;
    },
    async despues(trx, { antes, despues }) {
      await recalcularTotal(trx, antes?.pedido_id);
      if (despues?.pedido_id !== antes?.pedido_id) await recalcularTotal(trx, despues?.pedido_id);
    },
    avisoEliminar: 'El total del pedido se recalculará.',
  },
  pagos: {
    async validar(fila, { creando }) {
      if (!fila.fecha) { if (creando) fila.fecha = new Date(); else delete fila.fecha; }
      return fila;
    },
  },
};

for (const [clave, reglas] of Object.entries(REGLAS)) Object.assign(CATALOGOS[clave], reglas);

module.exports = { CATALOGOS, UNICOS, recalcularTotal, sincronizarMesas };
