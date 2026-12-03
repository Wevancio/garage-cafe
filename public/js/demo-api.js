// Modo demo para hosting estático (GitHub Pages): simula la API de Garage Café en el navegador.
// Se activa solo en *.github.io o con ?demo en la URL. Los datos viven en localStorage de cada visitante.
// Con el servidor Node (npm start) este archivo no hace nada.
(() => {
  const activar = /\.github\.io$/.test(location.hostname) || new URLSearchParams(location.search).has('demo')
    || sessionStorage.getItem('garage-demo') === '1';
  if (!activar) return;
  sessionStorage.setItem('garage-demo', '1');
  window.GARAGE_DEMO = true;

  const CLAVE = 'garage-cafe-demo-v1';
  const pad = (n) => String(n).padStart(2, '0');
  const diaISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const dinero = (n) => Math.round(Number(n || 0) * 100) / 100;
  class Err extends Error { constructor(m, s = 400) { super(m); this.status = s; } }

  // ---------- Tablas (definición compartida: js/catalogos-def.js) ----------
  const { CATALOGOS, UNICOS } = window.GARAGE_CATALOGOS;
  // Llaves foráneas: tabla -> [[tabla hija, columna]]
  const HIJOS = { tipo_usuario: [['usuario', 'tipo_usuario_id']], usuario: [['pedido', 'usuario_id']], categoria: [['producto', 'categoria_id']],
    producto: [['detalle_pedido', 'producto_id']], metodo_pago: [['pago', 'metodo_pago_id']], mesa: [['pedido', 'mesa_id'], ['reserva', 'mesa_id']] };

  // ---------- Datos de demostración ----------
  function sembrar() {
    let s = 2026; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const db = { seq: {} };
    db.tipo_usuario = [{ id: 1, nombre: 'Administrador', descripcion: 'Acceso total al sistema' }, { id: 2, nombre: 'Cajero', descripcion: 'Punto de venta, pagos y reportes' }, { id: 3, nombre: 'Mesero', descripcion: 'Pedidos, mesas y reservas' }];
    db.usuario = [['Administrador', 'admin', 1], ['José', 'jose', 2], ['Sebastián', 'sebastian', 3], ['Edgardo', 'edgardo', 3]]
      .map(([nombre, u, t], i) => ({ id: i + 1, nombre, email: `${u}@garagecafe.mx`, password: 'garage123', tipo_usuario_id: t, activo: true }));
    db.categoria = ['Café caliente|Espresso y derivados', 'Bebidas frías|Frappés, cold brew y tés helados', 'Panadería|Pan dulce y repostería', 'Desayunos|Platillos de la mañana', 'Snacks|Para acompañar']
      .map((x, i) => { const [nombre, descripcion] = x.split('|'); return { id: i + 1, nombre, descripcion, activo: true }; });
    const prods = [['Espresso', 38, 1], ['Americano', 42, 1], ['Capuchino', 55, 1], ['Latte', 58, 1], ['Mocha', 62, 1], ['Flat white', 60, 1], ['Cold brew', 65, 2], ['Frappé de caramelo', 72, 2],
      ['Té chai helado', 60, 2], ['Limonada mineral', 45, 2], ['Croissant', 40, 3], ['Concha', 28, 3], ['Brownie', 45, 3], ['Pay de queso', 58, 3], ['Chilaquiles verdes', 115, 4], ['Molletes', 85, 4],
      ['Hot cakes', 95, 4], ['Bagel de salmón', 125, 4], ['Galletas de avena', 30, 5], ['Sándwich de jamón', 75, 5]];
    db.producto = prods.map(([nombre, precio, categoria_id], i) => ({ id: i + 1, nombre, precio, categoria_id, disponible: true, descripcion: null }));
    db.metodo_pago = ['Efectivo', 'Tarjeta de débito', 'Tarjeta de crédito', 'Transferencia'].map((nombre, i) => ({ id: i + 1, nombre, activo: true }));
    db.mesa = [2, 2, 4, 4, 4, 6, 2, 4, 4, 6, 8, 2].map((capacidad, i) => ({ id: i + 1, numero: i + 1, capacidad, ubicacion: i < 6 ? 'Interior' : i < 10 ? 'Terraza' : 'Barra', estado: 'disponible' }));
    db.pedido = []; db.detalle_pedido = []; db.pago = []; db.reserva = [];
    const hoy = new Date(); let pid = 1; let did = 1; let gid = 1;
    for (let dia = 45; dia >= 0; dia--) {
      const base = new Date(hoy); base.setDate(hoy.getDate() - dia);
      const n = Math.floor(([0, 6].includes(base.getDay()) ? 22 : 14) + rnd() * 10);
      for (let k = 0; k < n; k++) {
        const f = new Date(base); f.setHours(8 + Math.floor(rnd() * 12), Math.floor(rnd() * 60), 0, 0);
        if (f > hoy) continue;
        const llevar = rnd() < 0.25; let total = 0;
        for (let j = 0, items = 1 + Math.floor(rnd() * 4); j < items; j++) {
          const p = db.producto[Math.min(19, Math.floor(Math.pow(rnd(), 1.6) * 20))]; const cantidad = 1 + Math.floor(rnd() * 2);
          total += p.precio * cantidad;
          db.detalle_pedido.push({ id: did++, pedido_id: pid, producto_id: p.id, cantidad, precio_unitario: p.precio, subtotal: p.precio * cantidad });
        }
        db.pedido.push({ id: pid, mesa_id: llevar ? null : 1 + Math.floor(rnd() * 12), usuario_id: 2 + Math.floor(rnd() * 3), fecha: f.toISOString(), tipo: llevar ? 'llevar' : 'mesa', estado: 'pagado', total, notas: null });
        db.pago.push({ id: gid++, pedido_id: pid, metodo_pago_id: 1 + Math.floor(rnd() * 4), monto: total, propina: Math.round(total * (rnd() < 0.6 ? 0.1 : 0)), referencia: null, fecha: f.toISOString() });
        pid++;
      }
    }
    for (const [mesaId, items] of [[4, [[3, 2], [11, 2]]], [8, [[15, 1], [7, 1]]]]) {
      let total = 0;
      for (const [prodId, cantidad] of items) { const p = db.producto[prodId - 1]; total += p.precio * cantidad; db.detalle_pedido.push({ id: did++, pedido_id: pid, producto_id: prodId, cantidad, precio_unitario: p.precio, subtotal: p.precio * cantidad }); }
      db.pedido.push({ id: pid++, mesa_id: mesaId, usuario_id: 3, fecha: new Date(hoy.getTime() - 20 * 60000).toISOString(), tipo: 'mesa', estado: 'abierto', total, notas: null });
      db.mesa[mesaId - 1].estado = 'ocupada';
    }
    const nombres = ['Ana López', 'Carlos Ruiz', 'María Pérez', 'Luis Gómez', 'Sofía Díaz', 'Diego Torres', 'Valeria Cruz', 'Jorge Ramos']; let rid = 1;
    for (let dia = -30; dia <= 10; dia++) {
      const d = new Date(hoy); d.setDate(hoy.getDate() + dia);
      for (let k = 0, n = Math.floor(rnd() * 5); k < n; k++) {
        const mesa = db.mesa[Math.floor(rnd() * 12)];
        db.reserva.push({ id: rid++, mesa_id: mesa.id, cliente_nombre: nombres[Math.floor(rnd() * 8)], cliente_telefono: `55${Math.floor(10000000 + rnd() * 89999999)}`,
          fecha: diaISO(d), hora: `${pad(9 + Math.floor(rnd() * 10))}:${rnd() < 0.5 ? '00' : '30'}`, personas: Math.max(1, Math.min(mesa.capacidad, 1 + Math.floor(rnd() * mesa.capacidad))),
          estado: dia < 0 ? (rnd() < 0.85 ? 'completada' : 'cancelada') : (rnd() < 0.6 ? 'confirmada' : 'pendiente'), notas: null, origen: 'personal' });
      }
    }
    return db;
  }
  let db;
  try { db = JSON.parse(localStorage.getItem(CLAVE)); } catch { db = null; }
  if (!db) db = sembrar();
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch { /* sin almacenamiento: queda en memoria */ } };
  guardar();
  const nuevoId = (t) => (db[t].reduce((m, x) => Math.max(m, x.id), 0) + 1);
  const porId = (t, id) => db[t].find((x) => x.id === Number(id));

  // ---------- Sesión ----------
  const sesion = { get: () => { try { return JSON.parse(sessionStorage.getItem('garage-demo-sesion')); } catch { return null; } },
    set: (u) => (u ? sessionStorage.setItem('garage-demo-sesion', JSON.stringify(u)) : sessionStorage.removeItem('garage-demo-sesion')) };
  const usuario = () => { const u = sesion.get(); if (!u) throw new Err('Inicia sesión para continuar', 401); return u; };
  const puede = (u, roles) => u.rol === 'Administrador' || roles.includes(u.rol);
  const requiereRol = (...roles) => { const u = usuario(); if (!puede(u, roles)) throw new Err('No tienes permiso para esta acción', 403); return u; };

  function rango(q, dias = 30) {
    const hasta = q.hasta ? new Date(`${q.hasta}T23:59:59.999`) : new Date();
    let desde; if (q.desde) desde = new Date(`${q.desde}T00:00:00`); else { desde = new Date(hasta); desde.setDate(desde.getDate() - dias + 1); desde.setHours(0, 0, 0, 0); }
    if (desde > hasta) throw new Err('La fecha inicial debe ser anterior a la final');
    return { desde, hasta };
  }
  const entre = (iso, { desde, hasta }) => { const t = new Date(iso); return t >= desde && t <= hasta; };
  const listaDias = (desde, hasta) => { const out = []; const d = new Date(desde); while (d <= hasta) { out.push(diaISO(d)); d.setDate(d.getDate() + 1); } return out; };

  // ---------- Pedidos ----------
  function pedidoCompleto(id) {
    const p = porId('pedido', id); if (!p) return null;
    const m = porId('mesa', p.mesa_id); const u = porId('usuario', p.usuario_id);
    return { ...p, mesa_numero: m?.numero ?? null, usuario_nombre: u?.nombre,
      detalles: db.detalle_pedido.filter((d) => d.pedido_id === p.id).map((d) => ({ ...d, producto_nombre: porId('producto', d.producto_id)?.nombre })),
      pagos: db.pago.filter((g) => g.pedido_id === p.id).map((g) => ({ ...g, metodo_nombre: porId('metodo_pago', g.metodo_pago_id)?.nombre })) };
  }
  function prepararItems(items) {
    if (!Array.isArray(items) || !items.length) throw new Err('Agrega al menos un producto');
    const agr = new Map();
    for (const it of items) { const pid = Number(it.producto_id); const c = Number(it.cantidad); if (!Number.isInteger(c) || c < 1 || c > 99) throw new Err('Cantidad inválida'); agr.set(pid, (agr.get(pid) || 0) + c); }
    const renglones = [...agr].map(([pid, cantidad]) => {
      const pr = porId('producto', pid); if (!pr) throw new Err(`El producto ${pid} no existe`); if (!pr.disponible) throw new Err(`"${pr.nombre}" no está disponible`);
      return { producto_id: pid, cantidad, precio_unitario: Number(pr.precio), subtotal: dinero(pr.precio * cantidad) };
    });
    return { renglones, total: dinero(renglones.reduce((s, r) => s + r.subtotal, 0)) };
  }
  const ponerRenglones = (pedidoId, renglones) => {
    db.detalle_pedido = db.detalle_pedido.filter((d) => d.pedido_id !== pedidoId);
    let id = nuevoId('detalle_pedido'); renglones.forEach((r) => db.detalle_pedido.push({ id: id++, pedido_id: pedidoId, ...r }));
  };

  // ---------- Reservas ----------
  const ACTIVAS = ['pendiente', 'confirmada'];
  function validarReserva(b, id) {
    const r = { mesa_id: Number(b.mesa_id), cliente_nombre: String(b.cliente_nombre || '').trim(), cliente_telefono: b.cliente_telefono ? String(b.cliente_telefono).trim().slice(0, 20) : null,
      fecha: String(b.fecha || ''), hora: String(b.hora || ''), personas: Number(b.personas), estado: b.estado || 'pendiente', notas: b.notas ? String(b.notas).slice(0, 255) : null };
    if (!r.cliente_nombre) throw new Err('El nombre del cliente es obligatorio');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.fecha)) throw new Err('Fecha inválida');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.hora)) throw new Err('Hora inválida (HH:MM)');
    if (aMin(r.hora) < 420 || aMin(r.hora) > 1260) throw new Err('El horario de reservas es de 07:00 a 21:00');
    if (!Number.isInteger(r.personas) || r.personas < 1) throw new Err('Número de personas inválido');
    if (!id && r.fecha < diaISO(new Date())) throw new Err('No se pueden crear reservas en fechas pasadas');
    const mesa = porId('mesa', r.mesa_id); if (!mesa) throw new Err('Selecciona una mesa válida');
    if (mesa.estado === 'fuera_servicio') throw new Err('La mesa está fuera de servicio');
    if (r.personas > mesa.capacidad) throw new Err(`La mesa ${mesa.numero} es para máximo ${mesa.capacidad} personas`);
    if (ACTIVAS.includes(r.estado)) {
      const choque = db.reserva.find((x) => x.id !== Number(id) && x.mesa_id === r.mesa_id && x.fecha === r.fecha && ACTIVAS.includes(x.estado) && Math.abs(aMin(x.hora) - aMin(r.hora)) < 90);
      if (choque) throw new Err(`La mesa ${mesa.numero} ya está reservada a las ${choque.hora} por ${choque.cliente_nombre}`, 409);
    }
    return r;
  }
  const reservaCompleta = (r) => { const m = porId('mesa', r.mesa_id); return { ...r, mesa_numero: m?.numero, mesa_capacidad: m?.capacidad, mesa_ubicacion: m?.ubicacion }; };
  const mesasLibres = (fecha, hora, personas) => db.mesa.filter((m) => m.estado !== 'fuera_servicio' && m.capacidad >= personas)
    .sort((a, b) => a.capacidad - b.capacidad || a.numero - b.numero)
    .filter((m) => !db.reserva.some((r) => r.mesa_id === m.id && r.fecha === fecha && ACTIVAS.includes(r.estado) && Math.abs(aMin(r.hora) - aMin(hora)) < 90));

  // ---------- CRUD genérico ----------
  function filaCatalogo(cat, x) {
    const o = { ...x }; delete o.password;
    cat.campos.filter((c) => c.tipo === 'ref').forEach((c) => { o[`${c.campo}__etiqueta`] = porId(c.ref, x[c.campo])?.[c.etiqueta]; });
    return o;
  }
  function validarCatalogo(cat, b, creando, id) {
    const fila = {};
    for (const c of cat.campos) {
      if (c.soloLectura) continue;
      let v = b[c.campo];
      if (!creando && v === undefined) continue;
      const vacio = v === undefined || v === null || v === '';
      if (c.tipo === 'password') { if (vacio) { if (creando) throw new Err(`${c.titulo} es obligatoria`); continue; } if (String(v).length < 6) throw new Err(`${c.titulo} debe tener al menos 6 caracteres`); fila.password = String(v); continue; }
      if (c.tipo === 'booleano') { fila[c.campo] = vacio ? (c.defecto ?? false) : v === true || v === 'true' || v === 1 || v === '1'; continue; }
      if (vacio) { if (c.requerido) throw new Err(`${c.titulo} es obligatorio`); fila[c.campo] = c.defecto ?? null; continue; }
      if (['numero', 'dinero', 'ref'].includes(c.tipo)) {
        v = Number(v); if (!Number.isFinite(v)) throw new Err(`${c.titulo} debe ser numérico`);
        if (c.tipo !== 'dinero' && !Number.isInteger(v)) throw new Err(`${c.titulo} debe ser entero`);
        if (c.min != null && v < c.min) throw new Err(`${c.titulo} debe ser ≥ ${c.min}`);
        if (c.tipo === 'numero' && c.max != null && v > c.max) throw new Err(`${c.titulo} debe ser ≤ ${c.max}`);
        if (c.tipo === 'ref' && !porId(c.ref, v)) throw new Err(`${c.titulo} ${v} no existe`);
      } else if (c.tipo === 'fecha') { v = String(v).slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Err(`${c.titulo} no es una fecha válida`); }
      else if (c.tipo === 'hora') { v = String(v).slice(0, 5); if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new Err(`${c.titulo} no es una hora válida`); }
      else if (c.tipo === 'fechahora') { const d = new Date(v); if (Number.isNaN(d.getTime())) throw new Err(`${c.titulo} no es una fecha y hora válidas`); v = d.toISOString(); }
      else {
        v = String(v).trim(); if (c.max && v.length > c.max) throw new Err(`${c.titulo} admite máximo ${c.max} caracteres`);
        if (c.tipo === 'email') { v = v.toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Err('Correo inválido'); }
        if (c.tipo === 'opcion' && !c.opciones.includes(v)) throw new Err(`${c.titulo} no es válido`);
      }
      fila[c.campo] = v;
    }
    const u = UNICOS[cat.tabla];
    if (u && fila[u] != null && db[cat.tabla].some((x) => x[u] === fila[u] && x.id !== Number(id))) throw new Err(`Ya existe un registro con ese ${u}`, 409);
    return fila;
  }
  const recalcularTotal = (pid) => { const p = porId('pedido', pid); if (p) p.total = dinero(db.detalle_pedido.filter((d) => d.pedido_id === p.id).reduce((s, d) => s + d.subtotal, 0)); };
  const sincronizarMesas = () => {
    const abiertas = new Set(db.pedido.filter((p) => p.estado === 'abierto' && p.mesa_id).map((p) => p.mesa_id));
    db.mesa.forEach((m) => { if (abiertas.has(m.id) && m.estado !== 'fuera_servicio') m.estado = 'ocupada'; else if (!abiertas.has(m.id) && m.estado === 'ocupada') m.estado = 'disponible'; });
  };
  // Reglas por tabla (las mismas que src/catalogos.js)
  const REGLAS = {
    reservas: { validar: (f, { id }) => ({ ...validarReserva(f, id), origen: f.origen || 'personal' }) },
    pedidos: {
      validar: (f, { creando }) => { if (f.tipo === 'llevar') f.mesa_id = null; else if (!f.mesa_id) throw new Err('Un pedido en mesa necesita mesa');
        if (!f.fecha) { if (creando) f.fecha = new Date().toISOString(); else delete f.fecha; } if (creando) f.total = 0; return f; },
      despues: () => sincronizarMesas(),
      eliminar: (id) => { db.pago = db.pago.filter((g) => g.pedido_id !== id); db.detalle_pedido = db.detalle_pedido.filter((d) => d.pedido_id !== id); db.pedido = db.pedido.filter((p) => p.id !== id); },
      avisoEliminar: 'Se eliminarán también sus productos y pagos.',
    },
    'detalle-pedido': {
      validar: (f) => { if (f.precio_unitario == null) f.precio_unitario = Number(porId('producto', f.producto_id).precio); f.subtotal = dinero(f.precio_unitario * f.cantidad); return f; },
      despues: ({ antes, despues }) => { recalcularTotal(antes?.pedido_id); recalcularTotal(despues?.pedido_id); },
      avisoEliminar: 'El total del pedido se recalculará.',
    },
    pagos: { validar: (f, { creando }) => { if (!f.fecha) { if (creando) f.fecha = new Date().toISOString(); else delete f.fecha; } return f; } },
  };
  function buscarFilas(cat, clave, texto) {
    const t = String(texto || '').trim().toLowerCase();
    let filas = db[cat.tabla].map((x) => filaCatalogo(cat, x));
    if (t) {
      filas = filas.filter((f) => (/^\d+$/.test(t) && f.id === Number(t)) || (cat.busqueda || []).some((campo) => {
        const c = cat.campos.find((x) => x.campo === campo);
        const v = c?.tipo === 'ref' ? (c.etiqueta === 'id' ? '' : f[`${campo}__etiqueta`]) : f[campo];
        return String(v ?? '').toLowerCase().includes(t);
      }));
    }
    filas.sort((a, b) => (cat.orden === 'desc' ? b.id - a.id : a.id - b.id));
    return filas;
  }

  // ---------- Reportes ----------
  function repVentas(q) {
    const R = rango(q); const pd = Object.fromEntries(listaDias(R.desde, R.hasta).map((d) => [d, { fecha: d, ingresos: 0, pedidos: 0 }]));
    const porMetodo = {}; const porHora = Array.from({ length: 24 }, (_, h) => ({ hora: h, ingresos: 0, pedidos: 0 })); const porTipo = { mesa: 0, llevar: 0 };
    let ingresos = 0; let propinas = 0; let n = 0;
    for (const g of db.pago) {
      const p = porId('pedido', g.pedido_id); if (!p || p.estado !== 'pagado' || !entre(g.fecha, R)) continue;
      const f = new Date(g.fecha); n++; ingresos += g.monto; propinas += g.propina;
      const d = pd[diaISO(f)]; if (d) { d.ingresos += g.monto; d.pedidos++; }
      const m = porId('metodo_pago', g.metodo_pago_id)?.nombre; porMetodo[m] = (porMetodo[m] || 0) + g.monto;
      porHora[f.getHours()].ingresos += g.monto; porHora[f.getHours()].pedidos++; porTipo[p.tipo] += g.monto;
    }
    return { desde: diaISO(R.desde), hasta: diaISO(R.hasta), totales: { ingresos: dinero(ingresos), propinas: dinero(propinas), pedidos: n, ticket_promedio: n ? dinero(ingresos / n) : 0 },
      por_dia: Object.values(pd).map((d) => ({ ...d, ingresos: dinero(d.ingresos) })),
      por_metodo: Object.entries(porMetodo).map(([metodo, total]) => ({ metodo, total: dinero(total) })).sort((a, b) => b.total - a.total),
      por_hora: porHora.filter((h) => h.pedidos), por_tipo: Object.entries(porTipo).map(([tipo, total]) => ({ tipo, total: dinero(total) })) };
  }
  function repOcupacion(q) {
    const R = rango(q); const dias = listaDias(R.desde, R.hasta);
    const reservas = db.reserva.filter((r) => r.fecha >= diaISO(R.desde) && r.fecha <= diaISO(R.hasta));
    const pedidos = db.pedido.filter((p) => p.mesa_id && p.estado === 'pagado' && entre(p.fecha, R));
    const pd = Object.fromEntries(dias.map((d) => [d, { fecha: d, reservas: 0, personas: 0, pedidos_mesa: 0 }])); const porEstado = {};
    for (const r of reservas) { porEstado[r.estado] = (porEstado[r.estado] || 0) + 1; if (pd[r.fecha] && r.estado !== 'cancelada') { pd[r.fecha].reservas++; pd[r.fecha].personas += r.personas; } }
    for (const p of pedidos) { const d = pd[diaISO(new Date(p.fecha))]; if (d) d.pedidos_mesa++; }
    const porMesa = db.mesa.map((m) => { const servicios = pedidos.filter((p) => p.mesa_id === m.id).length;
      return { mesa: m.numero, ubicacion: m.ubicacion, capacidad: m.capacidad, servicios, reservas: reservas.filter((r) => r.mesa_id === m.id && r.estado !== 'cancelada').length,
        ocupacion: dinero(Math.min(100, (servicios / (dias.length * 8)) * 100)) }; });
    const porUb = {}; porMesa.forEach((m) => { porUb[m.ubicacion] = (porUb[m.ubicacion] || 0) + m.servicios; });
    return { desde: diaISO(R.desde), hasta: diaISO(R.hasta),
      totales: { reservas: reservas.length, canceladas: porEstado.cancelada || 0, tasa_cancelacion: reservas.length ? dinero(((porEstado.cancelada || 0) / reservas.length) * 100) : 0,
        servicios_mesa: pedidos.length, ocupacion_promedio: dinero(porMesa.reduce((s, m) => s + m.ocupacion, 0) / (porMesa.length || 1)) },
      por_dia: Object.values(pd), por_estado: Object.entries(porEstado).map(([estado, n]) => ({ estado, n })), por_mesa: porMesa,
      por_ubicacion: Object.entries(porUb).map(([ubicacion, servicios]) => ({ ubicacion, servicios })) };
  }
  function repProductos(q) {
    const R = rango(q); const lim = Math.min(50, Number(q.limite) || 10); const prod = {}; const cats = {};
    for (const d of db.detalle_pedido) {
      const p = porId('pedido', d.pedido_id); if (!p || p.estado !== 'pagado' || !entre(p.fecha, R)) continue;
      const pr = porId('producto', d.producto_id); const c = porId('categoria', pr?.categoria_id)?.nombre;
      const x = (prod[d.producto_id] ||= { id: d.producto_id, nombre: pr?.nombre, categoria: c, cantidad: 0, ingresos: 0 }); x.cantidad += d.cantidad; x.ingresos += d.subtotal;
      const y = (cats[c] ||= { categoria: c, cantidad: 0, ingresos: 0 }); y.cantidad += d.cantidad; y.ingresos += d.subtotal;
    }
    const todos = Object.values(prod).sort((a, b) => b.cantidad - a.cantidad); const vendidos = new Set(todos.map((p) => p.id));
    return { desde: diaISO(R.desde), hasta: diaISO(R.hasta), top: todos.slice(0, lim), menos_vendidos: todos.slice(-5).reverse(),
      sin_ventas: db.producto.filter((p) => p.disponible && !vendidos.has(p.id)).map(({ id, nombre }) => ({ id, nombre })),
      por_categoria: Object.values(cats).sort((a, b) => b.ingresos - a.ingresos), totales: { unidades: todos.reduce((s, p) => s + p.cantidad, 0), productos_distintos: todos.length } };
  }
  const siNo = (v) => (v ? 'Sí' : 'No');
  const REP_CAT = {
    usuarios: { titulo: 'Usuarios', cols: [['id', 'ID'], ['nombre', 'Nombre'], ['email', 'Correo'], ['tipo', 'Tipo'], ['activo', 'Activo']],
      filas: () => db.usuario.map((u) => ({ id: u.id, nombre: u.nombre, email: u.email, tipo: porId('tipo_usuario', u.tipo_usuario_id)?.nombre, activo: siNo(u.activo) })) },
    'tipos-usuario': { titulo: 'Tipos de usuario', cols: [['id', 'ID'], ['nombre', 'Nombre'], ['descripcion', 'Descripción'], ['usuarios', 'Usuarios']],
      filas: () => db.tipo_usuario.map((t) => ({ ...t, usuarios: db.usuario.filter((u) => u.tipo_usuario_id === t.id).length })) },
    pedidos: { titulo: 'Pedidos', fecha: true, cols: [['id', 'Pedido'], ['fecha', 'Fecha'], ['tipo', 'Tipo'], ['estado', 'Estado'], ['mesa', 'Mesa'], ['atendio', 'Atendió'], ['total', 'Total']],
      filas: (R) => db.pedido.filter((p) => entre(p.fecha, R)).reverse().map((p) => ({ id: p.id, fecha: p.fecha, tipo: p.tipo, estado: p.estado, mesa: porId('mesa', p.mesa_id)?.numero, atendio: porId('usuario', p.usuario_id)?.nombre, total: p.total })) },
    'detalle-pedido': { titulo: 'Detalle de pedidos', fecha: true, cols: [['id', 'ID'], ['pedido_id', 'Pedido'], ['fecha', 'Fecha'], ['producto', 'Producto'], ['cantidad', 'Cantidad'], ['precio_unitario', 'Precio'], ['subtotal', 'Subtotal']],
      filas: (R) => db.detalle_pedido.map((d) => ({ ...d, fecha: porId('pedido', d.pedido_id)?.fecha, producto: porId('producto', d.producto_id)?.nombre })).filter((d) => d.fecha && entre(d.fecha, R)).reverse() },
    pagos: { titulo: 'Pagos', fecha: true, cols: [['id', 'ID'], ['pedido_id', 'Pedido'], ['fecha', 'Fecha'], ['metodo', 'Método'], ['monto', 'Monto'], ['propina', 'Propina'], ['referencia', 'Referencia']],
      filas: (R) => db.pago.filter((g) => entre(g.fecha, R)).reverse().map((g) => ({ ...g, metodo: porId('metodo_pago', g.metodo_pago_id)?.nombre })) },
    productos: { titulo: 'Productos', cols: [['id', 'ID'], ['nombre', 'Producto'], ['categoria', 'Categoría'], ['precio', 'Precio'], ['disponible', 'Disponible']],
      filas: () => db.producto.map((p) => ({ ...p, categoria: porId('categoria', p.categoria_id)?.nombre, disponible: siNo(p.disponible) })) },
    categorias: { titulo: 'Categorías', cols: [['id', 'ID'], ['nombre', 'Categoría'], ['descripcion', 'Descripción'], ['activo', 'Activa'], ['productos', 'Productos']],
      filas: () => db.categoria.map((c) => ({ ...c, activo: siNo(c.activo), productos: db.producto.filter((p) => p.categoria_id === c.id).length })) },
    'metodos-pago': { titulo: 'Métodos de pago', cols: [['id', 'ID'], ['nombre', 'Método'], ['activo', 'Activo'], ['pagos', 'Pagos'], ['total', 'Total cobrado']],
      filas: () => db.metodo_pago.map((m) => { const g = db.pago.filter((x) => x.metodo_pago_id === m.id); return { ...m, activo: siNo(m.activo), pagos: g.length, total: dinero(g.reduce((s, x) => s + x.monto, 0)) }; }) },
    mesas: { titulo: 'Mesas', cols: [['numero', 'Mesa'], ['capacidad', 'Capacidad'], ['ubicacion', 'Ubicación'], ['estado', 'Estado']], filas: () => db.mesa },
    reservas: { titulo: 'Reservas', fechaDia: true, cols: [['id', 'ID'], ['fecha', 'Fecha'], ['hora', 'Hora'], ['cliente_nombre', 'Cliente'], ['cliente_telefono', 'Teléfono'], ['mesa', 'Mesa'], ['personas', 'Personas'], ['estado', 'Estado']],
      filas: (R) => db.reserva.filter((r) => r.fecha >= diaISO(R.desde) && r.fecha <= diaISO(R.hasta)).sort((a, b) => (b.fecha + a.hora).localeCompare(a.fecha + b.hora)).map((r) => ({ ...r, mesa: porId('mesa', r.mesa_id)?.numero })) },
  };
  const aCSV = (filas, cols) => { const e = (v) => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return '﻿' + [cols.map((c) => e(c[1])).join(','), ...filas.map((f) => cols.map((c) => e(f[c[0]])).join(','))].join('\n'); };

  // ---------- Rutas ----------
  const rutas = [];
  const ruta = (metodo, patron, fn) => rutas.push({ metodo, re: new RegExp(`^${patron.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`), fn });

  ruta('POST', '/login', ({ body }) => {
    const u = db.usuario.find((x) => x.email === String(body.email || '').trim().toLowerCase());
    if (!u || !u.activo || u.password !== String(body.password || '')) throw new Err('Correo o contraseña incorrectos', 401);
    const s = { id: u.id, nombre: u.nombre, email: u.email, rol: porId('tipo_usuario', u.tipo_usuario_id)?.nombre }; sesion.set(s); return s;
  });
  ruta('POST', '/logout', () => { sesion.set(null); return null; });
  ruta('GET', '/sesion', () => usuario());

  // Públicas
  ruta('GET', '/publico/carta', () => db.categoria.filter((c) => c.activo).map((c) => ({ id: c.id, nombre: c.nombre, descripcion: c.descripcion,
    productos: db.producto.filter((p) => p.disponible && p.categoria_id === c.id).map(({ id, nombre, descripcion, precio }) => ({ id, nombre, descripcion, precio })) })).filter((c) => c.productos.length));
  ruta('GET', '/publico/mesas', () => db.mesa.map((m) => ({ numero: m.numero, capacidad: m.capacidad, ubicacion: m.ubicacion,
    libre: m.estado === 'disponible' && !db.pedido.some((p) => p.mesa_id === m.id && p.estado === 'abierto'), fuera: m.estado === 'fuera_servicio' })));
  ruta('GET', '/publico/disponibilidad', ({ q }) => { const l = mesasLibres(q.fecha, q.hora, Number(q.personas || 2)); return { disponibles: l.length, zonas: [...new Set(l.map((m) => m.ubicacion))] }; });
  ruta('POST', '/publico/reservas', ({ body: b }) => {
    const personas = Number(b.personas); if (!Number.isInteger(personas) || personas < 1 || personas > 12) throw new Err('Indica cuántas personas vienen (1 a 12)');
    const tel = String(b.cliente_telefono || '').replace(/[^\d+ ]/g, '').trim(); if (tel.replace(/\D/g, '').length < 8) throw new Err('Escribe un teléfono para confirmarte la reserva');
    const libres = mesasLibres(String(b.fecha), String(b.hora || '00:00'), personas); if (!libres.length) throw new Err('No hay mesa para ese horario. Prueba media hora antes o después.', 409);
    const mesa = libres.find((m) => b.zona && m.ubicacion === b.zona) || libres[0];
    const r = { id: nuevoId('reserva'), ...validarReserva({ mesa_id: mesa.id, cliente_nombre: b.cliente_nombre, cliente_telefono: tel, fecha: b.fecha, hora: b.hora, personas, notas: b.notas }), origen: 'web' };
    db.reserva.push(r);
    return [201, { folio: r.id, fecha: r.fecha, hora: r.hora, personas: r.personas, mesa: mesa.numero, zona: mesa.ubicacion, nombre: r.cliente_nombre }];
  });

  // CRUD genérico de las 10 tablas
  const cargarCat = (clave, escribe) => { const cat = CATALOGOS[clave]; if (!cat) throw new Err('Tabla no encontrada', 404);
    const u = usuario(); if (!puede(u, escribe ? cat.escritura : [...cat.lectura, ...cat.escritura])) throw new Err('No tienes permiso para esta acción', 403);
    return { ...cat, ...(REGLAS[clave] || {}) }; };
  ruta('GET', '/catalogos', () => { const u = usuario(); return Object.entries(CATALOGOS).filter(([, c]) => puede(u, [...c.lectura, ...c.escritura]))
    .map(([clave, c]) => ({ clave, titulo: c.titulo, singular: c.singular, grupo: c.grupo, campos: c.campos, editable: puede(u, c.escritura), avisoEliminar: REGLAS[clave]?.avisoEliminar || null })); });
  ruta('GET', '/catalogos/:cat', ({ p, q }) => { const cat = cargarCat(p.cat); const filas = buscarFilas(cat, p.cat, q.q);
    if (q.pagina === undefined) return filas;
    const limite = Math.min(200, Math.max(1, Number(q.limite) || 25)); const pagina = Math.max(1, Number(q.pagina) || 1);
    return { filas: filas.slice((pagina - 1) * limite, pagina * limite), total: filas.length, pagina, limite }; });
  ruta('GET', '/catalogos/:cat/:id', ({ p }) => { const cat = cargarCat(p.cat); const x = porId(cat.tabla, p.id); if (!x) throw new Err('No encontrado', 404); return filaCatalogo(cat, x); });
  ruta('POST', '/catalogos/:cat', ({ p, body }) => { const cat = cargarCat(p.cat, true); let f = validarCatalogo(cat, body, true);
    if (cat.validar) f = cat.validar(f, { creando: true }); const x = { id: nuevoId(cat.tabla), ...f }; db[cat.tabla].push(x);
    if (cat.despues) cat.despues({ antes: null, despues: x }); return [201, filaCatalogo(cat, x)]; });
  ruta('PUT', '/catalogos/:cat/:id', ({ p, body }) => { const cat = cargarCat(p.cat, true); const x = porId(cat.tabla, p.id); if (!x) throw new Err('No encontrado', 404);
    let f = validarCatalogo(cat, body, false, p.id); if (cat.validar) f = cat.validar({ ...x, ...f }, { creando: false, id: x.id });
    if (cat.tabla === 'usuario' && x.id === usuario().id && f.activo === false) throw new Err('No puedes desactivar tu propio usuario');
    const antes = { ...x }; delete f.id; if (cat.tabla === 'pedido') delete f.total; Object.assign(x, f);
    if (cat.despues) cat.despues({ antes, despues: x }); return filaCatalogo(cat, x); });
  ruta('DELETE', '/catalogos/:cat/:id', ({ p }) => { const cat = cargarCat(p.cat, true); const id = Number(p.id); const x = porId(cat.tabla, id);
    if (!x) throw new Err('No encontrado', 404);
    if (cat.tabla === 'usuario' && id === usuario().id) throw new Err('No puedes eliminar tu propio usuario');
    if (cat.eliminar) cat.eliminar(id);
    else {
      if ((HIJOS[cat.tabla] || []).some(([t, col]) => db[t].some((y) => y[col] === id))) throw new Err('No se puede eliminar: el registro está en uso. Desactívalo o elimina primero lo que depende de él.', 409);
      db[cat.tabla] = db[cat.tabla].filter((y) => y.id !== id);
    }
    if (cat.despues) cat.despues({ antes: x, despues: null }); return null; });

  // Pedidos
  ruta('GET', '/pedidos', ({ q }) => { usuario(); let l = db.pedido.slice().reverse(); if (q.estado) l = l.filter((p) => p.estado === q.estado);
    if (q.estado !== 'abierto') { const R = rango(q, 7); l = l.filter((p) => entre(p.fecha, R)); }
    return l.slice(0, 500).map((p) => ({ ...p, mesa_numero: porId('mesa', p.mesa_id)?.numero ?? null, usuario_nombre: porId('usuario', p.usuario_id)?.nombre })); });
  ruta('GET', '/pedidos/:id', ({ p }) => { usuario(); const x = pedidoCompleto(p.id); if (!x) throw new Err('Pedido no encontrado', 404); return x; });
  ruta('POST', '/pedidos', ({ body }) => { const u = usuario(); const tipo = body.tipo || 'mesa'; const mesaId = tipo === 'mesa' ? Number(body.mesa_id) : null;
    if (tipo === 'mesa') { const m = porId('mesa', mesaId); if (!m) throw new Err('Selecciona una mesa válida'); if (m.estado === 'fuera_servicio') throw new Err('La mesa está fuera de servicio');
      const ab = db.pedido.find((x) => x.mesa_id === mesaId && x.estado === 'abierto'); if (ab) throw new Err(`La mesa ${m.numero} ya tiene el pedido #${ab.id} abierto`, 409); }
    const { renglones, total } = prepararItems(body.items); const id = nuevoId('pedido');
    db.pedido.push({ id, mesa_id: mesaId, usuario_id: u.id, fecha: new Date().toISOString(), tipo, estado: 'abierto', total, notas: body.notas ? String(body.notas).slice(0, 255) : null });
    ponerRenglones(id, renglones); if (mesaId) porId('mesa', mesaId).estado = 'ocupada'; return [201, pedidoCompleto(id)]; });
  ruta('PUT', '/pedidos/:id/items', ({ p, body }) => { usuario(); const x = porId('pedido', p.id); if (!x) throw new Err('Pedido no encontrado', 404);
    if (x.estado !== 'abierto') throw new Err('Solo se pueden modificar pedidos abiertos', 409); const { renglones, total } = prepararItems(body.items);
    ponerRenglones(x.id, renglones); x.total = total; return pedidoCompleto(x.id); });
  ruta('POST', '/pedidos/:id/pagar', ({ p, body }) => { requiereRol('Cajero'); const x = porId('pedido', p.id); if (!x) throw new Err('Pedido no encontrado', 404);
    if (x.estado !== 'abierto') throw new Err(`El pedido ya está ${x.estado}`, 409); const mp = porId('metodo_pago', body.metodo_pago_id);
    if (!mp || !mp.activo) throw new Err('Selecciona un método de pago válido'); const propina = dinero(body.propina || 0);
    if (propina < 0) throw new Err('La propina no puede ser negativa');
    if (mp.nombre.toLowerCase() === 'efectivo' && body.recibido != null && Number(body.recibido) < x.total + propina) throw new Err('El efectivo recibido no cubre el total');
    db.pago.push({ id: nuevoId('pago'), pedido_id: x.id, metodo_pago_id: mp.id, monto: x.total, propina, referencia: body.referencia ? String(body.referencia).slice(0, 60) : null, fecha: new Date().toISOString() });
    x.estado = 'pagado'; if (x.mesa_id) porId('mesa', x.mesa_id).estado = 'disponible'; return pedidoCompleto(x.id); });
  ruta('POST', '/pedidos/:id/cancelar', ({ p }) => { usuario(); const x = porId('pedido', p.id); if (!x) throw new Err('Pedido no encontrado', 404);
    if (x.estado !== 'abierto') throw new Err(`El pedido ya está ${x.estado}`, 409); x.estado = 'cancelado'; if (x.mesa_id) porId('mesa', x.mesa_id).estado = 'disponible'; return pedidoCompleto(x.id); });

  // Reservas
  ruta('GET', '/reservas/disponibilidad', ({ q }) => { usuario(); if (!q.fecha || !q.hora) throw new Err('Indica fecha y hora'); return mesasLibres(q.fecha, q.hora, Number(q.personas || 1)); });
  ruta('GET', '/reservas', ({ q }) => { usuario(); let l = db.reserva;
    if (q.fecha) l = l.filter((r) => r.fecha === q.fecha); else { const h = new Date(); h.setDate(h.getDate() + 30); const desde = q.desde || diaISO(new Date()); const hasta = q.hasta || diaISO(h); l = l.filter((r) => r.fecha >= desde && r.fecha <= hasta); }
    if (q.estado) l = l.filter((r) => r.estado === q.estado);
    return l.slice().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).map(reservaCompleta); });
  ruta('POST', '/reservas', ({ body }) => { usuario(); const r = { id: nuevoId('reserva'), ...validarReserva(body), origen: 'personal' }; db.reserva.push(r); return [201, reservaCompleta(r)]; });
  ruta('PUT', '/reservas/:id', ({ p, body }) => { usuario(); const x = porId('reserva', p.id); if (!x) throw new Err('Reserva no encontrada', 404);
    Object.assign(x, validarReserva({ ...x, ...body }, x.id)); return reservaCompleta(x); });
  ruta('DELETE', '/reservas/:id', ({ p }) => { usuario(); const antes = db.reserva.length; db.reserva = db.reserva.filter((r) => r.id !== Number(p.id)); if (antes === db.reserva.length) throw new Err('Reserva no encontrada', 404); return null; });

  // Mesas
  ruta('GET', '/mesas/estado', () => { usuario(); const hoy = diaISO(new Date()); const ahora = new Date().toTimeString().slice(0, 5);
    return db.mesa.slice().sort((a, b) => a.numero - b.numero).map((m) => { const p = db.pedido.find((x) => x.mesa_id === m.id && x.estado === 'abierto');
      const r = db.reserva.filter((x) => x.mesa_id === m.id && x.fecha === hoy && ACTIVAS.includes(x.estado) && x.hora >= ahora).sort((a, b) => a.hora.localeCompare(b.hora))[0];
      return { ...m, pedido_abierto: p ? { id: p.id, total: p.total, fecha: p.fecha } : null, proxima_reserva: r ? { id: r.id, hora: r.hora, cliente: r.cliente_nombre, personas: r.personas } : null }; }); });
  ruta('PATCH', '/mesas/:id/estado', ({ p, body }) => { usuario(); if (!['disponible', 'ocupada', 'reservada', 'fuera_servicio'].includes(body.estado)) throw new Err('Estado inválido');
    const ab = db.pedido.find((x) => x.mesa_id === Number(p.id) && x.estado === 'abierto'); if (ab && body.estado !== 'ocupada') throw new Err(`La mesa tiene el pedido #${ab.id} abierto`, 409);
    const m = porId('mesa', p.id); if (!m) throw new Err('Mesa no encontrada', 404); m.estado = body.estado; return m; });

  // Reportes
  ruta('GET', '/reportes/resumen', () => { usuario(); const ini = new Date(); ini.setHours(0, 0, 0, 0); const pagos = db.pago.filter((g) => new Date(g.fecha) >= ini);
    const ventas = dinero(pagos.reduce((s, g) => s + g.monto, 0));
    return { ventas_hoy: ventas, pedidos_pagados_hoy: pagos.length, ticket_promedio_hoy: pagos.length ? dinero(ventas / pagos.length) : 0,
      pedidos_abiertos: db.pedido.filter((p) => p.estado === 'abierto').length, reservas_hoy: db.reserva.filter((r) => r.fecha === diaISO(ini) && ACTIVAS.includes(r.estado)).length,
      mesas_ocupadas: db.mesa.filter((m) => m.estado === 'ocupada').length, mesas_total: db.mesa.length }; });
  ruta('GET', '/reportes/ventas', ({ q }) => { requiereRol('Cajero'); return repVentas(q); });
  ruta('GET', '/reportes/ocupacion', ({ q }) => { requiereRol('Cajero'); return repOcupacion(q); });
  ruta('GET', '/reportes/productos', ({ q }) => { requiereRol('Cajero'); return repProductos(q); });
  ruta('GET', '/reportes/catalogo', () => { requiereRol('Cajero'); return Object.entries(REP_CAT).map(([clave, r]) => ({ clave, titulo: r.titulo, conFecha: !!(r.fecha || r.fechaDia) })); });
  ruta('GET', '/reportes/catalogo/:clave', ({ p, q }) => { const u = requiereRol('Cajero'); const def = REP_CAT[p.clave]; if (!def) throw new Err('Reporte no encontrado', 404);
    if (['usuarios', 'tipos-usuario'].includes(p.clave) && u.rol !== 'Administrador') throw new Err('Solo el administrador puede ver este reporte', 403);
    const filas = def.filas(rango(q)).slice(0, 5000); const columnas = def.cols.map(([campo, titulo]) => ({ campo, titulo }));
    if (q.formato === 'csv') return ['csv', aCSV(filas, def.cols), `reporte-${p.clave}.csv`];
    return { titulo: def.titulo, columnas, filas }; });

  // ---------- Interceptor de fetch ----------
  const fetchReal = window.fetch.bind(window);
  async function despachar(url, init = {}) {
    const i = url.pathname.indexOf('/api/'); const camino = url.pathname.slice(i + 4); const metodo = (init.method || 'GET').toUpperCase();
    const q = Object.fromEntries(url.searchParams); let body = {};
    try { body = init.body ? JSON.parse(init.body) : {}; } catch { body = {}; }
    await new Promise((r) => setTimeout(r, 60)); // latencia mínima para que la UI se comporte como con servidor
    for (const r of rutas) {
      const m = r.metodo === metodo && camino.match(r.re);
      if (!m) continue;
      try {
        let res = r.fn({ p: m.groups || {}, q, body });
        guardar();
        if (Array.isArray(res) && res[0] === 'csv') return new Response(res[1], { status: 200, headers: { 'Content-Type': 'text/csv; charset=utf-8', 'X-Archivo': res[2] } });
        let status = 200; if (Array.isArray(res) && typeof res[0] === 'number') [status, res] = res;
        if (res === null) return new Response(null, { status: 204 });
        return new Response(JSON.stringify(res), { status, headers: { 'Content-Type': 'application/json' } });
      } catch (e) {
        return new Response(JSON.stringify({ error: e.status ? e.message : 'Error interno de la demo' }), { status: e.status || 500, headers: { 'Content-Type': 'application/json' } });
      }
    }
    return new Response(JSON.stringify({ error: 'Ruta no encontrada' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  }
  window.fetch = (entrada, init) => {
    const url = new URL(typeof entrada === 'string' ? entrada : entrada.url, location.href);
    return url.origin === location.origin && url.pathname.includes('/api/') ? despachar(url, init) : fetchReal(entrada, init);
  };

  // Descargas CSV (enlaces <a href="/api/...">): se generan en el navegador
  document.addEventListener('click', async (e) => {
    const a = e.target.closest && e.target.closest('a[href*="/api/"]'); if (!a) return;
    e.preventDefault();
    const r = await window.fetch(a.getAttribute('href'));
    const blob = await r.blob(); const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob); enlace.download = r.headers.get('X-Archivo') || 'reporte.csv'; enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  });

  // Aviso discreto del modo demo
  document.addEventListener('DOMContentLoaded', () => {
    const aviso = document.createElement('div');
    aviso.setAttribute('role', 'note');
    aviso.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:90;background:#1c2c8c;color:#fff;font:600 12px/1.3 system-ui,sans-serif;padding:7px 10px;border-radius:6px;max-width:min(360px,calc(100vw - 24px));box-shadow:0 6px 18px -8px rgba(0,0,0,.5)';
    aviso.innerHTML = 'Demo sin servidor: los datos se guardan solo en este navegador. <button type="button" style="font:inherit;color:#f6df6e;background:none;border:0;padding:0 0 0 4px;text-decoration:underline;cursor:pointer">Reiniciar datos</button><button type="button" aria-label="Ocultar aviso" data-x style="font:inherit;color:#fff;background:none;border:0;padding:0 0 0 10px;cursor:pointer">✕</button>';
    aviso.querySelector('[data-x]').addEventListener('click', () => aviso.remove());
    aviso.querySelector('button').addEventListener('click', () => { localStorage.removeItem(CLAVE); sessionStorage.removeItem('garage-demo-sesion'); location.reload(); });
    if (document.querySelector('.lateral') && matchMedia('(min-width: 761px)').matches) aviso.style.left = '244px';
    document.body.append(aviso);
  });
})();
