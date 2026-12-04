// Reportes y gráficos (tareas 30–42 del plan)
const express = require('express');
const db = require('../db');
const { requiereRol, ROLES } = require('../auth');
const { asincrono, ErrorValidacion, rango, dinero, diaISO, aCSV } = require('../util');

const { mesasConEstado } = require('../consultas');
const { totalPedido } = require('../claves');

const router = express.Router();

function dias(desde, hasta) {
  const out = []; const d = new Date(desde);
  while (d <= hasta) { out.push(diaISO(d)); d.setDate(d.getDate() + 1); }
  return out;
}

// Resumen para el tablero (visible para todos los roles)
router.get('/resumen', asincrono(async (req, res) => {
  const ini = new Date(); ini.setHours(0, 0, 0, 0);
  const [pagosHoy, abiertos, reservasHoy, mesas] = await Promise.all([
    db('pago').where('fecha', '>=', ini).select('monto', 'propina'),
    db('pedido as p').join('estado_pedido as ep', 'ep.id', 'p.estado_pedido_id').where('ep.clave', 'abierto').count({ n: '*' }).first(),
    db('reserva as r').join('estado_reserva as er', 'er.id', 'r.estado_reserva_id').where('r.fecha', diaISO(ini)).whereIn('er.clave', ['pendiente', 'confirmada']).count({ n: '*' }).first(),
    mesasConEstado(),
  ]);
  const ventas = dinero(pagosHoy.reduce((s, p) => s + Number(p.monto), 0));
  res.json({
    ventas_hoy: ventas, pedidos_pagados_hoy: pagosHoy.length,
    ticket_promedio_hoy: pagosHoy.length ? dinero(ventas / pagosHoy.length) : 0,
    pedidos_abiertos: Number(abiertos.n), reservas_hoy: Number(reservasHoy.n),
    mesas_ocupadas: mesas.filter((m) => m.estado === 'ocupada').length, mesas_total: mesas.length,
  });
}));

const soloReportes = requiereRol(ROLES.CAJERO);

// Reporte 40: Ventas e ingresos por pedido
router.get('/ventas', soloReportes, asincrono(async (req, res) => {
  const { desde, hasta } = rango(req.query);
  const filas = await db('pedido as p').join('pago as pg', 'pg.pedido_id', 'p.id').join('metodo_pago as mp', 'mp.id', 'pg.metodo_pago_id')
    .join('estado_pedido as ep', 'ep.id', 'p.estado_pedido_id').join('tipo_pedido as tp', 'tp.id', 'p.tipo_pedido_id')
    .where('ep.clave', 'pagado').whereBetween('pg.fecha', [desde, hasta])
    .select('p.id', 'tp.clave as tipo', 'pg.monto', 'pg.propina', 'pg.fecha', 'mp.nombre as metodo');
  const porDia = Object.fromEntries(dias(desde, hasta).map((d) => [d, { fecha: d, ingresos: 0, pedidos: 0 }]));
  const porMetodo = {}; const porHora = Array.from({ length: 24 }, (_, h) => ({ hora: h, ingresos: 0, pedidos: 0 }));
  const porTipo = { mesa: 0, llevar: 0 };
  let ingresos = 0; let propinas = 0;
  for (const f of filas) {
    const fecha = db.aFecha(f.fecha); const monto = Number(f.monto);
    ingresos += monto; propinas += Number(f.propina);
    const d = porDia[diaISO(fecha)]; if (d) { d.ingresos += monto; d.pedidos += 1; }
    porMetodo[f.metodo] = (porMetodo[f.metodo] || 0) + monto;
    porHora[fecha.getHours()].ingresos += monto; porHora[fecha.getHours()].pedidos += 1;
    porTipo[f.tipo] = (porTipo[f.tipo] || 0) + monto;
  }
  res.json({
    desde: diaISO(desde), hasta: diaISO(hasta),
    totales: { ingresos: dinero(ingresos), propinas: dinero(propinas), pedidos: filas.length,
      ticket_promedio: filas.length ? dinero(ingresos / filas.length) : 0 },
    por_dia: Object.values(porDia).map((d) => ({ ...d, ingresos: dinero(d.ingresos) })),
    por_metodo: Object.entries(porMetodo).map(([metodo, total]) => ({ metodo, total: dinero(total) })).sort((a, b) => b.total - a.total),
    por_hora: porHora.filter((h) => h.pedidos > 0).map((h) => ({ ...h, ingresos: dinero(h.ingresos) })),
    por_tipo: Object.entries(porTipo).map(([tipo, total]) => ({ tipo, total: dinero(total) })),
  });
}));

