// Gestión de Pedidos y Pagos (Punto de venta)
const express = require('express');
const db = require('../db');
const { requiereRol, ROLES } = require('../auth');
const { asincrono, ErrorValidacion, rango, dinero } = require('../util');

const router = express.Router();

async function obtenerPedido(id, trx = db) {
  const p = await trx('pedido as p')
    .leftJoin('mesa as m', 'm.id', 'p.mesa_id')
    .join('usuario as u', 'u.id', 'p.usuario_id')
    .select('p.*', 'm.numero as mesa_numero', 'u.nombre as usuario_nombre')
    .where('p.id', id).first();
  if (!p) return null;
  p.fecha = db.aFecha(p.fecha);
  p.total = Number(p.total);
  p.detalles = (await trx('detalle_pedido as d').join('producto as pr', 'pr.id', 'd.producto_id')
    .select('d.*', 'pr.nombre as producto_nombre').where('d.pedido_id', id).orderBy('d.id'))
    .map((d) => ({ ...d, precio_unitario: Number(d.precio_unitario), subtotal: Number(d.subtotal) }));
  p.pagos = (await trx('pago as pg').join('metodo_pago as mp', 'mp.id', 'pg.metodo_pago_id')
    .select('pg.*', 'mp.nombre as metodo_nombre').where('pg.pedido_id', id))
    .map((x) => ({ ...x, fecha: db.aFecha(x.fecha), monto: Number(x.monto), propina: Number(x.propina) }));
  return p;
}

// Valida items y calcula renglones con el precio vigente del producto
async function prepararItems(items, trx) {
  if (!Array.isArray(items) || items.length === 0) throw new ErrorValidacion('Agrega al menos un producto');
  const agrupados = new Map();
  for (const it of items) {
    const pid = Number(it.producto_id); const cant = Number(it.cantidad);
    if (!Number.isInteger(pid) || !Number.isInteger(cant) || cant < 1 || cant > 99) throw new ErrorValidacion('Cantidad inválida');
    agrupados.set(pid, (agrupados.get(pid) || 0) + cant);
  }
  const productos = await trx('producto').whereIn('id', [...agrupados.keys()]);
  const renglones = [];
  for (const [pid, cantidad] of agrupados) {
    const pr = productos.find((x) => x.id === pid);
    if (!pr) throw new ErrorValidacion(`El producto ${pid} no existe`);
    if (!pr.disponible) throw new ErrorValidacion(`"${pr.nombre}" no está disponible`);
    const precio = Number(pr.precio);
    renglones.push({ producto_id: pid, cantidad, precio_unitario: precio, subtotal: dinero(precio * cantidad) });
  }
  return { renglones, total: dinero(renglones.reduce((s, r) => s + r.subtotal, 0)) };
}

router.get('/', asincrono(async (req, res) => {
  const q = db('pedido as p').leftJoin('mesa as m', 'm.id', 'p.mesa_id').join('usuario as u', 'u.id', 'p.usuario_id')
    .select('p.id', 'p.fecha', 'p.tipo', 'p.estado', 'p.total', 'p.mesa_id', 'm.numero as mesa_numero', 'u.nombre as usuario_nombre')
    .orderBy('p.id', 'desc');
  if (req.query.estado) q.where('p.estado', req.query.estado);
  if (req.query.estado !== 'abierto') {
    const { desde, hasta } = rango(req.query, 7);
    q.whereBetween('p.fecha', [desde, hasta]);
  }
  const filas = await q.limit(500);
  res.json(filas.map((f) => ({ ...f, fecha: db.aFecha(f.fecha), total: Number(f.total) })));
}));

router.get('/:id', asincrono(async (req, res) => {
  const p = await obtenerPedido(req.params.id);
  if (!p) return res.status(404).json({ error: 'Pedido no encontrado' });
  res.json(p);
}));

