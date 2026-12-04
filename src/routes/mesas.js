// Mapa de mesas: estado efectivo, pedido abierto y próxima reserva del día
const express = require('express');
const db = require('../db');
const { asincrono, ErrorValidacion, diaISO } = require('../util');
const { mesasConEstado } = require('../consultas');

const router = express.Router();

router.get('/estado', asincrono(async (req, res) => {
  const hoy = diaISO(new Date());
  const ahora = new Date().toTimeString().slice(0, 5);
  const [mesas, reservas] = await Promise.all([
    mesasConEstado(),
    db('reserva as r').join('estado_reserva as er', 'er.id', 'r.estado_reserva_id').join('cliente as c', 'c.id', 'r.cliente_id')
      .where('r.fecha', hoy).whereIn('er.clave', ['pendiente', 'confirmada'])
      .select('r.id', 'r.mesa_id', 'r.hora', 'r.personas', 'c.nombre as cliente').orderBy('r.hora'),
  ]);
  res.json(mesas.map((m) => {
    const r = reservas.find((x) => x.mesa_id === m.id && x.hora >= ahora);
    return { ...m, proxima_reserva: r ? { id: r.id, hora: r.hora, cliente: r.cliente, personas: r.personas } : null };
  }));
}));

// Cambia el estado manual (disponible / reservada / fuera de servicio). «Ocupada» no se asigna a mano.
router.patch('/:id/estado', asincrono(async (req, res) => {
  const em = await db('estado_mesa').where('clave', String(req.body.estado || '')).first();
  if (!em) throw new ErrorValidacion('Estado inválido');
  const mesa = (await mesasConEstado()).find((m) => m.id === Number(req.params.id));
  if (!mesa) return res.status(404).json({ error: 'Mesa no encontrada' });
  if (mesa.pedido_abierto && em.clave === 'fuera_servicio') {
    throw new ErrorValidacion(`La mesa tiene el pedido #${mesa.pedido_abierto.id} abierto`, 409);
  }
  await db('mesa').where('id', mesa.id).update({ estado_mesa_id: em.id });
  res.json((await mesasConEstado()).find((m) => m.id === mesa.id));
}));

module.exports = router;
