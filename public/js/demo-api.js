// Modo demo para hosting estático (GitHub Pages): simula la API de Garage Café en el navegador.
// Se activa solo en *.github.io o con ?demo en la URL. Los datos viven en localStorage de cada visitante.
// Con el servidor Node (npm start) este archivo no hace nada.
(() => {
  const activar = /\.github\.io$/.test(location.hostname) || new URLSearchParams(location.search).has('demo')
    || sessionStorage.getItem('garage-demo') === '1';
  if (!activar) return;
  sessionStorage.setItem('garage-demo', '1');
  window.GARAGE_DEMO = true;

  const CLAVE = 'garage-cafe-demo-v2'; // v2: esquema normalizado (3FN)
  const pad = (n) => String(n).padStart(2, '0');
  const diaISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const dinero = (n) => Math.round(Number(n || 0) * 100) / 100;
  class Err extends Error { constructor(m, s = 400) { super(m); this.status = s; } }

  // ---------- Tablas (definición compartida: js/catalogos-def.js) — esquema en 3FN ----------
  const { CATALOGOS, UNICOS } = window.GARAGE_CATALOGOS;
  // Catálogos del sistema (iguales a src/catalogos-sistema.js): [id, clave, nombre]
  const SISTEMA = {
    estado_mesa: [[1, 'disponible', 'Disponible'], [2, 'reservada', 'Reservada'], [3, 'fuera_servicio', 'Fuera de servicio']],
    estado_reserva: [[1, 'pendiente', 'Pendiente'], [2, 'confirmada', 'Confirmada'], [3, 'completada', 'Completada'], [4, 'cancelada', 'Cancelada']],
    origen_reserva: [[1, 'personal', 'Personal del café'], [2, 'web', 'Sitio web']],
    tipo_pedido: [[1, 'mesa', 'En mesa'], [2, 'llevar', 'Para llevar']],
    estado_pedido: [[1, 'abierto', 'Abierto'], [2, 'pagado', 'Pagado'], [3, 'cancelado', 'Cancelado']],
  };
  const esDelSistema = (tabla, clave) => (SISTEMA[tabla] || []).some(([, c]) => c === clave);
  // Llaves foráneas: tabla -> [[tabla hija, columna]] (para impedir borrar algo en uso)
  const HIJOS = { tipo_usuario: [['usuario', 'tipo_usuario_id']], usuario: [['pedido', 'usuario_id']], categoria: [['producto', 'categoria_id']],
    producto: [['detalle_pedido', 'producto_id']], metodo_pago: [['pago', 'metodo_pago_id']], mesa: [['pedido', 'mesa_id'], ['reserva', 'mesa_id']],
    ubicacion: [['mesa', 'ubicacion_id']], cliente: [['reserva', 'cliente_id']], estado_mesa: [['mesa', 'estado_mesa_id']],
    estado_reserva: [['reserva', 'estado_reserva_id']], origen_reserva: [['reserva', 'origen_reserva_id']],
    tipo_pedido: [['pedido', 'tipo_pedido_id']], estado_pedido: [['pedido', 'estado_pedido_id']] };

  // ---------- Datos de demostración ----------
  function sembrar() {
    let s = 2026; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const db = {};
    for (const [t, filas] of Object.entries(SISTEMA)) db[t] = filas.map(([id, clave, nombre]) => ({ id, clave, nombre }));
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
    db.ubicacion = [{ id: 1, nombre: 'Interior' }, { id: 2, nombre: 'Terraza' }, { id: 3, nombre: 'Barra' }];
    db.mesa = [2, 2, 4, 4, 4, 6, 2, 4, 4, 6, 8, 2].map((capacidad, i) => ({ id: i + 1, numero: i + 1, capacidad, ubicacion_id: i < 6 ? 1 : i < 10 ? 2 : 3, estado_mesa_id: 1 }));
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
          db.detalle_pedido.push({ id: did++, pedido_id: pid, producto_id: p.id, cantidad, precio_unitario: p.precio });
        }
        db.pedido.push({ id: pid, mesa_id: llevar ? null : 1 + Math.floor(rnd() * 12), usuario_id: 2 + Math.floor(rnd() * 3), fecha: f.toISOString(), tipo_pedido_id: llevar ? 2 : 1, estado_pedido_id: 2, notas: null });
        db.pago.push({ id: gid++, pedido_id: pid, metodo_pago_id: 1 + Math.floor(rnd() * 4), monto: total, propina: Math.round(total * (rnd() < 0.6 ? 0.1 : 0)), referencia: null, fecha: f.toISOString() });
        pid++;
      }
    }
    for (const [mesaId, items] of [[4, [[3, 2], [11, 2]]], [8, [[15, 1], [7, 1]]]]) {
      for (const [prodId, cantidad] of items) db.detalle_pedido.push({ id: did++, pedido_id: pid, producto_id: prodId, cantidad, precio_unitario: db.producto[prodId - 1].precio });
      db.pedido.push({ id: pid++, mesa_id: mesaId, usuario_id: 3, fecha: new Date(hoy.getTime() - 20 * 60000).toISOString(), tipo_pedido_id: 1, estado_pedido_id: 1, notas: null });
    }
    db.cliente = ['Ana López', 'Carlos Ruiz', 'María Pérez', 'Luis Gómez', 'Sofía Díaz', 'Diego Torres', 'Valeria Cruz', 'Jorge Ramos']
      .map((nombre, i) => ({ id: i + 1, nombre, telefono: `55${String(41000000 + i * 1234567).slice(0, 8)}` }));
    let rid = 1;
    for (let dia = -30; dia <= 10; dia++) {
      const d = new Date(hoy); d.setDate(hoy.getDate() + dia);
      for (let k = 0, n = Math.floor(rnd() * 5); k < n; k++) {
        const mesa = db.mesa[Math.floor(rnd() * 12)];
        db.reserva.push({ id: rid++, mesa_id: mesa.id, cliente_id: 1 + Math.floor(rnd() * 8), fecha: diaISO(d), hora: `${pad(9 + Math.floor(rnd() * 10))}:${rnd() < 0.5 ? '00' : '30'}`,
          personas: Math.max(1, Math.min(mesa.capacidad, 1 + Math.floor(rnd() * mesa.capacidad))),
          estado_reserva_id: dia < 0 ? (rnd() < 0.85 ? 3 : 4) : (rnd() < 0.6 ? 2 : 1), origen_reserva_id: 1, notas: null });
      }
    }
    return db;
  }
  let db;
  try { db = JSON.parse(localStorage.getItem(CLAVE)); } catch { db = null; }
  if (!db || !db.estado_pedido) db = sembrar(); // datos de una versión anterior (sin normalizar): se regeneran
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch { /* sin almacenamiento: queda en memoria */ } };
  guardar();
  const nuevoId = (t) => (db[t].reduce((m, x) => Math.max(m, x.id), 0) + 1);
  const porId = (t, id) => db[t].find((x) => x.id === Number(id));
  const idC = (t, clave) => db[t].find((x) => x.clave === clave)?.id;
  const claveDe = (t, id) => porId(t, id)?.clave;

  // ---------- Vistas: lo que antes eran columnas de texto o derivadas ----------
  const totalDe = (pid) => dinero(db.detalle_pedido.filter((d) => d.pedido_id === Number(pid)).reduce((s, d) => s + d.cantidad * d.precio_unitario, 0));
  const vPedido = (p) => ({ ...p, tipo: claveDe('tipo_pedido', p.tipo_pedido_id), tipo_nombre: porId('tipo_pedido', p.tipo_pedido_id)?.nombre,
    estado: claveDe('estado_pedido', p.estado_pedido_id), estado_nombre: porId('estado_pedido', p.estado_pedido_id)?.nombre,
    total: totalDe(p.id), mesa_numero: porId('mesa', p.mesa_id)?.numero ?? null, usuario_nombre: porId('usuario', p.usuario_id)?.nombre });
  const pedidoAbiertoDe = (mesaId) => db.pedido.find((p) => p.mesa_id === mesaId && claveDe('estado_pedido', p.estado_pedido_id) === 'abierto');
  const vMesa = (m) => {
    const manual = porId('estado_mesa', m.estado_mesa_id); const p = pedidoAbiertoDe(m.id);
    return { ...m, ubicacion: porId('ubicacion', m.ubicacion_id)?.nombre ?? null, estado_manual: manual?.clave, estado_manual_nombre: manual?.nombre,
      estado: p && manual?.clave !== 'fuera_servicio' ? 'ocupada' : manual?.clave,
      pedido_abierto: p ? { id: p.id, total: totalDe(p.id), fecha: p.fecha } : null };
  };
  const vReserva = (r) => { const c = porId('cliente', r.cliente_id); const m = porId('mesa', r.mesa_id);
    return { ...r, cliente_nombre: c?.nombre, cliente_telefono: c?.telefono ?? null, estado: claveDe('estado_reserva', r.estado_reserva_id),
      estado_nombre: porId('estado_reserva', r.estado_reserva_id)?.nombre, origen: claveDe('origen_reserva', r.origen_reserva_id),
      origen_nombre: porId('origen_reserva', r.origen_reserva_id)?.nombre, mesa_numero: m?.numero, mesa_capacidad: m?.capacidad,
      mesa_ubicacion: porId('ubicacion', m?.ubicacion_id)?.nombre ?? null }; };
  const mesas = () => db.mesa.slice().sort((a, b) => a.numero - b.numero).map(vMesa);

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
    return { ...vPedido(p),
      detalles: db.detalle_pedido.filter((d) => d.pedido_id === p.id).map((d) => ({ ...d, subtotal: dinero(d.cantidad * d.precio_unitario), producto_nombre: porId('producto', d.producto_id)?.nombre })),
      pagos: db.pago.filter((g) => g.pedido_id === p.id).map((g) => ({ ...g, metodo_nombre: porId('metodo_pago', g.metodo_pago_id)?.nombre })) };
  }
  function prepararItems(items) {
    if (!Array.isArray(items) || !items.length) throw new Err('Agrega al menos un producto');
    const agr = new Map();
    for (const it of items) { const pid = Number(it.producto_id); const c = Number(it.cantidad); if (!Number.isInteger(c) || c < 1 || c > 99) throw new Err('Cantidad inválida'); agr.set(pid, (agr.get(pid) || 0) + c); }
    return [...agr].map(([pid, cantidad]) => {
      const pr = porId('producto', pid); if (!pr) throw new Err(`El producto ${pid} no existe`); if (!pr.disponible) throw new Err(`"${pr.nombre}" no está disponible`);
      return { producto_id: pid, cantidad, precio_unitario: Number(pr.precio) };
    });
  }
  const ponerRenglones = (pedidoId, renglones) => {
    db.detalle_pedido = db.detalle_pedido.filter((d) => d.pedido_id !== pedidoId);
    let id = nuevoId('detalle_pedido'); renglones.forEach((r) => db.detalle_pedido.push({ id: id++, pedido_id: pedidoId, ...r }));
  };

  // ---------- Reservas ----------
  const ACTIVAS = ['pendiente', 'confirmada'];
  function resolverCliente({ cliente_id: id, nombre, telefono }) {
    if (id && !nombre) { if (!porId('cliente', id)) throw new Err('El cliente no existe'); return Number(id); }
    const c = telefono ? db.cliente.find((x) => x.telefono === telefono) : db.cliente.find((x) => x.nombre === nombre && !x.telefono);
    if (c) { c.nombre = nombre; return c.id; }
    const nuevo = { id: nuevoId('cliente'), nombre, telefono: telefono || null }; db.cliente.push(nuevo); return nuevo.id;
  }
  // Acepta claves (estado: 'pendiente') o ids (estado_reserva_id). Devuelve la fila normalizada.
  function validarReserva(b, id) {
    const nombre = b.cliente_nombre != null ? String(b.cliente_nombre).trim() : '';
    const telefono = b.cliente_telefono ? String(b.cliente_telefono).trim().slice(0, 20) : null;
    if (!nombre && !b.cliente_id) throw new Err('El nombre del cliente es obligatorio');
    const er = b.estado_reserva_id ? porId('estado_reserva', b.estado_reserva_id) : db.estado_reserva.find((x) => x.clave === (b.estado || 'pendiente'));
    if (!er) throw new Err('Estado inválido');
    const orr = b.origen_reserva_id ? porId('origen_reserva', b.origen_reserva_id) : db.origen_reserva.find((x) => x.clave === (b.origen || 'personal'));
    if (!orr) throw new Err('Origen inválido');
    const r = { mesa_id: Number(b.mesa_id), fecha: String(b.fecha || '').slice(0, 10), hora: String(b.hora || ''), personas: Number(b.personas),
      estado_reserva_id: er.id, origen_reserva_id: orr.id, notas: b.notas ? String(b.notas).slice(0, 255) : null };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.fecha)) throw new Err('Fecha inválida');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.hora)) throw new Err('Hora inválida (HH:MM)');
    if (aMin(r.hora) < 420 || aMin(r.hora) > 1260) throw new Err('El horario de reservas es de 07:00 a 21:00');
    if (!Number.isInteger(r.personas) || r.personas < 1) throw new Err('Número de personas inválido');
    if (!id && r.fecha < diaISO(new Date())) throw new Err('No se pueden crear reservas en fechas pasadas');
    const mesa = porId('mesa', r.mesa_id); if (!mesa) throw new Err('Selecciona una mesa válida');
    if (claveDe('estado_mesa', mesa.estado_mesa_id) === 'fuera_servicio') throw new Err('La mesa está fuera de servicio');
    if (r.personas > mesa.capacidad) throw new Err(`La mesa ${mesa.numero} es para máximo ${mesa.capacidad} personas`);
    if (ACTIVAS.includes(er.clave)) {
      const choque = db.reserva.find((x) => x.id !== Number(id) && x.mesa_id === r.mesa_id && x.fecha === r.fecha && ACTIVAS.includes(claveDe('estado_reserva', x.estado_reserva_id)) && Math.abs(aMin(x.hora) - aMin(r.hora)) < 90);
      if (choque) throw new Err(`La mesa ${mesa.numero} ya está reservada a las ${choque.hora} por ${porId('cliente', choque.cliente_id)?.nombre}`, 409);
    }
    r.cliente_id = resolverCliente({ cliente_id: b.cliente_id, nombre, telefono });
    return r;
  }
  const mesasLibres = (fecha, hora, personas) => mesas().filter((m) => m.estado_manual !== 'fuera_servicio' && m.capacidad >= personas)
    .sort((a, b) => a.capacidad - b.capacidad || a.numero - b.numero)
    .filter((m) => !db.reserva.some((r) => r.mesa_id === m.id && r.fecha === fecha && ACTIVAS.includes(claveDe('estado_reserva', r.estado_reserva_id)) && Math.abs(aMin(r.hora) - aMin(hora)) < 90));

  // ---------- CRUD genérico ----------
  const CALCULADOS = {
    pedido: (x) => ({ total: totalDe(x.id) }),
    detalle_pedido: (x) => ({ subtotal: dinero(x.cantidad * x.precio_unitario) }),
  };
  function filaCatalogo(cat, x) {
    const o = { ...x, ...(CALCULADOS[cat.tabla]?.(x) || {}) }; delete o.password;
    cat.campos.filter((c) => c.tipo === 'ref').forEach((c) => {
      const r = porId(c.ref, x[c.campo]);
      o[`${c.campo}__etiqueta`] = r?.[c.etiqueta];
      if (SISTEMA[c.ref]) o[`${c.campo}__clave`] = r?.clave;
      if (c.ref === 'ubicacion') o.ubicacion = r?.nombre ?? null;
    });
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
  const reglasSistema = (tabla) => ({
    validar: (f, { id, creando }) => {
      f.clave = String(f.clave || '').trim().toLowerCase().replace(/\s+/g, '_');
      if (!/^[a-z0-9_]+$/.test(f.clave)) throw new Err('La clave solo admite minúsculas, números y guion bajo');
      if (!creando) { const antes = porId(tabla, id); if (esDelSistema(tabla, antes.clave) && antes.clave !== f.clave) throw new Err(`«${antes.clave}» es una clave del sistema y no se puede cambiar (sí puedes cambiar el nombre)`); }
      return f;
    },
    eliminar: (id) => { const f = porId(tabla, id); if (esDelSistema(tabla, f.clave)) throw new Err(`«${f.nombre}» es parte del sistema y no se puede eliminar`, 409);
      if ((HIJOS[tabla] || []).some(([t, col]) => db[t].some((y) => y[col] === id))) throw new Err('No se puede eliminar: el registro está en uso.', 409);
      db[tabla] = db[tabla].filter((y) => y.id !== id); },
    avisoEliminar: 'Los valores del sistema no se pueden eliminar.',
  });
  // Reglas por tabla (las mismas que src/catalogos.js)
  const REGLAS = {
    reservas: { validar: (f, { id }) => validarReserva(f, id) },
    pedidos: {
      validar: (f, { creando }) => { if (claveDe('tipo_pedido', f.tipo_pedido_id) === 'llevar') f.mesa_id = null; else if (!f.mesa_id) throw new Err('Un pedido en mesa necesita mesa');
        if (!f.fecha) { if (creando) f.fecha = new Date().toISOString(); else delete f.fecha; } return f; },
      eliminar: (id) => { db.pago = db.pago.filter((g) => g.pedido_id !== id); db.detalle_pedido = db.detalle_pedido.filter((d) => d.pedido_id !== id); db.pedido = db.pedido.filter((p) => p.id !== id); },
      avisoEliminar: 'Se eliminarán también sus productos y pagos.',
    },
    'detalle-pedido': { validar: (f) => { if (f.precio_unitario == null) f.precio_unitario = Number(porId('producto', f.producto_id).precio); return f; } },
    pagos: { validar: (f, { creando }) => { if (!f.fecha) { if (creando) f.fecha = new Date().toISOString(); else delete f.fecha; } return f; } },
  };
  for (const [clave, def] of Object.entries(CATALOGOS)) if (def.grupo === 'Catálogos del sistema') REGLAS[clave] = reglasSistema(def.tabla);
  function buscarFilas(cat, texto) {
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
  const pagado = (p) => claveDe('estado_pedido', p?.estado_pedido_id) === 'pagado';
  function repVentas(q) {
    const R = rango(q); const pd = Object.fromEntries(listaDias(R.desde, R.hasta).map((d) => [d, { fecha: d, ingresos: 0, pedidos: 0 }]));
    const porMetodo = {}; const porHora = Array.from({ length: 24 }, (_, h) => ({ hora: h, ingresos: 0, pedidos: 0 })); const porTipo = { mesa: 0, llevar: 0 };
    let ingresos = 0; let propinas = 0; let n = 0;
    for (const g of db.pago) {
      const p = porId('pedido', g.pedido_id); if (!pagado(p) || !entre(g.fecha, R)) continue;
      const f = new Date(g.fecha); n++; ingresos += g.monto; propinas += g.propina;
      const d = pd[diaISO(f)]; if (d) { d.ingresos += g.monto; d.pedidos++; }
      const m = porId('metodo_pago', g.metodo_pago_id)?.nombre; porMetodo[m] = (porMetodo[m] || 0) + g.monto;
      porHora[f.getHours()].ingresos += g.monto; porHora[f.getHours()].pedidos++;
      const tipo = claveDe('tipo_pedido', p.tipo_pedido_id); porTipo[tipo] = (porTipo[tipo] || 0) + g.monto;
    }
    return { desde: diaISO(R.desde), hasta: diaISO(R.hasta), totales: { ingresos: dinero(ingresos), propinas: dinero(propinas), pedidos: n, ticket_promedio: n ? dinero(ingresos / n) : 0 },
      por_dia: Object.values(pd).map((d) => ({ ...d, ingresos: dinero(d.ingresos) })),
      por_metodo: Object.entries(porMetodo).map(([metodo, total]) => ({ metodo, total: dinero(total) })).sort((a, b) => b.total - a.total),
      por_hora: porHora.filter((h) => h.pedidos), por_tipo: Object.entries(porTipo).map(([tipo, total]) => ({ tipo, total: dinero(total) })) };
  }
  function repOcupacion(q) {
    const R = rango(q); const dias = listaDias(R.desde, R.hasta);
    const reservas = db.reserva.filter((r) => r.fecha >= diaISO(R.desde) && r.fecha <= diaISO(R.hasta)).map(vReserva);
    const pedidos = db.pedido.filter((p) => p.mesa_id && pagado(p) && entre(p.fecha, R));
    const pd = Object.fromEntries(dias.map((d) => [d, { fecha: d, reservas: 0, personas: 0, pedidos_mesa: 0 }])); const porEstado = {};
    for (const r of reservas) { porEstado[r.estado] = (porEstado[r.estado] || 0) + 1; if (pd[r.fecha] && r.estado !== 'cancelada') { pd[r.fecha].reservas++; pd[r.fecha].personas += r.personas; } }
    for (const p of pedidos) { const d = pd[diaISO(new Date(p.fecha))]; if (d) d.pedidos_mesa++; }
    const porMesa = mesas().map((m) => { const servicios = pedidos.filter((p) => p.mesa_id === m.id).length;
      return { mesa: m.numero, ubicacion: m.ubicacion, capacidad: m.capacidad, servicios, reservas: reservas.filter((r) => r.mesa_id === m.id && r.estado !== 'cancelada').length,
        ocupacion: dinero(Math.min(100, (servicios / (dias.length * 8)) * 100)) }; });
    const porUb = {}; porMesa.forEach((m) => { const u = m.ubicacion || 'Sin ubicación'; porUb[u] = (porUb[u] || 0) + m.servicios; });
    return { desde: diaISO(R.desde), hasta: diaISO(R.hasta),
      totales: { reservas: reservas.length, canceladas: porEstado.cancelada || 0, tasa_cancelacion: reservas.length ? dinero(((porEstado.cancelada || 0) / reservas.length) * 100) : 0,
        servicios_mesa: pedidos.length, ocupacion_promedio: dinero(porMesa.reduce((s, m) => s + m.ocupacion, 0) / (porMesa.length || 1)) },
      por_dia: Object.values(pd), por_estado: Object.entries(porEstado).map(([estado, n]) => ({ estado, n })), por_mesa: porMesa,
      por_ubicacion: Object.entries(porUb).map(([ubicacion, servicios]) => ({ ubicacion, servicios })) };
  }
  function repProductos(q) {
    const R = rango(q); const lim = Math.min(50, Number(q.limite) || 10); const prod = {}; const cats = {};
    for (const d of db.detalle_pedido) {
      const p = porId('pedido', d.pedido_id); if (!pagado(p) || !entre(p.fecha, R)) continue;
      const pr = porId('producto', d.producto_id); const c = porId('categoria', pr?.categoria_id)?.nombre; const sub = d.cantidad * d.precio_unitario;
      const x = (prod[d.producto_id] ||= { id: d.producto_id, nombre: pr?.nombre, categoria: c, cantidad: 0, ingresos: 0 }); x.cantidad += d.cantidad; x.ingresos += sub;
      const y = (cats[c] ||= { categoria: c, cantidad: 0, ingresos: 0 }); y.cantidad += d.cantidad; y.ingresos += sub;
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
      filas: (R) => db.pedido.filter((p) => entre(p.fecha, R)).reverse().map((p) => { const v = vPedido(p); return { id: v.id, fecha: v.fecha, tipo: v.tipo_nombre, estado: v.estado, mesa: v.mesa_numero, atendio: v.usuario_nombre, total: v.total }; }) },
    'detalle-pedido': { titulo: 'Detalle de pedidos', fecha: true, cols: [['id', 'ID'], ['pedido_id', 'Pedido'], ['fecha', 'Fecha'], ['producto', 'Producto'], ['cantidad', 'Cantidad'], ['precio_unitario', 'Precio'], ['subtotal', 'Subtotal']],
      filas: (R) => db.detalle_pedido.map((d) => ({ ...d, subtotal: dinero(d.cantidad * d.precio_unitario), fecha: porId('pedido', d.pedido_id)?.fecha, producto: porId('producto', d.producto_id)?.nombre })).filter((d) => d.fecha && entre(d.fecha, R)).reverse() },
    pagos: { titulo: 'Pagos', fecha: true, cols: [['id', 'ID'], ['pedido_id', 'Pedido'], ['fecha', 'Fecha'], ['metodo', 'Método'], ['monto', 'Monto'], ['propina', 'Propina'], ['referencia', 'Referencia']],
      filas: (R) => db.pago.filter((g) => entre(g.fecha, R)).reverse().map((g) => ({ ...g, metodo: porId('metodo_pago', g.metodo_pago_id)?.nombre })) },
    productos: { titulo: 'Productos', cols: [['id', 'ID'], ['nombre', 'Producto'], ['categoria', 'Categoría'], ['precio', 'Precio'], ['disponible', 'Disponible']],
      filas: () => db.producto.map((p) => ({ ...p, categoria: porId('categoria', p.categoria_id)?.nombre, disponible: siNo(p.disponible) })) },
    categorias: { titulo: 'Categorías', cols: [['id', 'ID'], ['nombre', 'Categoría'], ['descripcion', 'Descripción'], ['activo', 'Activa'], ['productos', 'Productos']],
      filas: () => db.categoria.map((c) => ({ ...c, activo: siNo(c.activo), productos: db.producto.filter((p) => p.categoria_id === c.id).length })) },
    'metodos-pago': { titulo: 'Métodos de pago', cols: [['id', 'ID'], ['nombre', 'Método'], ['activo', 'Activo'], ['pagos', 'Pagos'], ['total', 'Total cobrado']],
      filas: () => db.metodo_pago.map((m) => { const g = db.pago.filter((x) => x.metodo_pago_id === m.id); return { ...m, activo: siNo(m.activo), pagos: g.length, total: dinero(g.reduce((s, x) => s + x.monto, 0)) }; }) },
    mesas: { titulo: 'Mesas', cols: [['numero', 'Mesa'], ['capacidad', 'Capacidad'], ['ubicacion', 'Ubicación'], ['estado', 'Estado']], filas: () => mesas() },
    clientes: { titulo: 'Clientes', cols: [['id', 'ID'], ['nombre', 'Cliente'], ['telefono', 'Teléfono'], ['reservas', 'Reservas']],
      filas: () => db.cliente.map((c) => ({ ...c, reservas: db.reserva.filter((r) => r.cliente_id === c.id).length })).sort((a, b) => a.nombre.localeCompare(b.nombre)) },
    reservas: { titulo: 'Reservas', fechaDia: true, cols: [['id', 'ID'], ['fecha', 'Fecha'], ['hora', 'Hora'], ['cliente_nombre', 'Cliente'], ['cliente_telefono', 'Teléfono'], ['mesa', 'Mesa'], ['personas', 'Personas'], ['estado', 'Estado']],
      filas: (R) => db.reserva.filter((r) => r.fecha >= diaISO(R.desde) && r.fecha <= diaISO(R.hasta)).sort((a, b) => (b.fecha + a.hora).localeCompare(a.fecha + b.hora)).map((r) => ({ ...vReserva(r), mesa: porId('mesa', r.mesa_id)?.numero })) },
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
  ruta('GET', '/publico/mesas', () => mesas().map((m) => ({ numero: m.numero, capacidad: m.capacidad, ubicacion: m.ubicacion, libre: m.estado === 'disponible', fuera: m.estado === 'fuera_servicio' })));
  ruta('GET', '/publico/disponibilidad', ({ q }) => { const l = mesasLibres(q.fecha, q.hora, Number(q.personas || 2)); return { disponibles: l.length, zonas: [...new Set(l.map((m) => m.ubicacion).filter(Boolean))] }; });
  ruta('POST', '/publico/reservas', ({ body: b }) => {
    const personas = Number(b.personas); if (!Number.isInteger(personas) || personas < 1 || personas > 12) throw new Err('Indica cuántas personas vienen (1 a 12)');
    const tel = String(b.cliente_telefono || '').replace(/[^\d+ ]/g, '').trim(); if (tel.replace(/\D/g, '').length < 8) throw new Err('Escribe un teléfono para confirmarte la reserva');
    const libres = mesasLibres(String(b.fecha), String(b.hora || '00:00'), personas); if (!libres.length) throw new Err('No hay mesa para ese horario. Prueba media hora antes o después.', 409);
    const mesa = libres.find((m) => b.zona && m.ubicacion === b.zona) || libres[0];
    const r = { id: nuevoId('reserva'), ...validarReserva({ mesa_id: mesa.id, cliente_nombre: b.cliente_nombre, cliente_telefono: tel, fecha: b.fecha, hora: b.hora, personas, estado: 'pendiente', origen: 'web', notas: b.notas }) };
    db.reserva.push(r);
    return [201, { folio: r.id, fecha: r.fecha, hora: r.hora, personas: r.personas, mesa: mesa.numero, zona: mesa.ubicacion, nombre: String(b.cliente_nombre).trim() }];
  });

  // CRUD genérico de las 17 tablas
  const cargarCat = (clave, escribe) => { const cat = CATALOGOS[clave]; if (!cat) throw new Err('Tabla no encontrada', 404);
    const u = usuario(); if (!puede(u, escribe ? cat.escritura : [...cat.lectura, ...cat.escritura])) throw new Err('No tienes permiso para esta acción', 403);
    return { ...cat, ...(REGLAS[clave] || {}) }; };
  ruta('GET', '/catalogos', () => { const u = usuario(); return Object.entries(CATALOGOS).filter(([, c]) => puede(u, [...c.lectura, ...c.escritura]))
    .map(([clave, c]) => ({ clave, titulo: c.titulo, singular: c.singular, grupo: c.grupo, campos: c.campos, editable: puede(u, c.escritura), avisoEliminar: REGLAS[clave]?.avisoEliminar || null })); });
  ruta('GET', '/catalogos/:cat', ({ p, q }) => { const cat = cargarCat(p.cat); const filas = buscarFilas(cat, q.q);
    if (q.pagina === undefined) return filas;
    const limite = Math.min(200, Math.max(1, Number(q.limite) || 25)); const pagina = Math.max(1, Number(q.pagina) || 1);
    return { filas: filas.slice((pagina - 1) * limite, pagina * limite), total: filas.length, pagina, limite }; });
  ruta('GET', '/catalogos/:cat/:id', ({ p }) => { const cat = cargarCat(p.cat); const x = porId(cat.tabla, p.id); if (!x) throw new Err('No encontrado', 404); return filaCatalogo(cat, x); });
  ruta('POST', '/catalogos/:cat', ({ p, body }) => { const cat = cargarCat(p.cat, true); let f = validarCatalogo(cat, body, true);
    if (cat.validar) f = cat.validar(f, { creando: true }); const x = { id: nuevoId(cat.tabla), ...f }; db[cat.tabla].push(x);
    return [201, filaCatalogo(cat, x)]; });
  ruta('PUT', '/catalogos/:cat/:id', ({ p, body }) => { const cat = cargarCat(p.cat, true); const x = porId(cat.tabla, p.id); if (!x) throw new Err('No encontrado', 404);
    let f = validarCatalogo(cat, body, false, p.id); if (cat.validar) f = cat.validar({ ...x, ...f }, { creando: false, id: x.id });
    if (cat.tabla === 'usuario' && x.id === usuario().id && f.activo === false) throw new Err('No puedes desactivar tu propio usuario');
    delete f.id; Object.assign(x, f); return filaCatalogo(cat, x); });
  ruta('DELETE', '/catalogos/:cat/:id', ({ p }) => { const cat = cargarCat(p.cat, true); const id = Number(p.id);
    if (!porId(cat.tabla, id)) throw new Err('No encontrado', 404);
    if (cat.tabla === 'usuario' && id === usuario().id) throw new Err('No puedes eliminar tu propio usuario');
    if (cat.eliminar) cat.eliminar(id);
    else {
      if ((HIJOS[cat.tabla] || []).some(([t, col]) => db[t].some((y) => y[col] === id))) throw new Err('No se puede eliminar: el registro está en uso. Desactívalo o elimina primero lo que depende de él.', 409);
      db[cat.tabla] = db[cat.tabla].filter((y) => y.id !== id);
    }
    return null; });

  // Pedidos
  const pedidoAbierto = (id) => { const x = porId('pedido', id); if (!x) throw new Err('Pedido no encontrado', 404); return x; };
  ruta('GET', '/pedidos', ({ q }) => { usuario(); let l = db.pedido.slice().reverse().map(vPedido); if (q.estado) l = l.filter((p) => p.estado === q.estado);
    if (q.estado !== 'abierto') { const R = rango(q, 7); l = l.filter((p) => entre(p.fecha, R)); }
    return l.slice(0, 500); });
  ruta('GET', '/pedidos/:id', ({ p }) => { usuario(); const x = pedidoCompleto(p.id); if (!x) throw new Err('Pedido no encontrado', 404); return x; });
  ruta('POST', '/pedidos', ({ body }) => { const u = usuario(); const tipo = body.tipo || 'mesa'; if (!['mesa', 'llevar'].includes(tipo)) throw new Err('Tipo de pedido inválido');
    const mesaId = tipo === 'mesa' ? Number(body.mesa_id) : null;
    if (tipo === 'mesa') { const m = porId('mesa', mesaId); if (!m) throw new Err('Selecciona una mesa válida'); if (claveDe('estado_mesa', m.estado_mesa_id) === 'fuera_servicio') throw new Err('La mesa está fuera de servicio');
      const ab = pedidoAbiertoDe(mesaId); if (ab) throw new Err(`La mesa ${m.numero} ya tiene el pedido #${ab.id} abierto`, 409); }
    const renglones = prepararItems(body.items); const id = nuevoId('pedido');
    db.pedido.push({ id, mesa_id: mesaId, usuario_id: u.id, fecha: new Date().toISOString(), tipo_pedido_id: idC('tipo_pedido', tipo), estado_pedido_id: idC('estado_pedido', 'abierto'), notas: body.notas ? String(body.notas).slice(0, 255) : null });
    ponerRenglones(id, renglones); return [201, pedidoCompleto(id)]; });
  ruta('PUT', '/pedidos/:id/items', ({ p, body }) => { usuario(); const x = pedidoAbierto(p.id);
    if (claveDe('estado_pedido', x.estado_pedido_id) !== 'abierto') throw new Err('Solo se pueden modificar pedidos abiertos', 409);
    ponerRenglones(x.id, prepararItems(body.items)); return pedidoCompleto(x.id); });
  ruta('POST', '/pedidos/:id/pagar', ({ p, body }) => { requiereRol('Cajero'); const x = pedidoAbierto(p.id);
    if (claveDe('estado_pedido', x.estado_pedido_id) !== 'abierto') throw new Err(`El pedido ya está ${porId('estado_pedido', x.estado_pedido_id).nombre.toLowerCase()}`, 409);
    const mp = porId('metodo_pago', body.metodo_pago_id); if (!mp || !mp.activo) throw new Err('Selecciona un método de pago válido');
    const propina = dinero(body.propina || 0); if (propina < 0) throw new Err('La propina no puede ser negativa'); const total = totalDe(x.id);
    if (mp.nombre.toLowerCase() === 'efectivo' && body.recibido != null && Number(body.recibido) < total + propina) throw new Err('El efectivo recibido no cubre el total');
    db.pago.push({ id: nuevoId('pago'), pedido_id: x.id, metodo_pago_id: mp.id, monto: total, propina, referencia: body.referencia ? String(body.referencia).slice(0, 60) : null, fecha: new Date().toISOString() });
    x.estado_pedido_id = idC('estado_pedido', 'pagado'); return pedidoCompleto(x.id); });
  ruta('POST', '/pedidos/:id/cancelar', ({ p }) => { usuario(); const x = pedidoAbierto(p.id);
    if (claveDe('estado_pedido', x.estado_pedido_id) !== 'abierto') throw new Err(`El pedido ya está ${porId('estado_pedido', x.estado_pedido_id).nombre.toLowerCase()}`, 409);
    x.estado_pedido_id = idC('estado_pedido', 'cancelado'); return pedidoCompleto(x.id); });

  // Reservas
  ruta('GET', '/reservas/disponibilidad', ({ q }) => { usuario(); if (!q.fecha || !q.hora) throw new Err('Indica fecha y hora'); return mesasLibres(q.fecha, q.hora, Number(q.personas || 1)); });
  ruta('GET', '/reservas', ({ q }) => { usuario(); let l = db.reserva;
    if (q.fecha) l = l.filter((r) => r.fecha === q.fecha); else { const h = new Date(); h.setDate(h.getDate() + 30); const desde = q.desde || diaISO(new Date()); const hasta = q.hasta || diaISO(h); l = l.filter((r) => r.fecha >= desde && r.fecha <= hasta); }
    l = l.map(vReserva); if (q.estado) l = l.filter((r) => r.estado === q.estado);
    return l.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)); });
  ruta('POST', '/reservas', ({ body }) => { usuario(); const r = { id: nuevoId('reserva'), ...validarReserva({ ...body, origen: 'personal' }) }; db.reserva.push(r); return [201, vReserva(r)]; });
  ruta('PUT', '/reservas/:id', ({ p, body }) => { usuario(); const x = porId('reserva', p.id); if (!x) throw new Err('Reserva no encontrada', 404);
    const base = { ...vReserva(x), estado_reserva_id: undefined };
    const cuerpo = { ...base, ...body }; if (body.cliente_nombre === undefined && body.cliente_telefono === undefined) cuerpo.cliente_nombre = undefined;
    Object.assign(x, validarReserva(cuerpo, x.id)); return vReserva(x); });
  ruta('DELETE', '/reservas/:id', ({ p }) => { usuario(); const antes = db.reserva.length; db.reserva = db.reserva.filter((r) => r.id !== Number(p.id)); if (antes === db.reserva.length) throw new Err('Reserva no encontrada', 404); return null; });

  // Mesas
  ruta('GET', '/mesas/estado', () => { usuario(); const hoy = diaISO(new Date()); const ahora = new Date().toTimeString().slice(0, 5);
    return mesas().map((m) => { const r = db.reserva.map(vReserva).filter((x) => x.mesa_id === m.id && x.fecha === hoy && ACTIVAS.includes(x.estado) && x.hora >= ahora).sort((a, b) => a.hora.localeCompare(b.hora))[0];
      return { ...m, proxima_reserva: r ? { id: r.id, hora: r.hora, cliente: r.cliente_nombre, personas: r.personas } : null }; }); });
  ruta('PATCH', '/mesas/:id/estado', ({ p, body }) => { usuario(); const em = db.estado_mesa.find((x) => x.clave === String(body.estado || '')); if (!em) throw new Err('Estado inválido');
    const m = porId('mesa', p.id); if (!m) throw new Err('Mesa no encontrada', 404);
    const ab = pedidoAbiertoDe(m.id); if (ab && em.clave === 'fuera_servicio') throw new Err(`La mesa tiene el pedido #${ab.id} abierto`, 409);
    m.estado_mesa_id = em.id; return vMesa(m); });

  // Reportes
  ruta('GET', '/reportes/resumen', () => { usuario(); const ini = new Date(); ini.setHours(0, 0, 0, 0); const pagos = db.pago.filter((g) => new Date(g.fecha) >= ini);
    const ventas = dinero(pagos.reduce((s, g) => s + g.monto, 0)); const ms = mesas();
    return { ventas_hoy: ventas, pedidos_pagados_hoy: pagos.length, ticket_promedio_hoy: pagos.length ? dinero(ventas / pagos.length) : 0,
      pedidos_abiertos: db.pedido.filter((p) => claveDe('estado_pedido', p.estado_pedido_id) === 'abierto').length,
      reservas_hoy: db.reserva.filter((r) => r.fecha === diaISO(ini) && ACTIVAS.includes(claveDe('estado_reserva', r.estado_reserva_id))).length,
      mesas_ocupadas: ms.filter((m) => m.estado === 'ocupada').length, mesas_total: ms.length }; });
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