// Reporte 41: Ocupación de mesas y reservaciones
router.get('/ocupacion', soloReportes, asincrono(async (req, res) => {
  const { desde, hasta } = rango(req.query);
  const [mesas, reservas, pedidos] = await Promise.all([
    mesasConEstado(),
    db('reserva as r').join('estado_reserva as er', 'er.id', 'r.estado_reserva_id').whereBetween('r.fecha', [diaISO(desde), diaISO(hasta)])
      .select('r.id', 'r.mesa_id', 'r.fecha', 'r.personas', 'er.clave as estado'),
    db('pedido as p').join('estado_pedido as ep', 'ep.id', 'p.estado_pedido_id').whereNotNull('p.mesa_id').where('ep.clave', 'pagado')
      .whereBetween('p.fecha', [desde, hasta]).select('p.mesa_id', 'p.fecha'),
  ]);
  const listaDias = dias(desde, hasta);
  const porDia = Object.fromEntries(listaDias.map((d) => [d, { fecha: d, reservas: 0, personas: 0, pedidos_mesa: 0 }]));
  const porEstado = {};
  for (const r of reservas) {
    const f = r.fecha instanceof Date ? diaISO(r.fecha) : String(r.fecha).slice(0, 10);
    porEstado[r.estado] = (porEstado[r.estado] || 0) + 1;
    if (porDia[f] && r.estado !== 'cancelada') { porDia[f].reservas += 1; porDia[f].personas += r.personas; }
  }
  for (const p of pedidos) { const d = porDia[diaISO(db.aFecha(p.fecha))]; if (d) d.pedidos_mesa += 1; }
  // Ocupación = servicios (pedidos en mesa) / (mesas * días * 8 turnos de 90 min aprox.)
  const turnos = 8;
  const porMesa = mesas.map((m) => {
    const servicios = pedidos.filter((p) => p.mesa_id === m.id).length;
    return { mesa: m.numero, ubicacion: m.ubicacion, capacidad: m.capacidad, servicios,
      reservas: reservas.filter((r) => r.mesa_id === m.id && r.estado !== 'cancelada').length,
      ocupacion: dinero(Math.min(100, (servicios / (listaDias.length * turnos)) * 100)) };
  });
  const porUbicacion = {};
  for (const m of porMesa) porUbicacion[m.ubicacion || 'Sin ubicación'] = (porUbicacion[m.ubicacion || 'Sin ubicación'] || 0) + m.servicios;
  const totalReservas = reservas.length;
  res.json({
    desde: diaISO(desde), hasta: diaISO(hasta),
    totales: { reservas: totalReservas, canceladas: porEstado.cancelada || 0,
      tasa_cancelacion: totalReservas ? dinero(((porEstado.cancelada || 0) / totalReservas) * 100) : 0,
      servicios_mesa: pedidos.length,
      ocupacion_promedio: porMesa.length ? dinero(porMesa.reduce((s, m) => s + m.ocupacion, 0) / porMesa.length) : 0 },
    por_dia: Object.values(porDia), por_estado: Object.entries(porEstado).map(([estado, n]) => ({ estado, n })),
    por_mesa: porMesa, por_ubicacion: Object.entries(porUbicacion).map(([ubicacion, servicios]) => ({ ubicacion, servicios })),
  });
}));

// Reporte 42: Productos más vendidos del menú
router.get('/productos', soloReportes, asincrono(async (req, res) => {
  const { desde, hasta } = rango(req.query);
  const limite = Math.min(50, Number(req.query.limite) || 10);
  const base = () => db('detalle_pedido as d').join('pedido as p', 'p.id', 'd.pedido_id')
    .join('producto as pr', 'pr.id', 'd.producto_id').join('categoria as c', 'c.id', 'pr.categoria_id')
    .join('estado_pedido as ep', 'ep.id', 'p.estado_pedido_id')
    .where('ep.clave', 'pagado').whereBetween('p.fecha', [desde, hasta]);
  const [productos, categorias] = await Promise.all([
    base().groupBy('pr.id', 'pr.nombre', 'c.nombre')
      .select('pr.id', 'pr.nombre', 'c.nombre as categoria').sum({ cantidad: 'd.cantidad' }).select(db.raw('SUM(d.cantidad * d.precio_unitario) as ingresos'))
      .orderBy('cantidad', 'desc'),
    base().groupBy('c.nombre').select('c.nombre as categoria').sum({ cantidad: 'd.cantidad' }).select(db.raw('SUM(d.cantidad * d.precio_unitario) as ingresos'))
      .orderBy('ingresos', 'desc'),
  ]);
  const norm = (x) => ({ ...x, cantidad: Number(x.cantidad), ingresos: dinero(x.ingresos) });
  const todos = productos.map(norm);
  const vendidos = new Set(todos.map((p) => p.id));
  const sinVentas = await db('producto').where('disponible', true).select('id', 'nombre');
  res.json({
    desde: diaISO(desde), hasta: diaISO(hasta),
    top: todos.slice(0, limite), menos_vendidos: todos.slice(-5).reverse(),
    sin_ventas: sinVentas.filter((p) => !vendidos.has(p.id)),
    por_categoria: categorias.map(norm),
    totales: { unidades: todos.reduce((s, p) => s + p.cantidad, 0), productos_distintos: todos.length },
  });
}));

