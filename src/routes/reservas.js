// Gestión de Reservas (esquema 3FN: cliente, estado_reserva y origen_reserva son tablas propias)
const express = require('express');
const db = require('../db');
const { asincrono, ErrorValidacion, diaISO } = require('../util');

const router = express.Router();
const ACTIVAS = ['pendiente', 'confirmada'];
const DURACION_MIN = 90; // minutos que se considera ocupada una mesa por reserva
const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const normFecha = (v) => (v instanceof Date ? diaISO(v) : String(v).slice(0, 10));

// Busca al cliente por teléfono (o por nombre si no hay teléfono) y lo crea si no existe.
// Si el teléfono ya está registrado con otro nombre, se actualiza el nombre de ese cliente.
async function resolverCliente(trx, { cliente_id: id, cliente_nombre: nombre, cliente_telefono: telefono }) {
  if (id && !nombre) {
    if (!(await trx('cliente').where('id', id).first())) throw new ErrorValidacion('El cliente no existe');
    return Number(id);
  }
  const existente = telefono
    ? await trx('cliente').where('telefono', telefono).orderBy('id').first()
    : await trx('cliente').where('nombre', nombre).whereNull('telefono').orderBy('id').first();
  if (existente) {
    if (existente.nombre !== nombre) await trx('cliente').where('id', existente.id).update({ nombre });
    return existente.id;
  }
  const [x] = await trx('cliente').insert({ nombre, telefono: telefono || null }, ['id']);
  return typeof x === 'object' ? x.id : x;
}

// Valida y devuelve la fila lista para guardar. Acepta claves (estado: 'pendiente') o ids (estado_reserva_id).
// Crea/actualiza al cliente solo después de pasar todas las validaciones.
async function validar(body, id, trx = db) {
  const nombre = body.cliente_nombre != null ? String(body.cliente_nombre).trim() : '';
  const telefono = body.cliente_telefono ? String(body.cliente_telefono).trim().slice(0, 20) : null;
  if (!nombre && !body.cliente_id) throw new ErrorValidacion('El nombre del cliente es obligatorio');
  if (nombre.length > 100) throw new ErrorValidacion('Nombre demasiado largo');
  const er = body.estado_reserva_id
    ? await trx('estado_reserva').where('id', body.estado_reserva_id).first()
    : await trx('estado_reserva').where('clave', body.estado || 'pendiente').first();
  if (!er) throw new ErrorValidacion('Estado inválido');
  const orr = body.origen_reserva_id
    ? await trx('origen_reserva').where('id', body.origen_reserva_id).first()
    : await trx('origen_reserva').where('clave', body.origen || 'personal').first();
  if (!orr) throw new ErrorValidacion('Origen inválido');
  const r = {
    mesa_id: Number(body.mesa_id), fecha: normFecha(body.fecha || ''), hora: String(body.hora || ''),
    personas: Number(body.personas), estado_reserva_id: er.id, origen_reserva_id: orr.id,
    notas: body.notas ? String(body.notas).slice(0, 255) : null,
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.fecha)) throw new ErrorValidacion('Fecha inválida');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.hora)) throw new ErrorValidacion('Hora inválida (HH:MM)');
  if (aMin(r.hora) < aMin('07:00') || aMin(r.hora) > aMin('21:00')) throw new ErrorValidacion('El horario de reservas es de 07:00 a 21:00');
  if (!Number.isInteger(r.personas) || r.personas < 1) throw new ErrorValidacion('Número de personas inválido');
  if (!id && r.fecha < diaISO(new Date())) throw new ErrorValidacion('No se pueden crear reservas en fechas pasadas');
  const mesa = await trx('mesa as m').join('estado_mesa as em', 'em.id', 'm.estado_mesa_id').select('m.*', 'em.clave as estado').where('m.id', r.mesa_id).first();
  if (!mesa) throw new ErrorValidacion('Selecciona una mesa válida');
  if (mesa.estado === 'fuera_servicio') throw new ErrorValidacion('La mesa está fuera de servicio');
  if (r.personas > mesa.capacidad) throw new ErrorValidacion(`La mesa ${mesa.numero} es para máximo ${mesa.capacidad} personas`);
  if (ACTIVAS.includes(er.clave)) {
    const q = trx('reserva as r').join('estado_reserva as e', 'e.id', 'r.estado_reserva_id').join('cliente as c', 'c.id', 'r.cliente_id')
      .where({ 'r.mesa_id': r.mesa_id, 'r.fecha': r.fecha }).whereIn('e.clave', ACTIVAS).select('r.hora', 'c.nombre');
    if (id) q.whereNot('r.id', id);
    const choque = (await q).find((x) => Math.abs(aMin(x.hora) - aMin(r.hora)) < DURACION_MIN);
    if (choque) throw new ErrorValidacion(`La mesa ${mesa.numero} ya está reservada a las ${choque.hora} por ${choque.nombre}`, 409);
  }
  r.cliente_id = await resolverCliente(trx, { cliente_id: body.cliente_id, cliente_nombre: nombre, cliente_telefono: telefono });
  return r;
}

