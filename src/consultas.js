// Consultas compartidas sobre el esquema normalizado
const db = require('./db');
const { totalPedido } = require('./claves');

// Mesas con su ubicación, su estado manual y el estado efectivo:
// «ocupada» se deriva de tener un pedido abierto (no se guarda en la tabla).
async function mesasConEstado(trx = db) {
  const [mesas, abiertos] = await Promise.all([
    trx('mesa as m').leftJoin('ubicacion as u', 'u.id', 'm.ubicacion_id').join('estado_mesa as em', 'em.id', 'm.estado_mesa_id')
      .select('m.id', 'm.numero', 'm.capacidad', 'm.ubicacion_id', 'm.estado_mesa_id', 'u.nombre as ubicacion', 'em.clave as estado_manual', 'em.nombre as estado_manual_nombre')
      .orderBy('m.numero'),
    trx('pedido as p').join('estado_pedido as ep', 'ep.id', 'p.estado_pedido_id').where('ep.clave', 'abierto').whereNotNull('p.mesa_id')
      .select('p.id', 'p.mesa_id', 'p.fecha', totalPedido('p', trx)),
  ]);
  return mesas.map((m) => {
    const p = abiertos.find((x) => x.mesa_id === m.id);
    return { ...m, estado: p && m.estado_manual !== 'fuera_servicio' ? 'ocupada' : m.estado_manual,
      pedido_abierto: p ? { id: p.id, total: Number(p.total), fecha: db.aFecha(p.fecha) } : null };
  });
}

module.exports = { mesasConEstado };