// Reportes por catálogo (tareas 30–39): listado filtrable y exportable a CSV
const REPORTES_CATALOGO = {
  usuarios: { titulo: 'Usuarios', q: () => db('usuario as u').join('tipo_usuario as t', 't.id', 'u.tipo_usuario_id')
    .select('u.id', 'u.nombre', 'u.email', 't.nombre as tipo', 'u.activo').orderBy('u.id'),
    cols: [['id', 'ID'], ['nombre', 'Nombre'], ['email', 'Correo'], ['tipo', 'Tipo'], ['activo', 'Activo']] },
  'tipos-usuario': { titulo: 'Tipos de usuario', q: () => db('tipo_usuario as t').leftJoin('usuario as u', 'u.tipo_usuario_id', 't.id')
    .groupBy('t.id', 't.nombre', 't.descripcion').select('t.id', 't.nombre', 't.descripcion').count({ usuarios: 'u.id' }).orderBy('t.id'),
    cols: [['id', 'ID'], ['nombre', 'Nombre'], ['descripcion', 'Descripción'], ['usuarios', 'Usuarios']] },
  pedidos: { titulo: 'Pedidos', fecha: 'p.fecha', q: () => db('pedido as p').leftJoin('mesa as m', 'm.id', 'p.mesa_id').join('usuario as u', 'u.id', 'p.usuario_id')
    .join('tipo_pedido as tp', 'tp.id', 'p.tipo_pedido_id').join('estado_pedido as ep', 'ep.id', 'p.estado_pedido_id')
    .select('p.id', 'p.fecha', 'tp.nombre as tipo', 'ep.clave as estado', 'm.numero as mesa', 'u.nombre as atendio', totalPedido('p')).orderBy('p.id', 'desc'),
    cols: [['id', 'Pedido'], ['fecha', 'Fecha'], ['tipo', 'Tipo'], ['estado', 'Estado'], ['mesa', 'Mesa'], ['atendio', 'Atendió'], ['total', 'Total']] },
  'detalle-pedido': { titulo: 'Detalle de pedidos', fecha: 'p.fecha', q: () => db('detalle_pedido as d').join('pedido as p', 'p.id', 'd.pedido_id').join('producto as pr', 'pr.id', 'd.producto_id')
    .select('d.id', 'd.pedido_id', 'p.fecha', 'pr.nombre as producto', 'd.cantidad', 'd.precio_unitario', db.raw('d.cantidad * d.precio_unitario as subtotal')).orderBy('d.id', 'desc'),
    cols: [['id', 'ID'], ['pedido_id', 'Pedido'], ['fecha', 'Fecha'], ['producto', 'Producto'], ['cantidad', 'Cantidad'], ['precio_unitario', 'Precio'], ['subtotal', 'Subtotal']] },
  pagos: { titulo: 'Pagos', fecha: 'pg.fecha', q: () => db('pago as pg').join('metodo_pago as mp', 'mp.id', 'pg.metodo_pago_id')
    .select('pg.id', 'pg.pedido_id', 'pg.fecha', 'mp.nombre as metodo', 'pg.monto', 'pg.propina', 'pg.referencia').orderBy('pg.id', 'desc'),
    cols: [['id', 'ID'], ['pedido_id', 'Pedido'], ['fecha', 'Fecha'], ['metodo', 'Método'], ['monto', 'Monto'], ['propina', 'Propina'], ['referencia', 'Referencia']] },
  productos: { titulo: 'Productos', q: () => db('producto as pr').join('categoria as c', 'c.id', 'pr.categoria_id')
    .select('pr.id', 'pr.nombre', 'c.nombre as categoria', 'pr.precio', 'pr.disponible').orderBy('pr.id'),
    cols: [['id', 'ID'], ['nombre', 'Producto'], ['categoria', 'Categoría'], ['precio', 'Precio'], ['disponible', 'Disponible']] },
  categorias: { titulo: 'Categorías', q: () => db('categoria as c').leftJoin('producto as pr', 'pr.categoria_id', 'c.id')
    .groupBy('c.id', 'c.nombre', 'c.descripcion', 'c.activo').select('c.id', 'c.nombre', 'c.descripcion', 'c.activo').count({ productos: 'pr.id' }).orderBy('c.id'),
    cols: [['id', 'ID'], ['nombre', 'Categoría'], ['descripcion', 'Descripción'], ['activo', 'Activa'], ['productos', 'Productos']] },
  'metodos-pago': { titulo: 'Métodos de pago', q: () => db('metodo_pago as mp').leftJoin('pago as pg', 'pg.metodo_pago_id', 'mp.id')
    .groupBy('mp.id', 'mp.nombre', 'mp.activo').select('mp.id', 'mp.nombre', 'mp.activo').count({ pagos: 'pg.id' }).sum({ total: 'pg.monto' }).orderBy('mp.id'),
    cols: [['id', 'ID'], ['nombre', 'Método'], ['activo', 'Activo'], ['pagos', 'Pagos'], ['total', 'Total cobrado']] },
  mesas: { titulo: 'Mesas', q: () => mesasConEstado(),
    cols: [['numero', 'Mesa'], ['capacidad', 'Capacidad'], ['ubicacion', 'Ubicación'], ['estado', 'Estado']] },
  clientes: { titulo: 'Clientes', q: () => db('cliente as c').leftJoin('reserva as r', 'r.cliente_id', 'c.id')
    .groupBy('c.id', 'c.nombre', 'c.telefono').select('c.id', 'c.nombre', 'c.telefono').count({ reservas: 'r.id' }).orderBy('c.nombre'),
    cols: [['id', 'ID'], ['nombre', 'Cliente'], ['telefono', 'Teléfono'], ['reservas', 'Reservas']] },
  reservas: { titulo: 'Reservas', fechaDia: 'r.fecha', q: () => db('reserva as r').join('mesa as m', 'm.id', 'r.mesa_id').join('cliente as c', 'c.id', 'r.cliente_id')
    .join('estado_reserva as er', 'er.id', 'r.estado_reserva_id')
    .select('r.id', 'r.fecha', 'r.hora', 'c.nombre as cliente_nombre', 'c.telefono as cliente_telefono', 'm.numero as mesa', 'r.personas', 'er.clave as estado').orderBy('r.fecha', 'desc').orderBy('r.hora'),
    cols: [['id', 'ID'], ['fecha', 'Fecha'], ['hora', 'Hora'], ['cliente_nombre', 'Cliente'], ['cliente_telefono', 'Teléfono'], ['mesa', 'Mesa'], ['personas', 'Personas'], ['estado', 'Estado']] },
};