// Reserva con los datos de su cliente, mesa, estado y origen (mismas columnas que antes para la interfaz)
const consulta = (trx = db) => trx('reserva as r')
  .join('cliente as c', 'c.id', 'r.cliente_id')
  .join('mesa as m', 'm.id', 'r.mesa_id')
  .leftJoin('ubicacion as u', 'u.id', 'm.ubicacion_id')
  .join('estado_reserva as er', 'er.id', 'r.estado_reserva_id')
  .join('origen_reserva as o', 'o.id', 'r.origen_reserva_id')
  .select('r.id', 'r.cliente_id', 'r.mesa_id', 'r.fecha', 'r.hora', 'r.personas', 'r.notas', 'r.creado_en',
    'r.estado_reserva_id', 'r.origen_reserva_id', 'c.nombre as cliente_nombre', 'c.telefono as cliente_telefono',
    'er.clave as estado', 'er.nombre as estado_nombre', 'o.clave as origen', 'o.nombre as origen_nombre',
    'm.numero as mesa_numero', 'm.capacidad as mesa_capacidad', 'u.nombre as mesa_ubicacion');
const normalizar = (r) => ({ ...r, fecha: normFecha(r.fecha) });

router.get('/', asincrono(async (req, res) => {
  const q = consulta().orderBy([{ column: 'r.fecha' }, { column: 'r.hora' }]);
  if (req.query.fecha) q.where('r.fecha', req.query.fecha);
  else {
    const desde = req.query.desde || diaISO(new Date());
    const hasta = req.query.hasta || (() => { const d = new Date(); d.setDate(d.getDate() + 30); return diaISO(d); })();
    q.whereBetween('r.fecha', [desde, hasta]);
  }
  if (req.query.estado) q.where('er.clave', req.query.estado);
  res.json((await q).map(normalizar));
}));

// Mesas libres para una fecha/hora/personas
async function mesasLibres(fecha, hora, personas, trx = db) {
  const mesas = await trx('mesa as m').join('estado_mesa as em', 'em.id', 'm.estado_mesa_id').leftJoin('ubicacion as u', 'u.id', 'm.ubicacion_id')
    .whereNot('em.clave', 'fuera_servicio').where('m.capacidad', '>=', personas)
    .select('m.id', 'm.numero', 'm.capacidad', 'm.ubicacion_id', 'u.nombre as ubicacion').orderBy('m.capacidad').orderBy('m.numero');
  const tomadas = await trx('reserva as r').join('estado_reserva as e', 'e.id', 'r.estado_reserva_id')
    .where('r.fecha', fecha).whereIn('e.clave', ACTIVAS).select('r.mesa_id', 'r.hora');
  return mesas.filter((m) => !tomadas.some((r) => r.mesa_id === m.id && Math.abs(aMin(r.hora) - aMin(hora)) < DURACION_MIN));
}

router.get('/disponibilidad', asincrono(async (req, res) => {
  const { fecha, hora } = req.query;
  if (!fecha || !hora) throw new ErrorValidacion('Indica fecha y hora');
  res.json(await mesasLibres(fecha, hora, Number(req.query.personas || 1)));
}));

router.post('/', asincrono(async (req, res) => {
  const id = await db.transaction(async (trx) => {
    const r = await validar({ ...req.body, origen: 'personal' }, null, trx);
    const [x] = await trx('reserva').insert(r, ['id']);
    return typeof x === 'object' ? x.id : x;
  });
  res.status(201).json(normalizar(await consulta().where('r.id', id).first()));
}));

router.put('/:id', asincrono(async (req, res) => {
  const actual = await consulta().where('r.id', req.params.id).first();
  if (!actual) return res.status(404).json({ error: 'Reserva no encontrada' });
  await db.transaction(async (trx) => {
    // Si solo cambia el estado, se conserva el cliente tal cual
    const base = { ...normalizar(actual), estado_reserva_id: undefined, origen_reserva_id: actual.origen_reserva_id };
    const cuerpo = { ...base, ...req.body };
    if (req.body.cliente_nombre === undefined && req.body.cliente_telefono === undefined) { cuerpo.cliente_nombre = undefined; }
    const r = await validar(cuerpo, req.params.id, trx);
    await trx('reserva').where('id', req.params.id).update(r);
  });
  res.json(normalizar(await consulta().where('r.id', req.params.id).first()));
}));

router.delete('/:id', asincrono(async (req, res) => {
  const n = await db('reserva').where('id', req.params.id).del();
  if (!n) return res.status(404).json({ error: 'Reserva no encontrada' });
  res.status(204).end();
}));

Object.assign(router, { validar, consulta, mesasLibres, resolverCliente, ACTIVAS, aMin, DURACION_MIN });
module.exports = router;
