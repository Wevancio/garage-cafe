// Traduce las claves fijas de los catálogos del sistema (p. ej. estado_pedido 'pagado') a sus ids,
// y expresiones SQL para los datos derivados que ya no se guardan (3FN).
const db = require('./db');

const cache = {};
async function mapa(tabla, trx = db) {
  if (!cache[tabla]) cache[tabla] = Object.fromEntries((await trx(tabla).select('id', 'clave')).map((r) => [r.clave, r.id]));
  return cache[tabla];
}
async function idDe(tabla, clave, trx = db) {
  let m = await mapa(tabla, trx);
  if (m[clave] == null) { delete cache[tabla]; m = await mapa(tabla, trx); }
  if (m[clave] == null) throw new Error(`No existe «${clave}» en ${tabla}`);
  return m[clave];
}
const olvidar = (tabla) => { delete cache[tabla]; };

// total del pedido = suma de sus renglones (alias del pedido: p)
const totalPedido = (alias = 'p', k = db) => k.raw(`(SELECT COALESCE(SUM(dt.cantidad * dt.precio_unitario), 0) FROM detalle_pedido dt WHERE dt.pedido_id = ${alias}.id) as total`);
// expresión del total para usar en WHERE/ORDER (sin alias)
const totalPedidoExpr = (alias = 'p') => `(SELECT COALESCE(SUM(dt.cantidad * dt.precio_unitario), 0) FROM detalle_pedido dt WHERE dt.pedido_id = ${alias}.id)`;

module.exports = { idDe, olvidar, totalPedido, totalPedidoExpr };