router.get('/catalogo', soloReportes, (req, res) => {
  res.json(Object.entries(REPORTES_CATALOGO).map(([clave, r]) => ({ clave, titulo: r.titulo, conFecha: !!(r.fecha || r.fechaDia) })));
});

router.get('/catalogo/:clave', soloReportes, asincrono(async (req, res) => {
  const def = REPORTES_CATALOGO[req.params.clave];
  if (!def) throw new ErrorValidacion('Reporte no encontrado', 404);
  if (['usuarios', 'tipos-usuario'].includes(req.params.clave) && req.session.usuario.rol !== ROLES.ADMIN) {
    throw new ErrorValidacion('Solo el administrador puede ver este reporte', 403);
  }
  const q = def.q();
  if (def.fecha || def.fechaDia) {
    const { desde, hasta } = rango(req.query);
    if (def.fecha) q.whereBetween(def.fecha, [desde, hasta]);
    else q.whereBetween(def.fechaDia, [diaISO(desde), diaISO(hasta)]);
  }
  const filas = (await (typeof q.limit === 'function' ? q.limit(5000) : q)).map((f) => {
    const o = { ...f };
    if ('fecha' in o) o.fecha = def.fechaDia ? (o.fecha instanceof Date ? diaISO(o.fecha) : String(o.fecha).slice(0, 10)) : db.aFecha(o.fecha);
    for (const k of ['activo', 'disponible']) if (k in o) o[k] = o[k] ? 'Sí' : 'No';
    for (const k of ['total', 'monto', 'propina', 'precio', 'precio_unitario', 'subtotal']) if (k in o && o[k] != null) o[k] = Number(o[k]);
    for (const k of ['usuarios', 'productos', 'pagos', 'reservas']) if (k in o) o[k] = Number(o[k]);
    return o;
  });
  const columnas = def.cols.map(([campo, titulo]) => ({ campo, titulo }));
  if (req.query.formato === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="reporte-${req.params.clave}.csv"`);
    return res.send(aCSV(filas, columnas));
  }
  res.json({ titulo: def.titulo, columnas, filas });
}));

module.exports = router;
