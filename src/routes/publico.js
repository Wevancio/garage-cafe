// API pública (sin sesión) para el sitio de la cafetería: carta, disponibilidad y reservas en línea
const express = require('express');
const db = require('../db');
const reservas = require('./reservas');
const { asincrono, ErrorValidacion, diaISO } = require('../util');

const router = express.Router();

// Límite sencillo por IP para el formulario público (en memoria)
const intentos = new Map();
function limitar(req, res, next) {
  const ahora = Date.now(); const ip = req.ip;
  const lista = (intentos.get(ip) || []).filter((t) => ahora - t < 60 * 60 * 1000);
  if (lista.length >= 8) return res.status(429).json({ error: 'Demasiadas reservas desde esta conexión. Intenta más tarde o llámanos.' });
  lista.push(ahora); intentos.set(ip, lista);
  next();
}

router.get('/carta', asincrono(async (req, res) => {
  const [categorias, productos] = await Promise.all([
    db('categoria').where('activo', true).orderBy('id').select('id', 'nombre', 'descripcion'),
    db('producto').where('disponible', true).orderBy('id').select('id', 'nombre', 'descripcion', 'precio', 'categoria_id'),
  ]);
  res.json(categorias.map((c) => ({ ...c, productos: productos.filter((p) => p.categoria_id === c.id)
    .map((p) => ({ id: p.id, nombre: p.nombre, descripcion: p.descripcion, precio: Number(p.precio) })) }))
    .filter((c) => c.productos.length));
}));

// Mesas libres ahora (sin pedido abierto ni fuera de servicio), por zona
router.get('/mesas', asincrono(async (req, res) => {
  const [mesas, abiertos] = await Promise.all([
    db('mesa').orderBy('numero'),
    db('pedido').where('estado', 'abierto').whereNotNull('mesa_id').select('mesa_id'),
  ]);
  const ocupadas = new Set(abiertos.map((p) => p.mesa_id));
  res.json(mesas.map((m) => ({ numero: m.numero, capacidad: m.capacidad, ubicacion: m.ubicacion,
    libre: m.estado === 'disponible' && !ocupadas.has(m.id), fuera: m.estado === 'fuera_servicio' })));
}));

async function mesasLibres(fecha, hora, personas) {
  const mesas = await db('mesa').whereNot('estado', 'fuera_servicio').where('capacidad', '>=', personas)
    .orderBy('capacidad').orderBy('numero');
  const tomadas = await db('reserva').where('fecha', fecha).whereIn('estado', reservas.ACTIVAS);
  return mesas.filter((m) => !tomadas.some((r) => r.mesa_id === m.id && Math.abs(reservas.aMin(r.hora) - reservas.aMin(hora)) < reservas.DURACION_MIN));
}

router.get('/disponibilidad', asincrono(async (req, res) => {
  const { fecha, hora } = req.query; const personas = Number(req.query.personas || 2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || '') || !/^\d{2}:\d{2}$/.test(hora || '')) throw new ErrorValidacion('Indica fecha y hora');
  const libres = await mesasLibres(fecha, hora, personas);
  res.json({ disponibles: libres.length, zonas: [...new Set(libres.map((m) => m.ubicacion).filter(Boolean))] });
}));

router.post('/reservas', limitar, asincrono(async (req, res) => {
  const b = req.body || {};
  const personas = Number(b.personas);
  if (!Number.isInteger(personas) || personas < 1 || personas > 12) throw new ErrorValidacion('Indica cuántas personas vienen (1 a 12)');
  const telefono = String(b.cliente_telefono || '').replace(/[^\d+ ]/g, '').trim();
  if (telefono.replace(/\D/g, '').length < 8) throw new ErrorValidacion('Escribe un teléfono para confirmarte la reserva');
  const fecha = String(b.fecha || '');
  const max = new Date(); max.setDate(max.getDate() + 60);
  if (fecha > diaISO(max)) throw new ErrorValidacion('Aceptamos reservas con hasta 60 días de anticipación');
  if (fecha === diaISO(new Date()) && String(b.hora || '') <= new Date().toTimeString().slice(0, 5)) {
    throw new ErrorValidacion('Esa hora ya pasó; elige una más tarde');
  }
  const libres = await mesasLibres(fecha, String(b.hora || '00:00'), personas);
  if (!libres.length) throw new ErrorValidacion('No hay mesa para ese horario. Prueba media hora antes o después.', 409);
  // Prefiere la zona pedida, si la hay
  const mesa = libres.find((m) => b.zona && m.ubicacion === b.zona) || libres[0];
  const r = await reservas.validar({
    mesa_id: mesa.id, cliente_nombre: b.cliente_nombre, cliente_telefono: telefono, fecha, hora: b.hora,
    personas, estado: 'pendiente', notas: b.notas,
  });
  const [x] = await db('reserva').insert({ ...r, origen: 'web' }, ['id']);
  const id = typeof x === 'object' ? x.id : x;
  res.status(201).json({ folio: id, fecha: r.fecha, hora: r.hora, personas: r.personas, mesa: mesa.numero, zona: mesa.ubicacion, nombre: r.cliente_nombre });
}));

module.exports = router;
