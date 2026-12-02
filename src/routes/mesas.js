// Mapa de mesas: estado actual, pedido abierto y próxima reserva del día
const express = require('express');
const db = require('../db');
const { asincrono, ErrorValidacion, diaISO } = require('../util');

const router = express.Router();

router.get('/estado', asincrono(async (req, res) => {
  const hoy = diaISO(new Date());
  const ahora = new Date().toTimeString().slice(0, 5);
  const [mesas, abiertos, reservas] = await Promise.all([
    db('mesa').orderBy('numero'),
    db('pedido').where('estado', 'abierto').whereNotNull('mesa_id').select('id', 'mesa_id', 'total', 'fecha'),
    db('reserva').where('fecha', hoy).whereIn('estado', ['pendiente', 'confirmada']).orderBy('hora'),
  ]);
  res.json(mesas.map((m) => {
    const p = abiertos.find((x) => x.mesa_id === m.id);
    const proximas = reservas.filter((r) => r.mesa_id === m.id && r.hora >= ahora);
    return { ...m, pedido_abierto: p ? { id: p.id, total: Number(p.total), fecha: db.aFecha(p.fecha) } : null,
      proxima_reserva: proximas[0] ? { id: proximas[0].id, hora: proximas[0].hora, cliente: proximas[0].cliente_nombre, personas: proximas[0].personas } : null };
  }));
}));

router.patch('/:id/estado', asincrono(async (req, res) => {
  const { estado } = req.body;
  if (!['disponible', 'ocupada', 'reservada', 'fuera_servicio'].includes(estado)) throw new ErrorValidacion('Estado inválido');
  const abierto = await db('pedido').where({ mesa_id: req.params.id, estado: 'abierto' }).first();
  if (abierto && estado !== 'ocupada') throw new ErrorValidacion(`La mesa tiene el pedido #${abierto.id} abierto`, 409);
  const n = await db('mesa').where('id', req.params.id).update({ estado });
  if (!n) return res.status(404).json({ error: 'Mesa no encontrada' });
  res.json(await db('mesa').where('id', req.params.id).first());
}));

module.exports = router;