router.post('/', asincrono(async (req, res) => {
  const { tipo = 'mesa', notas } = req.body;
  const mesaId = tipo === 'mesa' ? Number(req.body.mesa_id) : null;
  if (!['mesa', 'llevar'].includes(tipo)) throw new ErrorValidacion('Tipo de pedido inválido');
  const id = await db.transaction(async (trx) => {
    if (tipo === 'mesa') {
      const mesa = await trx('mesa').where('id', mesaId).first();
      if (!mesa) throw new ErrorValidacion('Selecciona una mesa válida');
      if (mesa.estado === 'fuera_servicio') throw new ErrorValidacion('La mesa está fuera de servicio');
      const abierto = await trx('pedido').where({ mesa_id: mesaId, estado: 'abierto' }).first();
      if (abierto) throw new ErrorValidacion(`La mesa ${mesa.numero} ya tiene el pedido #${abierto.id} abierto`, 409);
    }
    const { renglones, total } = await prepararItems(req.body.items, trx);
    const [r] = await trx('pedido').insert({ mesa_id: mesaId, usuario_id: req.session.usuario.id, fecha: new Date(),
      tipo, estado: 'abierto', total, notas: notas ? String(notas).slice(0, 255) : null }, ['id']);
    const pedidoId = typeof r === 'object' ? r.id : r;
    await trx('detalle_pedido').insert(renglones.map((x) => ({ ...x, pedido_id: pedidoId })));
    if (mesaId) await trx('mesa').where('id', mesaId).update({ estado: 'ocupada' });
    return pedidoId;
  });
  res.status(201).json(await obtenerPedido(id));
}));

// Reemplaza los productos de un pedido abierto
router.put('/:id/items', asincrono(async (req, res) => {
  await db.transaction(async (trx) => {
    const p = await trx('pedido').where('id', req.params.id).first();
    if (!p) throw new ErrorValidacion('Pedido no encontrado', 404);
    if (p.estado !== 'abierto') throw new ErrorValidacion('Solo se pueden modificar pedidos abiertos', 409);
    const { renglones, total } = await prepararItems(req.body.items, trx);
    await trx('detalle_pedido').where('pedido_id', p.id).del();
    await trx('detalle_pedido').insert(renglones.map((x) => ({ ...x, pedido_id: p.id })));
    await trx('pedido').where('id', p.id).update({ total });
  });
  res.json(await obtenerPedido(req.params.id));
}));

router.post('/:id/pagar', requiereRol(ROLES.CAJERO), asincrono(async (req, res) => {
  const metodo = Number(req.body.metodo_pago_id);
  const propina = dinero(req.body.propina || 0);
  if (propina < 0) throw new ErrorValidacion('La propina no puede ser negativa');
  await db.transaction(async (trx) => {
    const p = await trx('pedido').where('id', req.params.id).first();
    if (!p) throw new ErrorValidacion('Pedido no encontrado', 404);
    if (p.estado !== 'abierto') throw new ErrorValidacion(`El pedido ya está ${p.estado}`, 409);
    const mp = await trx('metodo_pago').where('id', metodo).first();
    if (!mp || !mp.activo) throw new ErrorValidacion('Selecciona un método de pago válido');
    const total = Number(p.total);
    if (mp.nombre.toLowerCase() === 'efectivo' && req.body.recibido != null && Number(req.body.recibido) < total + propina) {
      throw new ErrorValidacion('El efectivo recibido no cubre el total');
    }
    await trx('pago').insert({ pedido_id: p.id, metodo_pago_id: metodo, monto: total, propina,
      referencia: req.body.referencia ? String(req.body.referencia).slice(0, 60) : null, fecha: new Date() });
    await trx('pedido').where('id', p.id).update({ estado: 'pagado' });
    if (p.mesa_id) await trx('mesa').where('id', p.mesa_id).update({ estado: 'disponible' });
  });
  res.json(await obtenerPedido(req.params.id));
}));

router.post('/:id/cancelar', asincrono(async (req, res) => {
  await db.transaction(async (trx) => {
    const p = await trx('pedido').where('id', req.params.id).first();
    if (!p) throw new ErrorValidacion('Pedido no encontrado', 404);
    if (p.estado !== 'abierto') throw new ErrorValidacion(`El pedido ya está ${p.estado}`, 409);
    await trx('pedido').where('id', p.id).update({ estado: 'cancelado' });
    if (p.mesa_id) await trx('mesa').where('id', p.mesa_id).update({ estado: 'disponible' });
  });
  res.json(await obtenerPedido(req.params.id));
}));

module.exports = router;
