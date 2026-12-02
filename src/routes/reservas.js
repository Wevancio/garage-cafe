// Gestión de Reservas y Mesas
const express = require('express');
const db = require('../db');
const { asincrono, ErrorValidacion, diaISO } = require('../util');

const router = express.Router();
const ACTIVAS = ['pendiente', 'confirmada'];
const ESTADOS = ['pendiente', 'confirmada', 'cancelada', 'completada'];
const DURACION_MIN = 90; // minutos que se considera ocupada una mesa por reserva
const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const normFecha = (v) => (v instanceof Date ? diaISO(v) : String(v).slice(0, 10));

function normalizar(r) { return { ...r, fecha: normFecha(r.fecha) }; }

async function validar(body, id) {
  const r = {
    mesa_id: Number(body.mesa_id),
    cliente_nombre: String(body.cliente_nombre || '').trim(),
    cliente_telefono: body.cliente_telefono ? String(body.cliente_telefono).trim().slice(0, 20) : null,
    fecha: String(body.fecha || ''),
    hora: String(body.hora || ''),
    personas: Number(body.personas),
    estado: body.estado || 'pendiente',
    notas: body.notas ? String(body.notas).slice(0, 255) : null,
  };
  if (!r.cliente_nombre) throw new ErrorValidacion('El nombre del cliente es obligatorio');
  if (r.cliente_nombre.length > 100) throw new ErrorValidacion('Nombre demasiado largo');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.fecha)) throw new ErrorValidacion('Fecha inválida');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.hora)) throw new ErrorValidacion('Hora inválida (HH:MM)');
  if (aMin(r.hora) < aMin('07:00') || aMin(r.hora) > aMin('21:00')) throw new ErrorValidacion('El horario de reservas es de 07:00 a 21:00');
  if (!Number.isInteger(r.personas) || r.personas < 1) throw new ErrorValidacion('Número de personas inválido');
  if (!ESTADOS.includes(r.estado)) throw new ErrorValidacion('Estado inválido');
  if (!id && r.fecha < diaISO(new Date())) throw new ErrorValidacion('No se pueden crear reservas en fechas pasadas');
  const mesa = await db('mesa').where('id', r.mesa_id).first();
  if (!mesa) throw new ErrorValidacion('Selecciona una mesa válida');
  if (mesa.estado === 'fuera_servicio') throw new ErrorValidacion('La mesa está fuera de servicio');
  if (r.personas > mesa.capacidad) throw new ErrorValidacion(`La mesa ${mesa.numero} es para máximo ${mesa.capacidad} personas`);
  if (ACTIVAS.includes(r.estado)) {
    const q = db('reserva').where({ mesa_id: r.mesa_id, fecha: r.fecha }).whereIn('estado', ACTIVAS);
    if (id) q.whereNot('id', id);
    const choque = (await q).find((x) => Math.abs(aMin(x.hora) - aMin(r.hora)) < DURACION_MIN);
    if (choque) throw new ErrorValidacion(`La mesa ${mesa.numero} ya está reservada a las ${choque.hora} por ${choque.cliente_nombre}`, 409);
  }
  return r;
}

const consulta = () => db('reserva as r').join('mesa as m', 'm.id', 'r.mesa_id')
  .select('r.*', 'm.numero as mesa_numero', 'm.capacidad as mesa_capacidad', 'm.ubicacion as mesa_ubicacion');

router.get('/', asincrono(async (req, res) => {
  const q = consulta().orderBy([{ column: 'r.fecha' }, { column: 'r.hora' }]);
  if (req.query.fecha) q.where('r.fecha', req.query.fecha);
  else {
    const desde = req.query.desde || diaISO(new Date());
    const hasta = req.query.hasta || (() => { const d = new Date(); d.setDate(d.getDate() + 30); return diaISO(d); })();
    q.whereBetween('r.fecha', [desde, hasta]);
  }
  if (req.query.estado) q.where('r.estado', req.query.estado);
  res.json((await q).map(normalizar));
}));

// Mesas libres para una fecha/hora/personas
router.get('/disponibilidad', asincrono(async (req, res) => {
  const { fecha, hora } = req.query; const personas = Number(req.query.personas || 1);
  if (!fecha || !hora) throw new ErrorValidacion('Indica fecha y hora');
  const mesas = await db('mesa').whereNot('estado', 'fuera_servicio').where('capacidad', '>=', personas).orderBy('capacidad').orderBy('numero');
  const reservas = await db('reserva').where('fecha', fecha).whereIn('estado', ACTIVAS);
  res.json(mesas.filter((m) => !reservas.some((r) => r.mesa_id === m.id && Math.abs(aMin(r.hora) - aMin(hora)) < DURACION_MIN)));
}));

router.post('/', asincrono(async (req, res) => {
  const r = await validar(req.body);
  const [x] = await db('reserva').insert(r, ['id']);
  const id = typeof x === 'object' ? x.id : x;
  res.status(201).json(normalizar(await consulta().where('r.id', id).first()));
}));

router.put('/:id', asincrono(async (req, res) => {
  const actual = await db('reserva').where('id', req.params.id).first();
  if (!actual) return res.status(404).json({ error: 'Reserva no encontrada' });
  const r = await validar({ ...actual, fecha: normFecha(actual.fecha), ...req.body }, req.params.id);
  delete r.origen;
  await db('reserva').where('id', req.params.id).update(r);
  res.json(normalizar(await consulta().where('r.id', req.params.id).first()));
}));

router.delete('/:id', asincrono(async (req, res) => {
  const n = await db('reserva').where('id', req.params.id).del();
  if (!n) return res.status(404).json({ error: 'Reserva no encontrada' });
  res.status(204).end();
}));

router.validar = validar;
router.ACTIVAS = ACTIVAS;
router.aMin = aMin;
router.DURACION_MIN = DURACION_MIN;
module.exports = router;
