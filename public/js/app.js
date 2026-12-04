// Garage Café — interfaz web (SPA sin dependencias, salvo Chart.js para gráficas)

// ---------- Utilidades ----------
const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const $$m = (n) => moneda.format(Number(n || 0));
const fechaHora = (v) => (v ? new Date(v).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : '');
const pad = (n) => String(n).padStart(2, '0');
const diaISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const haceDias = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return diaISO(d); };
const fechaLarga = (iso) => { const t = new Date(`${iso}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
// Sello de estado: el color sale de la clave fija; el texto, del nombre del catálogo si se tiene
const etiqueta = (clave, nombre) => `<span class="etiqueta e-${esc(clave)}">${esc(nombre ?? String(clave).replace('_', ' '))}</span>`;

async function api(ruta, opciones = {}) {
  const r = await fetch(`/api${ruta}`, {
    method: opciones.method || 'GET',
    headers: opciones.body ? { 'Content-Type': 'application/json' } : {},
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
    credentials: 'same-origin',
  });
  if (r.status === 401 && ruta !== '/login') { mostrarLogin(); throw new Error('Sesión expirada'); }
  if (r.status === 204) return null;
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(datos.error || `Error ${r.status}`);
  return datos;
}

function avisar(texto, tipo = 'ok') {
  const el = document.createElement('div');
  el.className = `aviso ${tipo === 'error' ? 'aviso--error' : ''}`;
  el.textContent = texto;
  $('#avisos').append(el);
  setTimeout(() => el.remove(), 3800);
}

// Modal genérico. Devuelve el elemento raíz para enlazar eventos.
const modal = {
  abrir(titulo, cuerpo, pie = '') {
    $('#modal-cuerpo').innerHTML = `
      <div class="modal__cab"><h2>${esc(titulo)}</h2><button class="btn btn--fantasma btn--icono" data-cerrar aria-label="Cerrar">${ico('cerrar')}</button></div>
      <div class="modal__cuerpo">${cuerpo}</div>${pie ? `<div class="modal__pie">${pie}</div>` : ''}`;
    $('#modal').showModal();
    $$('[data-cerrar]', $('#modal')).forEach((b) => b.addEventListener('click', () => modal.cerrar()));
    return $('#modal');
  },
  cerrar() { $('#modal').close(); },
};

function confirmar(titulo, mensaje, textoBoton = 'Confirmar', peligro = true) {
  return new Promise((resolve) => {
    const m = modal.abrir(titulo, `<p>${esc(mensaje)}</p>`,
      `<button class="btn" data-cerrar>Volver</button><button class="btn ${peligro ? 'btn--peligro' : 'btn--primario'}" id="btn-si">${esc(textoBoton)}</button>`);
    let ok = false;
    $('#btn-si', m).addEventListener('click', () => { ok = true; modal.cerrar(); });
    m.addEventListener('close', () => resolve(ok), { once: true });
  });
}

// ---------- Iconos (SVG de trazo, un solo grosor) ----------
const TRAZOS = {
  tablero: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  pos: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h3"/>',
  pedidos: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  mesas: '<rect x="3" y="7" width="18" height="5" rx="1"/><path d="M6 12v8M18 12v8M9 4h6"/>',
  reservas: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 14h3"/>',
  reportes: '<path d="M3 3v18h18"/><path d="M7 15v2M11 10v7M15 12v5M19 6v11"/>',
  catalogo: '<path d="M4 4h12l4 4v12H4z"/><path d="M8 11h8M8 15h6"/>',
  registro: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  imprimir: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="1"/><path d="M7 14h10v7H7z"/>',
  descargar: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  actualizar: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
};
const ico = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;
const folio = (n) => `Nº ${String(n).padStart(6, '0')}`;

// ---------- Estado y navegación ----------
const estado = { usuario: null, catalogos: [], graficas: [] };
const esAdmin = () => estado.usuario?.rol === 'Administrador';
const puedeCobrar = () => ['Administrador', 'Cajero'].includes(estado.usuario?.rol);

const VISTAS = {
  tablero: { titulo: 'Tablero', icono: 'tablero', render: vistaTablero },
  pos: { titulo: 'Punto de venta', icono: 'pos', render: vistaPOS },
  pedidos: { titulo: 'Pedidos', icono: 'pedidos', render: vistaPedidos },
  mesas: { titulo: 'Mesas', icono: 'mesas', render: vistaMesas },
  reservas: { titulo: 'Reservas', icono: 'reservas', render: vistaReservas },
  reportes: { titulo: 'Reportes y gráficos', icono: 'reportes', render: vistaReportes, visible: puedeCobrar },
  catalogo: { titulo: 'Catálogos', render: vistaCatalogo, oculto: true },
};

function construirMenu() {
  const ruta = location.hash.slice(2) || 'tablero';
  const enlaces = Object.entries(VISTAS).filter(([, v]) => !v.oculto && (!v.visible || v.visible()))
    .map(([k, v]) => `<a href="#/${k}" class="${ruta.split('/')[0] === k ? 'activo' : ''}">${ico(v.icono)}<span>${v.titulo}</span></a>`);
  const grupos = {};
  estado.catalogos.forEach((c) => { (grupos[c.grupo || 'Catálogos'] ||= []).push(`<a href="#/catalogo/${c.clave}" class="${ruta === `catalogo/${c.clave}` ? 'activo' : ''}">${ico(c.grupo === 'Registros' ? 'registro' : 'catalogo')}<span>${esc(c.titulo)}</span></a>`); });
  $('#menu').innerHTML = `<div class="menu__grupo">Operación</div>${enlaces.join('')}`
    + Object.entries(grupos).map(([g, ls]) => `<div class="menu__grupo">${g === 'Registros' ? 'Registros (tablas)' : g}</div>${ls.join('')}`).join('');
}

async function navegar() {
  if (!estado.usuario) return;
  const [vista, ...params] = (location.hash.slice(2) || 'tablero').split('/');
  const def = VISTAS[vista] && (!VISTAS[vista].visible || VISTAS[vista].visible()) ? VISTAS[vista] : VISTAS.tablero;
  estado.graficas.forEach((g) => g.destroy()); estado.graficas = [];
  menuMovil(false);
  if ($('#modal').open) modal.cerrar();
  $('#titulo-vista').textContent = def.titulo;
  $('#acciones-vista').innerHTML = '';
  $('#contenido').innerHTML = '<p class="muted">Cargando…</p>';
  construirMenu();
  try { await def.render($('#contenido'), ...params); } catch (e) {
    $('#contenido').innerHTML = `<div class="tarjeta"><p class="error">${esc(e.message)}</p></div>`;
  }
}

function acciones(html) { $('#acciones-vista').innerHTML = html; return $('#acciones-vista'); }

// ---------- Sesión ----------
function mostrarLogin() {
  estado.usuario = null;
  $('#vista-app').hidden = true; $('#vista-login').hidden = false;
}

async function iniciarApp(usuario) {
  estado.usuario = usuario;
  estado.catalogos = await api('/catalogos');
  $('#usuario-actual').innerHTML = `<strong>${esc(usuario.nombre)}</strong><small>${esc(usuario.rol)} · ${esc(usuario.email)}</small>`;
  $('#vista-login').hidden = true; $('#vista-app').hidden = false;
  navegar();
}

$('#form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  $('#login-error').textContent = '';
  try { iniciarApp(await api('/login', { method: 'POST', body: Object.fromEntries(f) })); } catch (err) { $('#login-error').textContent = err.message; }
});
$('#btn-salir').addEventListener('click', async () => { await api('/logout', { method: 'POST' }); location.hash = ''; mostrarLogin(); });
$('#btn-menu').innerHTML = ico('menu');
function menuMovil(abrir) {
  $('#lateral').classList.toggle('abierto', abrir);
  $('#velo').hidden = !abrir;
  $('#btn-menu').setAttribute('aria-expanded', String(abrir));
}
$('#btn-menu').addEventListener('click', () => menuMovil(!$('#lateral').classList.contains('abierto')));
$('#velo').addEventListener('click', () => menuMovil(false));
window.addEventListener('hashchange', navegar);

// ---------- Tablero ----------
async function vistaTablero(raiz) {
  const [r, mesas, abiertos, reservas] = await Promise.all([
    api('/reportes/resumen'), api('/mesas/estado'), api('/pedidos?estado=abierto'), api(`/reservas?fecha=${diaISO()}`),
  ]);
  acciones(`<a class="btn btn--primario" href="#/pos">${ico('mas')} Nuevo pedido</a>`);
  raiz.innerHTML = `
    <div class="cifras">
      ${kpi('Ventas de hoy', $$m(r.ventas_hoy))}${kpi('Pedidos cobrados hoy', r.pedidos_pagados_hoy)}
      ${kpi('Ticket promedio', $$m(r.ticket_promedio_hoy))}${kpi('Pedidos abiertos', r.pedidos_abiertos)}
      ${kpi('Mesas ocupadas', `${r.mesas_ocupadas} / ${r.mesas_total}`)}${kpi('Reservas de hoy', r.reservas_hoy)}
    </div>
    <div class="rejilla rejilla--2">
      <section class="tarjeta"><div class="tarjeta__cab"><h2>Pedidos abiertos</h2><a href="#/pedidos" class="pequeno">Ver todos</a></div>
        ${abiertos.length ? tablaPedidos(abiertos.slice(0, 8), true) : '<p class="vacio">No hay pedidos abiertos</p>'}</section>
      <section class="tarjeta"><div class="tarjeta__cab"><h2>Reservas de hoy</h2><a href="#/reservas" class="pequeno">Ver agenda</a></div>
        ${reservas.length ? `<div class="tabla-env"><table><thead><tr><th>Hora</th><th>Cliente</th><th>Mesa</th><th class="num">Pers.</th><th>Estado</th></tr></thead><tbody>
        ${reservas.map((x) => `<tr><td>${esc(x.hora)}</td><td>${esc(x.cliente_nombre)}</td><td>${x.mesa_numero}</td><td class="num">${x.personas}</td><td>${etiqueta(x.estado)}</td></tr>`).join('')}
        </tbody></table></div>` : '<p class="vacio">Sin reservas para hoy</p>'}</section>
    </div>
    <section class="tarjeta"><div class="tarjeta__cab"><h2>Mesas</h2>${leyendaMesas()}</div><div class="mesas">${mesas.map(tarjetaMesa).join('')}</div></section>`;
  enlazarPedidos(raiz);
  enlazarMesas(raiz, mesas);
}
const kpi = (t, v) => `<div class="cifra"><span class="cifra__etiqueta">${t}</span><span class="cifra__valor">${v}</span></div>`;

// ---------- Punto de venta ----------
async function vistaPOS(raiz, pedidoId) {
  const [productos, categorias, mesas, existente] = await Promise.all([
    api('/catalogos/productos'), api('/catalogos/categorias'), api('/mesas/estado'),
    pedidoId ? api(`/pedidos/${pedidoId}`) : null,
  ]);
  if (existente && existente.estado !== 'abierto') throw new Error(`El pedido #${existente.id} ya está ${existente.estado}`);
  const ticket = new Map(); // producto_id -> cantidad
  existente?.detalles.forEach((d) => ticket.set(d.producto_id, d.cantidad));
  const precioDe = Object.fromEntries(productos.map((p) => [p.id, p]));
  let tipo = existente?.tipo || 'mesa';
  let mesaSel = existente?.mesa_id || Number(sessionStorage.getItem('mesa-pos')) || '';
  sessionStorage.removeItem('mesa-pos');
  let filtroCat = 0; let busqueda = '';
  const disponibles = productos.filter((p) => p.disponible);
  $('#titulo-vista').textContent = existente ? `Editar pedido #${existente.id}` : 'Punto de venta';

  raiz.innerHTML = `
    <div class="pos">
      <section class="tarjeta">
        <div class="tarjeta__cab"><input id="buscar" type="search" placeholder="Buscar producto…" style="max-width:260px"></div>
        <div class="pestanas" id="cats"></div>
        <div class="productos" id="productos" style="margin-top:14px"></div>
      </section>
      <div class="ticket-pila"><aside class="ticket" aria-label="Comanda">
        <div class="ticket__cab"><h2>${existente ? 'Editar comanda' : 'Comanda nueva'}</h2><span class="folio">${existente ? folio(existente.id) : 'Nº ——'}</span></div>
        <div class="segmentado" id="tipo" ${existente ? 'hidden' : ''}><button data-t="mesa">En mesa</button><button data-t="llevar">Para llevar</button></div>
        <label id="lbl-mesa" ${existente ? 'hidden' : ''}>Mesa<select id="mesa"><option value="">Selecciona…</option>
          ${mesas.map((m) => `<option value="${m.id}" ${m.pedido_abierto || m.estado === 'fuera_servicio' ? 'disabled' : ''}>Mesa ${m.numero} · ${m.capacidad} pers. · ${esc(m.ubicacion || '')}${m.pedido_abierto ? ' (ocupada)' : ''}</option>`).join('')}
        </select></label>
        ${existente ? `<p class="muted pequeno">${existente.tipo === 'mesa' ? `Mesa ${existente.mesa_numero}` : 'Para llevar'} · ${fechaHora(existente.fecha)}</p>` : ''}
        <div class="ticket__items" id="items"></div>
        <label>Notas<input id="notas" maxlength="255" placeholder="Sin azúcar, leche de avena…" value="${esc(existente?.notas || '')}" ${existente ? 'disabled' : ''}></label>
        <div class="total"><span>Total</span><span id="total">$0.00</span></div>
        <button class="btn btn--primario btn--bloque" id="enviar">${existente ? 'Guardar cambios' : 'Enviar pedido'}</button>
        ${existente ? '<a class="btn btn--bloque" href="#/pedidos">Volver</a>' : ''}
      </aside></div>
    </div>
    <div class="pos__barra"><span><small data-barra-n></small><br><strong data-barra-total>$0.00</strong></span><a class="btn" href="#" data-ver-comanda>Ver comanda</a></div>`;

  const pintarCats = () => {
    $('#cats').innerHTML = [{ id: 0, nombre: 'Todo' }, ...categorias.filter((c) => c.activo)]
      .map((c) => `<button data-c="${c.id}" class="${filtroCat === c.id ? 'activo' : ''}">${esc(c.nombre)}</button>`).join('');
  };
  const pintarProductos = () => {
    const lista = disponibles.filter((p) => (!filtroCat || p.categoria_id === filtroCat) && p.nombre.toLowerCase().includes(busqueda));
    $('#productos').innerHTML = lista.length ? lista.map((p) => `<button class="producto ${ticket.has(p.id) ? 'en-ticket' : ''}" data-p="${p.id}"><strong>${esc(p.nombre)}</strong><small>${esc(p.categoria_id__etiqueta)}</small><span>${$$m(p.precio)}</span>${ticket.has(p.id) ? `<em class="cuenta">×${ticket.get(p.id)}</em>` : ''}</button>`).join('')
      : '<p class="vacio">Sin productos</p>';
  };
  const pintarTicket = () => {
    $$('#tipo button').forEach((b) => b.classList.toggle('activo', b.dataset.t === tipo));
    if (!existente) $('#lbl-mesa').hidden = tipo !== 'mesa';
    $('#mesa').value = mesaSel;
    let total = 0;
    $('#items').innerHTML = [...ticket].map(([id, cant]) => {
      const p = precioDe[id]; const sub = Number(p.precio) * cant; total += sub;
      return `<div class="ticket__item"><span>${esc(p.nombre)}</span>
        <span class="cantidad"><button data-menos="${id}" aria-label="Quitar uno">−</button><span>${cant}</span><button data-mas="${id}" aria-label="Agregar uno">+</button></span>
        <span class="num" style="min-width:72px;text-align:right">${$$m(sub)}</span></div>`;
    }).join('') || '<p class="vacio">Toca un producto para agregarlo</p>';
    $('#total').textContent = $$m(total);
    const piezas = [...ticket.values()].reduce((a, b) => a + b, 0);
    raiz.querySelector('[data-barra-total]').textContent = $$m(total);
    raiz.querySelector('[data-barra-n]').textContent = piezas ? `${piezas} ${piezas === 1 ? 'producto' : 'productos'}` : 'Comanda vacía';
    $('#enviar').disabled = ticket.size === 0;
  };
  pintarCats(); pintarProductos(); pintarTicket();

  $('#cats').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { filtroCat = Number(b.dataset.c); pintarCats(); pintarProductos(); } });
  $('#buscar').addEventListener('input', (e) => { busqueda = e.target.value.trim().toLowerCase(); pintarProductos(); });
  $('#productos').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { const id = Number(b.dataset.p); ticket.set(id, (ticket.get(id) || 0) + 1); pintarTicket(); pintarProductos(); } });
  $('#items').addEventListener('click', (e) => {
    const mas = e.target.closest('[data-mas]'); const menos = e.target.closest('[data-menos]');
    if (mas) { const id = Number(mas.dataset.mas); ticket.set(id, ticket.get(id) + 1); }
    if (menos) { const id = Number(menos.dataset.menos); const n = ticket.get(id) - 1; if (n <= 0) ticket.delete(id); else ticket.set(id, n); }
    pintarTicket(); pintarProductos();
  });
  raiz.querySelector('[data-ver-comanda]').addEventListener('click', (e) => { e.preventDefault(); raiz.querySelector('.ticket').scrollIntoView({ behavior: 'smooth' }); });
  $('#tipo').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { tipo = b.dataset.t; pintarTicket(); } });
  $('#mesa').addEventListener('change', (e) => { mesaSel = e.target.value; });
  $('#enviar').addEventListener('click', async () => {
    const items = [...ticket].map(([producto_id, cantidad]) => ({ producto_id, cantidad }));
    $('#enviar').disabled = true;
    try {
      let p;
      if (existente) p = await api(`/pedidos/${existente.id}/items`, { method: 'PUT', body: { items } });
      else p = await api('/pedidos', { method: 'POST', body: { tipo, mesa_id: mesaSel || null, items, notas: $('#notas').value } });
      avisar(existente ? 'Comanda actualizada' : `Comanda ${folio(p.id)} enviada`);
      if (puedeCobrar() && !existente && tipo === 'llevar') { location.hash = '#/pedidos'; setTimeout(() => modalCobro(p), 300); }
      else location.hash = '#/pedidos';
    } catch (e) { avisar(e.message, 'error'); $('#enviar').disabled = false; }
  });
}

// ---------- Pedidos ----------
// compacto: para el tablero (solo hora y sin «Atendió») para que el total nunca se corte
const hora = (v) => new Date(v).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
function tablaPedidos(lista, compacto = false) {
  return `<div class="tabla-env"><table class="t-pedidos ${compacto ? 't-compacta' : ''}"><thead><tr><th>Folio</th><th>${compacto ? 'Hora' : 'Fecha'}</th><th>Mesa</th>${compacto ? '' : '<th>Atendió</th>'}<th>Estado</th><th class="num">Total</th></tr></thead><tbody>
    ${lista.map((p) => `<tr class="clic" data-pedido="${p.id}"><td class="c-folio"><span class="folio">${folio(p.id)}</span></td><td class="c-fecha nowrap">${compacto ? hora(p.fecha) : fechaHora(p.fecha)}</td><td class="c-mesa nowrap">${p.tipo === 'llevar' ? 'Para llevar' : `Mesa ${p.mesa_numero}`}</td>
      ${compacto ? '' : `<td class="c-quien">${esc(p.usuario_nombre)}</td>`}<td class="c-estado">${etiqueta(p.estado)}</td><td class="num c-total">${$$m(p.total)}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function enlazarPedidos(raiz, alCambiar = navegar) {
  raiz.addEventListener('click', (e) => { const tr = e.target.closest('[data-pedido]'); if (tr) modalPedido(Number(tr.dataset.pedido), alCambiar); });
}

async function vistaPedidos(raiz) {
  let pestana = 'abierto'; let desde = haceDias(6); let hasta = diaISO();
  acciones(`<a class="btn btn--primario" href="#/pos">${ico('mas')} Nuevo pedido</a>`);
  raiz.innerHTML = `<section class="tarjeta">
    <div class="pestanas" id="pest"><button data-p="abierto">Abiertos</button><button data-p="historial">Historial</button></div>
    <div class="filtros" id="filtros" style="margin:14px 0" hidden>
      <label>Desde<input type="date" id="desde"></label><label>Hasta<input type="date" id="hasta"></label>
      <label>Estado<select id="est"><option value="">Todos</option><option value="pagado">Pagado</option><option value="cancelado">Cancelado</option><option value="abierto">Abierto</option></select></label>
    </div>
    <div id="lista" style="margin-top:14px"></div></section>`;
  $('#desde').value = desde; $('#hasta').value = hasta;
  const cargar = async () => {
    $$('#pest button').forEach((b) => b.classList.toggle('activo', b.dataset.p === pestana));
    $('#filtros').hidden = pestana === 'abierto';
    const est = pestana === 'abierto' ? 'abierto' : $('#est').value;
    const q = new URLSearchParams({ ...(est && { estado: est }), ...(pestana !== 'abierto' && { desde, hasta }) });
    const conEstado = await api(`/pedidos?${q}`);
    $('#lista').innerHTML = conEstado.length ? tablaPedidos(conEstado)
      + (pestana !== 'abierto' ? `<p class="muted pequeno" style="margin-top:10px">${conEstado.length} pedidos · ${$$m(conEstado.filter((p) => p.estado === 'pagado').reduce((s, p) => s + p.total, 0))} cobrados</p>` : '')
      : `<p class="vacio">${pestana === 'abierto' ? 'No hay pedidos abiertos' : 'Sin pedidos en este rango'}</p>`;
  };
  $('#pest').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { pestana = b.dataset.p; cargar(); } });
  $('#filtros').addEventListener('change', () => { desde = $('#desde').value; hasta = $('#hasta').value; cargar().catch((e) => avisar(e.message, 'error')); });
  enlazarPedidos($('#lista'), cargar);
  await cargar();
}

async function modalPedido(id, alCambiar = navegar) {
  const p = await api(`/pedidos/${id}`);
  const abierto = p.estado === 'abierto';
  const m = modal.abrir(`Comanda ${folio(p.id)}`, `
    ${p.estado !== 'abierto' ? `<span class="sello-grande ${p.estado === 'pagado' && estado.recienPagado === p.id ? 'cae' : ''}" aria-hidden="true">${p.estado === 'pagado' ? 'PAGADO' : 'CANCELADO'}</span>` : ''}
    <div class="filtros" style="justify-content:space-between"><span>${p.tipo === 'llevar' ? 'Para llevar' : `Mesa ${p.mesa_numero}`} · ${fechaHora(p.fecha)}</span>${etiqueta(p.estado)}</div>
    <p class="muted pequeno" style="margin:0">Atendió: ${esc(p.usuario_nombre)}${p.notas ? ` · Notas: ${esc(p.notas)}` : ''}</p>
    <table><thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Subtotal</th></tr></thead><tbody>
      ${p.detalles.map((d) => `<tr><td>${esc(d.producto_nombre)}</td><td class="num">${d.cantidad}</td><td class="num">${$$m(d.precio_unitario)}</td><td class="num">${$$m(d.subtotal)}</td></tr>`).join('')}
    </tbody></table>
    <div class="total"><span>Total</span><span>${$$m(p.total)}</span></div>
    ${p.pagos.map((pg) => `<p class="muted pequeno" style="margin:0">Pagado con ${esc(pg.metodo_nombre)} el ${fechaHora(pg.fecha)}${pg.propina ? ` · propina ${$$m(pg.propina)}` : ''}${pg.referencia ? ` · ref. ${esc(pg.referencia)}` : ''}</p>`).join('')}`,
  `${abierto ? '<button class="btn btn--peligro" id="m-cancelar">Cancelar pedido</button><a class="btn" id="m-editar" href="#/pos/' + p.id + '">Editar productos</a>' : ''}
   <button class="btn" id="m-imprimir">Imprimir ticket</button>
   ${abierto && puedeCobrar() ? '<button class="btn btn--primario" id="m-cobrar">Cobrar</button>' : ''}`);
  $('#m-editar', m)?.addEventListener('click', () => modal.cerrar());
  $('#m-imprimir', m).addEventListener('click', () => imprimirTicket(p));
  $('#m-cobrar', m)?.addEventListener('click', () => { modal.cerrar(); modalCobro(p, alCambiar); });
  $('#m-cancelar', m)?.addEventListener('click', async () => {
    modal.cerrar();
    if (!(await confirmar('Cancelar pedido', `¿Cancelar el pedido #${p.id}? La mesa quedará libre.`, 'Cancelar pedido'))) return;
    try { await api(`/pedidos/${p.id}/cancelar`, { method: 'POST' }); avisar('Pedido cancelado'); alCambiar(); } catch (e) { avisar(e.message, 'error'); }
  });
}

async function modalCobro(p, alCambiar = navegar) {
  const metodos = (await api('/catalogos/metodos-pago')).filter((x) => x.activo);
  const m = modal.abrir(`Cobrar ${folio(p.id)}`, `
    <div class="total" style="border:none;padding:0"><span>Total</span><span>${$$m(p.total)}</span></div>
    <label>Método de pago<select id="c-metodo">${metodos.map((x) => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select></label>
    <div class="form-2">
      <label>Propina<input id="c-propina" type="number" min="0" step="0.5" value="0"></label>
      <label id="c-lbl-recibido">Efectivo recibido<input id="c-recibido" type="number" min="0" step="0.5"></label>
    </div>
    <div class="filtros"><button class="btn btn--chico" data-prop="0">Sin propina</button><button class="btn btn--chico" data-prop="10">10%</button><button class="btn btn--chico" data-prop="15">15%</button></div>
    <label id="c-lbl-ref">Referencia / autorización<input id="c-ref" maxlength="60"></label>
    <p class="kpi__valor" id="c-cambio" style="font-size:1.1rem"></p>
    <p class="error" id="c-error"></p>`,
  '<button class="btn" data-cerrar>Volver</button><button class="btn btn--primario" id="c-ok">Registrar pago</button>');
  const efectivo = () => metodos.find((x) => String(x.id) === $('#c-metodo', m).value)?.nombre.toLowerCase() === 'efectivo';
  const actualizar = () => {
    $('#c-lbl-recibido', m).hidden = !efectivo(); $('#c-lbl-ref', m).hidden = efectivo();
    const total = p.total + Number($('#c-propina', m).value || 0);
    const rec = Number($('#c-recibido', m).value || 0);
    $('#c-cambio', m).textContent = efectivo() && rec ? (rec >= total ? `Cambio: ${$$m(rec - total)}` : `Faltan ${$$m(total - rec)}`) : `A cobrar: ${$$m(total)}`;
  };
  m.addEventListener('input', actualizar); m.addEventListener('change', actualizar);
  $$('[data-prop]', m).forEach((b) => b.addEventListener('click', () => { $('#c-propina', m).value = Math.round(p.total * Number(b.dataset.prop)) / 100; actualizar(); }));
  actualizar();
  $('#c-ok', m).addEventListener('click', async () => {
    try {
      const pagado = await api(`/pedidos/${p.id}/pagar`, { method: 'POST', body: {
        metodo_pago_id: Number($('#c-metodo', m).value), propina: Number($('#c-propina', m).value || 0),
        recibido: efectivo() && $('#c-recibido', m).value ? Number($('#c-recibido', m).value) : null, referencia: $('#c-ref', m).value } });
      modal.cerrar(); avisar(`Comanda ${folio(p.id)} cobrada`); alCambiar();
      estado.recienPagado = p.id; modalPedido(p.id, alCambiar).finally(() => { estado.recienPagado = null; });
    } catch (e) { $('#c-error', m).textContent = e.message; }
  });
}

function imprimirTicket(p) {
  const w = window.open('', '_blank', 'width=360,height=600');
  if (!w) return avisar('Permite las ventanas emergentes para imprimir', 'error');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Ticket #${p.id}</title><style>
    body{font:13px/1.4 ui-monospace,monospace;padding:12px;width:280px}h1{font-size:16px;text-align:center;margin:0}
    p{margin:2px 0;text-align:center}table{width:100%;border-collapse:collapse;margin:8px 0}td{padding:2px 0}td:last-child{text-align:right}
    .t{border-top:1px dashed #000;font-weight:bold;font-size:15px}</style></head><body>
    <h1>GARAGE CAFÉ</h1><p>Ticket ${folio(p.id)} · ${fechaHora(p.fecha)}</p><p>${p.tipo === 'llevar' ? 'Para llevar' : `Mesa ${p.mesa_numero}`} · Atendió ${esc(p.usuario_nombre)}</p>
    <table>${p.detalles.map((d) => `<tr><td>${d.cantidad} × ${esc(d.producto_nombre)}</td><td>${$$m(d.subtotal)}</td></tr>`).join('')}
    <tr class="t"><td>TOTAL</td><td>${$$m(p.total)}</td></tr>
    ${p.pagos.map((pg) => `<tr><td>${esc(pg.metodo_nombre)}</td><td>${$$m(pg.monto)}</td></tr>${pg.propina ? `<tr><td>Propina</td><td>${$$m(pg.propina)}</td></tr>` : ''}`).join('')}</table>
    <p>¡Gracias por tu visita!</p><script>window.print()<\/script></body></html>`);
  w.document.close();
}

// ---------- Mesas ----------
const leyendaMesas = () => `<div class="leyenda">${['disponible', 'ocupada', 'reservada', 'fuera_servicio'].map(etiqueta).join('')}</div>`;
function tarjetaMesa(m) {
  return `<button class="mesa mesa--${m.estado}" data-mesa="${m.id}">
    <span class="mesa__fila"><span class="mesa__num">${m.numero}</span>${etiqueta(m.estado)}</span>
    <span class="muted pequeno">${m.capacidad} personas · ${esc(m.ubicacion || '')}</span>
    ${m.pedido_abierto ? `<span class="pequeno">${folio(m.pedido_abierto.id)} · <strong>${$$m(m.pedido_abierto.total)}</strong></span>` : ''}
    ${m.proxima_reserva ? `<span class="pequeno">Reserva ${esc(m.proxima_reserva.hora)} · ${esc(m.proxima_reserva.cliente)} (${m.proxima_reserva.personas})</span>` : ''}
  </button>`;
}
function enlazarMesas(raiz, mesas) {
  raiz.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-mesa]'); if (!b) return;
    const m = mesas.find((x) => x.id === Number(b.dataset.mesa));
    if (m.pedido_abierto) return modalPedido(m.pedido_abierto.id);
    const estados = await api('/catalogos/estados-mesa').catch(() => [{ clave: m.estado_manual, nombre: m.estado_manual_nombre }]);
    const mm = modal.abrir(`Mesa ${m.numero}`, `<p class="muted">${m.capacidad} personas · ${esc(m.ubicacion || '')} · ${etiqueta(m.estado)}</p>
      <label>Cambiar estado<select id="m-estado">${estados.map((s) => `<option ${s.clave === m.estado_manual ? 'selected' : ''} value="${esc(s.clave)}">${esc(s.nombre)}</option>`).join('')}</select>
      <small class="ayuda">«Ocupada» se marca sola mientras la mesa tiene un pedido abierto.</small></label>`,
    '<button class="btn" id="m-guardar">Guardar estado</button><button class="btn btn--primario" id="m-pedido">Nuevo pedido en esta mesa</button>');
    $('#m-pedido', mm).disabled = m.estado === 'fuera_servicio';
    $('#m-pedido', mm).addEventListener('click', () => { sessionStorage.setItem('mesa-pos', m.id); modal.cerrar(); location.hash = '#/pos'; });
    $('#m-guardar', mm).addEventListener('click', async () => {
      try { await api(`/mesas/${m.id}/estado`, { method: 'PATCH', body: { estado: $('#m-estado', mm).value } }); modal.cerrar(); avisar('Estado actualizado'); navegar(); } catch (err) { avisar(err.message, 'error'); }
    });
  });
}
async function vistaMesas(raiz) {
  const mesas = await api('/mesas/estado');
  acciones(`<button class="btn" id="refrescar">${ico('actualizar')} Actualizar</button>`).querySelector('#refrescar').addEventListener('click', navegar);
  const ubic = [...new Set(mesas.map((m) => m.ubicacion || 'Sin ubicación'))];
  raiz.innerHTML = `<div class="tarjeta">${leyendaMesas()}</div>${ubic.map((u) => `<section class="tarjeta"><div class="tarjeta__cab"><h2>${esc(u)}</h2>
    <span class="muted pequeno">${mesas.filter((m) => (m.ubicacion || 'Sin ubicación') === u && m.estado === 'disponible').length} disponibles</span></div>
    <div class="mesas">${mesas.filter((m) => (m.ubicacion || 'Sin ubicación') === u).map(tarjetaMesa).join('')}</div></section>`).join('')}`;
  enlazarMesas(raiz, mesas);
}

// ---------- Reservas ----------
async function vistaReservas(raiz) {
  let fecha = diaISO();
  acciones(`<button class="btn btn--primario" id="nueva">${ico('mas')} Nueva reserva</button>`).querySelector('#nueva').addEventListener('click', () => modalReserva(null, fecha, cargar));
  raiz.innerHTML = `<section class="tarjeta">
    <div class="filtros"><button class="btn" id="ant" aria-label="Día anterior">‹</button><label style="min-width:180px">Fecha<input type="date" id="fecha"></label>
      <button class="btn" id="sig" aria-label="Día siguiente">›</button><button class="btn" id="hoy">Hoy</button><h2 id="fecha-larga" style="margin-left:8px"></h2></div>
    <div id="lista" style="margin-top:16px"></div></section>
    <section class="tarjeta"><div class="tarjeta__cab"><h2>Próximos 14 días</h2></div><div id="proximas"></div></section>`;
  const mover = (n) => { const d = new Date(`${fecha}T12:00:00`); d.setDate(d.getDate() + n); fecha = diaISO(d); cargar(); };
  $('#ant').addEventListener('click', () => mover(-1)); $('#sig').addEventListener('click', () => mover(1));
  $('#hoy').addEventListener('click', () => { fecha = diaISO(); cargar(); });
  $('#fecha').addEventListener('change', (e) => { if (e.target.value) { fecha = e.target.value; cargar(); } });

  async function cargar() {
    $('#fecha').value = fecha; $('#fecha-larga').textContent = fechaLarga(fecha);
    const hasta = new Date(); hasta.setDate(hasta.getDate() + 14);
    const [lista, prox] = await Promise.all([api(`/reservas?fecha=${fecha}`), api(`/reservas?desde=${diaISO()}&hasta=${diaISO(hasta)}`)]);
    $('#lista').innerHTML = lista.length ? `<div class="tabla-env"><table class="apilable"><thead><tr><th>Hora</th><th>Cliente</th><th>Teléfono</th><th>Mesa</th><th class="num">Pers.</th><th>Estado</th><th></th></tr></thead><tbody>
      ${lista.map((r) => `<tr><td><strong>${esc(r.hora)}</strong></td><td>${esc(r.cliente_nombre)}${r.origen === 'web' ? ' <span class="etiqueta e-web" title="Reservada desde el sitio público">web</span>' : ''}${r.notas ? `<br><small class="muted">${esc(r.notas)}</small>` : ''}</td><td>${esc(r.cliente_telefono || '')}</td>
        <td>${r.mesa_numero} <small class="muted">${esc(r.mesa_ubicacion || '')}</small></td><td class="num">${r.personas}<span class="sufijo-movil"> pers.</span></td><td>${etiqueta(r.estado)}</td>
        <td class="acciones">${r.estado === 'pendiente' ? `<button class="btn btn--chico" data-acc="confirmada" data-id="${r.id}">Confirmar</button>` : ''}
          ${['pendiente', 'confirmada'].includes(r.estado) ? `<button class="btn btn--chico" data-acc="completada" data-id="${r.id}">Llegó</button><button class="btn btn--chico btn--peligro" data-acc="cancelada" data-id="${r.id}">Cancelar</button>` : ''}
          <button class="btn btn--chico" data-editar="${r.id}">Editar</button></td></tr>`).join('')}</tbody></table></div>`
      : '<p class="vacio">No hay reservas para este día</p>';
    const porDia = {};
    prox.filter((r) => r.estado !== 'cancelada').forEach((r) => { (porDia[r.fecha] ||= []).push(r); });
    $('#proximas').innerHTML = Object.keys(porDia).length ? `<div class="tabla-env"><table><thead><tr><th>Día</th><th class="num">Reservas</th><th class="num">Personas</th><th></th></tr></thead><tbody>
      ${Object.entries(porDia).map(([d, rs]) => `<tr class="clic" data-dia="${d}"><td>${fechaLarga(d)}</td><td class="num">${rs.length}</td><td class="num">${rs.reduce((s, r) => s + r.personas, 0)}</td><td class="acciones">›</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="vacio">Sin reservas próximas</p>';
    $('#lista').onclick = async (e) => {
      const acc = e.target.closest('[data-acc]'); const ed = e.target.closest('[data-editar]');
      if (ed) return modalReserva(lista.find((r) => r.id === Number(ed.dataset.editar)), fecha, cargar);
      if (!acc) return;
      if (acc.dataset.acc === 'cancelada' && !(await confirmar('Cancelar reserva', '¿Seguro que deseas cancelar esta reserva?', 'Cancelar reserva'))) return;
      try { await api(`/reservas/${acc.dataset.id}`, { method: 'PUT', body: { estado: acc.dataset.acc } }); avisar('Reserva actualizada'); cargar(); } catch (err) { avisar(err.message, 'error'); }
    };
    $('#proximas').onclick = (e) => { const tr = e.target.closest('[data-dia]'); if (tr) { fecha = tr.dataset.dia; cargar(); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
  }
  await cargar();
}

async function modalReserva(r, fechaDefecto, alGuardar) {
  const [mesas, estadosR] = await Promise.all([api('/catalogos/mesas'), api('/catalogos/estados-reserva')]);
  const m = modal.abrir(r ? `Editar reserva ${folio(r.id)}` : 'Nueva reserva', `
    <form id="f-res" class="form-2">
      <label style="grid-column:1/-1">Cliente<input name="cliente_nombre" required maxlength="100" value="${esc(r?.cliente_nombre || '')}"></label>
      <label>Teléfono<input name="cliente_telefono" type="tel" maxlength="20" value="${esc(r?.cliente_telefono || '')}"></label>
      <label>Personas<input name="personas" type="number" min="1" max="20" required value="${r?.personas || 2}"></label>
      <label>Fecha<input name="fecha" type="date" required min="${r ? '' : diaISO()}" value="${r?.fecha || (fechaDefecto < diaISO() ? diaISO() : fechaDefecto)}"></label>
      <label>Hora<input name="hora" type="time" required min="07:00" max="21:00" step="900" value="${r?.hora || '13:00'}"></label>
      <label style="grid-column:1/-1">Mesa<select name="mesa_id" required></select><small class="muted" id="disp"></small></label>
      ${r ? `<label>Estado<select name="estado">${estadosR.map((s) => `<option ${s.clave === r.estado ? 'selected' : ''} value="${esc(s.clave)}">${esc(s.nombre)}</option>`).join('')}</select></label>` : ''}
      <label style="grid-column:1/-1">Notas<input name="notas" maxlength="255" value="${esc(r?.notas || '')}" placeholder="Cumpleaños, silla para bebé…"></label>
    </form><p class="error" id="r-error"></p>`,
  `${r ? '<button class="btn btn--peligro" id="r-borrar" style="margin-right:auto">Eliminar</button>' : ''}<button class="btn" data-cerrar>Volver</button><button class="btn btn--primario" id="r-ok">Guardar</button>`);
  const f = $('#f-res', m);
  async function disponibilidad() {
    const datos = Object.fromEntries(new FormData(f));
    if (!datos.fecha || !datos.hora) return;
    const libres = await api(`/reservas/disponibilidad?fecha=${datos.fecha}&hora=${datos.hora}&personas=${datos.personas || 1}`);
    const actual = r?.mesa_id && datos.fecha === r.fecha ? r.mesa_id : null;
    const ids = new Set(libres.map((x) => x.id)); if (actual) ids.add(actual);
    const previo = f.mesa_id.value || actual;
    f.mesa_id.innerHTML = mesas.filter((x) => ids.has(x.id)).map((x) => `<option value="${x.id}">Mesa ${x.numero} · ${x.capacidad} pers. · ${esc(x.ubicacion_id__etiqueta || '')}</option>`).join('')
      || '<option value="">Sin mesas disponibles</option>';
    if (previo && ids.has(Number(previo))) f.mesa_id.value = previo;
    $('#disp', m).textContent = `${ids.size} mesa(s) disponibles para ${datos.personas} persona(s) a las ${datos.hora}`;
  }
  ['fecha', 'hora', 'personas'].forEach((n) => f[n].addEventListener('change', () => disponibilidad().catch(() => {})));
  await disponibilidad().catch((e) => { $('#r-error', m).textContent = e.message; });
  $('#r-ok', m).addEventListener('click', async () => {
    if (!f.reportValidity()) return;
    try {
      await api(r ? `/reservas/${r.id}` : '/reservas', { method: r ? 'PUT' : 'POST', body: Object.fromEntries(new FormData(f)) });
      modal.cerrar(); avisar(r ? 'Reserva actualizada' : 'Reserva creada'); alGuardar();
    } catch (e) { $('#r-error', m).textContent = e.message; }
  });
  $('#r-borrar', m)?.addEventListener('click', async () => {
    modal.cerrar();
    if (!(await confirmar('Eliminar reserva', `¿Eliminar definitivamente la reserva de ${r.cliente_nombre}?`, 'Eliminar'))) return;
    try { await api(`/reservas/${r.id}`, { method: 'DELETE' }); avisar('Reserva eliminada'); alGuardar(); } catch (e) { avisar(e.message, 'error'); }
  });
}

// ---------- Reportes y gráficos ----------
const colores = () => {
  const s = getComputedStyle(document.documentElement);
  return { texto: s.getPropertyValue('--muted').trim(), borde: s.getPropertyValue('--borde').trim(),
    serie: matchMedia('(prefers-color-scheme: dark)').matches
      ? ['#f6df6e', '#9fb0ff', '#ff8796', '#6fd39a', '#f4cfd3', '#c9d2ee', '#e3a84a', '#7d8cff']
      : ['#1c2c8c', '#d9a400', '#c41230', '#5a66a8', '#17713f', '#e58fa0', '#8a5a00', '#9aa5d6'] };
};
function grafica(canvas, tipo, etiquetas, conjuntos, extra = {}) {
  const c = colores();
  Chart.defaults.color = c.texto; Chart.defaults.borderColor = c.borde; Chart.defaults.font.family = 'system-ui, sans-serif';
  const g = new Chart(canvas, {
    type: tipo,
    data: { labels: etiquetas, datasets: conjuntos.map((d, i) => ({ backgroundColor: tipo === 'doughnut' ? c.serie : c.serie[i], borderColor: tipo === 'doughnut' ? 'transparent' : c.serie[i], borderRadius: tipo === 'bar' ? 6 : 0, tension: .3, pointRadius: 0, ...d })) },
    options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: conjuntos.length > 1 || tipo === 'doughnut', position: 'bottom' } }, ...extra },
  });
  estado.graficas.push(g); return g;
}
const ejeMoneda = { ticks: { callback: (v) => $$m(v).replace('.00', '') } };

async function vistaReportes(raiz, pestanaInicial = 'ventas') {
  let pestana = pestanaInicial; let desde = haceDias(29); let hasta = diaISO();
  const catalogo = await api('/reportes/catalogo');
  acciones(`<button class="btn" id="imprimir">${ico('imprimir')} Imprimir</button>`).querySelector('#imprimir').addEventListener('click', () => window.print());
  raiz.innerHTML = `<div class="tarjeta no-imprimir"><div class="pestanas" id="pest">
      <button data-p="ventas">Ventas e ingresos</button><button data-p="ocupacion">Ocupación y reservas</button>
      <button data-p="productos">Productos más vendidos</button><button data-p="catalogo">Reportes por catálogo</button></div>
    <div class="filtros" style="margin-top:14px">
      <label>Desde<input type="date" id="desde"></label><label>Hasta<input type="date" id="hasta"></label>
      <button class="btn btn--chico" data-rango="6">7 días</button><button class="btn btn--chico" data-rango="29">30 días</button><button class="btn btn--chico" data-rango="89">90 días</button>
      <label id="lbl-cat" hidden>Catálogo<select id="cat">${catalogo.filter((c) => esAdmin() || !['usuarios', 'tipos-usuario'].includes(c.clave)).map((c) => `<option value="${c.clave}">${esc(c.titulo)}</option>`).join('')}</select></label>
    </div></div><div id="rep" class="rejilla"></div>`;
  $('#desde').value = desde; $('#hasta').value = hasta;
  const cargar = async () => {
    $$('#pest button').forEach((b) => b.classList.toggle('activo', b.dataset.p === pestana));
    $('#lbl-cat').hidden = pestana !== 'catalogo';
    estado.graficas.forEach((g) => g.destroy()); estado.graficas = [];
    const q = `desde=${desde}&hasta=${hasta}`;
    try { await ({ ventas: repVentas, ocupacion: repOcupacion, productos: repProductos, catalogo: repCatalogo })[pestana]($('#rep'), q); } catch (e) { $('#rep').innerHTML = `<div class="tarjeta error">${esc(e.message)}</div>`; }
  };
  $('#pest').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { pestana = b.dataset.p; cargar(); } });
  $$('[data-rango]').forEach((b) => b.addEventListener('click', () => { desde = haceDias(Number(b.dataset.rango)); hasta = diaISO(); $('#desde').value = desde; $('#hasta').value = hasta; cargar(); }));
  $('#desde').addEventListener('change', (e) => { desde = e.target.value; cargar(); });
  $('#hasta').addEventListener('change', (e) => { hasta = e.target.value; cargar(); });
  $('#cat').addEventListener('change', cargar);
  await cargar();
}

async function repVentas(raiz, q) {
  const r = await api(`/reportes/ventas?${q}`);
  raiz.innerHTML = `<div class="cifras">${kpi('Ingresos', $$m(r.totales.ingresos))}${kpi('Pedidos cobrados', r.totales.pedidos)}${kpi('Ticket promedio', $$m(r.totales.ticket_promedio))}${kpi('Propinas', $$m(r.totales.propinas))}</div>
    <section class="tarjeta"><div class="tarjeta__cab"><h2>Ingresos por día</h2><span class="muted pequeno">${r.desde} a ${r.hasta}</span></div><div class="grafica grafica--alta"><canvas id="g1"></canvas></div></section>
    <div class="rejilla rejilla--2">
      <section class="tarjeta"><h2>Ingresos por método de pago</h2><div class="grafica"><canvas id="g2"></canvas></div></section>
      <section class="tarjeta"><h2>Pedidos por hora del día</h2><div class="grafica"><canvas id="g3"></canvas></div></section>
    </div>
    <section class="tarjeta"><div class="tarjeta__cab"><h2>Detalle diario</h2></div><div class="tabla-env"><table><thead><tr><th>Fecha</th><th class="num">Pedidos</th><th class="num">Ingresos</th><th class="num">Ticket prom.</th></tr></thead><tbody>
      ${r.por_dia.slice().reverse().map((d) => `<tr><td>${d.fecha}</td><td class="num">${d.pedidos}</td><td class="num">${$$m(d.ingresos)}</td><td class="num">${$$m(d.pedidos ? d.ingresos / d.pedidos : 0)}</td></tr>`).join('')}
    </tbody></table></div></section>`;
  grafica($('#g1'), 'bar', r.por_dia.map((d) => d.fecha.slice(5)), [{ label: 'Ingresos', data: r.por_dia.map((d) => d.ingresos) }], { scales: { y: ejeMoneda } });
  grafica($('#g2'), 'doughnut', r.por_metodo.map((x) => x.metodo), [{ data: r.por_metodo.map((x) => x.total) }]);
  grafica($('#g3'), 'line', r.por_hora.map((h) => `${h.hora}:00`), [{ label: 'Pedidos', data: r.por_hora.map((h) => h.pedidos), fill: true, backgroundColor: colores().serie[1] + '33', borderColor: colores().serie[1] }]);
}

async function repOcupacion(raiz, q) {
  const r = await api(`/reportes/ocupacion?${q}`);
  raiz.innerHTML = `<div class="cifras">${kpi('Reservas', r.totales.reservas)}${kpi('Tasa de cancelación', `${r.totales.tasa_cancelacion}%`)}${kpi('Servicios en mesa', r.totales.servicios_mesa)}${kpi('Ocupación promedio', `${r.totales.ocupacion_promedio}%`)}</div>
    <section class="tarjeta"><h2>Reservas y servicios en mesa por día</h2><div class="grafica grafica--alta"><canvas id="g1"></canvas></div></section>
    <div class="rejilla rejilla--2">
      <section class="tarjeta"><h2>Ocupación por mesa (%)</h2><div class="grafica"><canvas id="g2"></canvas></div></section>
      <section class="tarjeta"><h2>Reservas por estado</h2><div class="grafica"><canvas id="g3"></canvas></div></section>
    </div>
    <section class="tarjeta"><h2 style="margin-bottom:12px">Detalle por mesa</h2><div class="tabla-env"><table><thead><tr><th>Mesa</th><th>Ubicación</th><th class="num">Capacidad</th><th class="num">Servicios</th><th class="num">Reservas</th><th class="num">Ocupación</th></tr></thead><tbody>
      ${r.por_mesa.map((m) => `<tr><td>${m.mesa}</td><td>${esc(m.ubicacion || '')}</td><td class="num">${m.capacidad}</td><td class="num">${m.servicios}</td><td class="num">${m.reservas}</td><td class="num">${m.ocupacion}%</td></tr>`).join('')}
    </tbody></table></div></section>`;
  grafica($('#g1'), 'bar', r.por_dia.map((d) => d.fecha.slice(5)), [{ label: 'Servicios en mesa', data: r.por_dia.map((d) => d.pedidos_mesa) }, { label: 'Reservas', data: r.por_dia.map((d) => d.reservas) }]);
  grafica($('#g2'), 'bar', r.por_mesa.map((m) => `Mesa ${m.mesa}`), [{ label: 'Ocupación %', data: r.por_mesa.map((m) => m.ocupacion) }], { indexAxis: 'y', scales: { x: { max: 100 } } });
  grafica($('#g3'), 'doughnut', r.por_estado.map((x) => x.estado), [{ data: r.por_estado.map((x) => x.n) }]);
}

async function repProductos(raiz, q) {
  const r = await api(`/reportes/productos?${q}&limite=10`);
  raiz.innerHTML = `<div class="cifras">${kpi('Unidades vendidas', r.totales.unidades)}${kpi('Productos vendidos', r.totales.productos_distintos)}${kpi('Más vendido', esc(r.top[0]?.nombre || '—'))}${kpi('Sin ventas', r.sin_ventas.length)}</div>
    <div class="rejilla rejilla--2">
      <section class="tarjeta"><h2>Top 10 por unidades</h2><div class="grafica grafica--alta"><canvas id="g1"></canvas></div></section>
      <section class="tarjeta"><h2>Ingresos por categoría</h2><div class="grafica grafica--alta"><canvas id="g2"></canvas></div></section>
    </div>
    <section class="tarjeta"><h2 style="margin-bottom:12px">Ranking</h2><div class="tabla-env"><table><thead><tr><th>#</th><th>Producto</th><th>Categoría</th><th class="num">Unidades</th><th class="num">Ingresos</th></tr></thead><tbody>
      ${r.top.map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.nombre)}</td><td>${esc(p.categoria)}</td><td class="num">${p.cantidad}</td><td class="num">${$$m(p.ingresos)}</td></tr>`).join('')}
    </tbody></table></div>
    ${r.menos_vendidos.length ? `<p class="muted pequeno" style="margin-top:12px">Menos vendidos: ${r.menos_vendidos.map((p) => `${esc(p.nombre)} (${p.cantidad})`).join(', ')}</p>` : ''}
    ${r.sin_ventas.length ? `<p class="muted pequeno">Sin ventas en el periodo: ${r.sin_ventas.map((p) => esc(p.nombre)).join(', ')}</p>` : ''}</section>`;
  grafica($('#g1'), 'bar', r.top.map((p) => p.nombre), [{ label: 'Unidades', data: r.top.map((p) => p.cantidad) }], { indexAxis: 'y' });
  grafica($('#g2'), 'doughnut', r.por_categoria.map((c) => c.categoria), [{ data: r.por_categoria.map((c) => c.ingresos) }]);
}

async function repCatalogo(raiz, q) {
  const clave = $('#cat').value;
  const r = await api(`/reportes/catalogo/${clave}?${q}`);
  const fmt = (c, v) => (['total', 'monto', 'propina', 'precio', 'precio_unitario', 'subtotal'].includes(c) ? $$m(v) : c === 'fecha' && String(v).includes('T') ? fechaHora(v) : c === 'estado' ? etiqueta(v) : esc(v ?? ''));
  const numerica = (c) => ['total', 'monto', 'propina', 'precio', 'precio_unitario', 'subtotal', 'cantidad', 'personas', 'usuarios', 'productos', 'pagos'].includes(c);
  raiz.innerHTML = `<section class="tarjeta"><div class="tarjeta__cab"><h2>Reporte de ${esc(r.titulo)}</h2>
    <div class="filtros no-imprimir"><span class="muted pequeno">${r.filas.length} registros</span><a class="btn btn--chico" href="/api/reportes/catalogo/${clave}?${q}&formato=csv">${ico('descargar')} Exportar CSV</a></div></div>
    ${r.filas.length ? `<div class="tabla-env"><table><thead><tr>${r.columnas.map((c) => `<th class="${numerica(c.campo) ? 'num' : ''}">${esc(c.titulo)}</th>`).join('')}</tr></thead><tbody>
    ${r.filas.slice(0, 1000).map((f) => `<tr>${r.columnas.map((c) => `<td class="${numerica(c.campo) ? 'num' : ''}">${fmt(c.campo, f[c.campo])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${r.filas.length > 1000 ? '<p class="muted pequeno">Mostrando 1000 registros. Exporta a CSV para ver todos.</p>' : ''}` : '<p class="vacio">Sin registros</p>'}</section>`;
}

// ---------- Catálogos (CRUD genérico) ----------

// ---------- Administrar tablas (CRUD genérico con búsqueda y paginación) ----------
const aLocal = (v) => { if (!v) return ''; const d = new Date(v); return `${diaISO(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fechaCorta = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');

async function vistaCatalogo(raiz, clave) {
  const def = estado.catalogos.find((c) => c.clave === clave);
  if (!def) throw new Error('Tabla no disponible para tu usuario');
  $('#titulo-vista').textContent = def.titulo;
  // Opciones de las llaves foráneas (si el usuario no puede leer esa tabla, se captura el id)
  const refs = {};
  await Promise.all(def.campos.filter((c) => c.tipo === 'ref' && c.catalogo && c.entrada !== 'numero').map(async (c) => {
    try { refs[c.campo] = await api(`/catalogos/${c.catalogo}`); } catch { refs[c.campo] = null; }
  }));
  if (def.editable) acciones(`<button class="btn btn--primario" id="nuevo">${ico('mas')} Nuevo: ${esc(def.singular.toLowerCase())}</button>`).querySelector('#nuevo').addEventListener('click', () => formulario());
  raiz.innerHTML = `<section class="tarjeta">
    <div class="tarjeta__cab"><label class="buscador">${ico('buscar')}<input type="search" id="buscar" placeholder="Buscar en ${esc(def.titulo.toLowerCase())}…" aria-label="Buscar"></label>
      <span class="muted pequeno" id="conteo" aria-live="polite"></span></div>
    <div id="tabla"></div>
    <div class="paginacion" id="paginacion"></div></section>`;
  const visibles = def.campos.filter((c) => !c.soloEscritura);
  const num = (c) => ['dinero', 'numero'].includes(c.tipo);
  const LIMITE = 25; let pagina = 1; let texto = ''; let filas = []; let total = 0;

  const valor = (f, c) => {
    const v = f[c.campo];
    if (c.tipo === 'ref' && f[`${c.campo}__clave`]) return etiqueta(f[`${c.campo}__clave`], f[`${c.campo}__etiqueta`]);
    if (c.tipo === 'ref') return c.etiqueta === 'id' ? (v ? `<span class="folio">${folio(v)}</span>` : '') : esc(f[`${c.campo}__etiqueta`] ?? '');
    if (c.tipo === 'booleano') return v ? '<span class="etiqueta e-ok">Sí</span>' : '<span class="etiqueta">No</span>';
    if (c.tipo === 'dinero') return v == null ? '' : $$m(v);
    if (c.tipo === 'fecha') return fechaCorta(v);
    if (c.tipo === 'fechahora') return fechaHora(v);
    if (c.campo === 'clave') return `<code>${esc(v)}</code>`;
    return esc(v ?? '');
  };

  async function cargar() {
    const q = new URLSearchParams({ pagina, limite: LIMITE, ...(texto && { q: texto }) });
    const r = await api(`/catalogos/${clave}?${q}`);
    filas = r.filas; total = r.total;
    const paginas = Math.max(1, Math.ceil(total / LIMITE));
    if (pagina > paginas) { pagina = paginas; return cargar(); }
    const desde = total ? (pagina - 1) * LIMITE + 1 : 0;
    $('#conteo').textContent = total ? `${desde}–${desde + filas.length - 1} de ${total}${texto ? ` que coinciden con «${texto}»` : ''}` : '';
    $('#tabla').innerHTML = filas.length ? `<div class="tabla-env"><table class="t-crud"><thead><tr><th>ID</th>${visibles.map((c) => `<th class="${num(c) ? 'num' : ''}">${esc(c.titulo)}</th>`).join('')}${def.editable ? '<th><span class="sr">Acciones</span></th>' : ''}</tr></thead><tbody>
      ${filas.map((f) => `<tr><td class="muted">${f.id}</td>${visibles.map((c) => `<td class="${num(c) ? 'num' : ''}">${valor(f, c)}</td>`).join('')}
      ${def.editable ? `<td class="acciones"><button class="btn btn--chico" data-editar="${f.id}">Editar</button> <button class="btn btn--chico btn--peligro" data-borrar="${f.id}">Eliminar</button></td>` : ''}</tr>`).join('')}
      </tbody></table></div>`
      : `<p class="vacio">${texto ? `Nada coincide con «${esc(texto)}».` : 'Esta tabla está vacía.'}</p>`;
    $('#paginacion').innerHTML = paginas > 1 ? `<button class="btn btn--chico" data-pag="-1" ${pagina === 1 ? 'disabled' : ''}>‹ Anterior</button>
      <span class="pequeno">Página ${pagina} de ${paginas}</span>
      <button class="btn btn--chico" data-pag="1" ${pagina === paginas ? 'disabled' : ''}>Siguiente ›</button>` : '';
  }

  let espera;
  $('#buscar').addEventListener('input', (e) => {
    clearTimeout(espera);
    espera = setTimeout(() => { texto = e.target.value.trim(); pagina = 1; cargar().catch((err) => avisar(err.message, 'error')); }, 250);
  });
  $('#paginacion').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pag]'); if (!b) return;
    pagina += Number(b.dataset.pag); cargar().catch((err) => avisar(err.message, 'error'));
  });
  $('#tabla').addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-editar]'); const br = e.target.closest('[data-borrar]');
    if (ed) formulario(filas.find((f) => f.id === Number(ed.dataset.editar)));
    if (br) {
      const msg = `¿Eliminar el registro ${br.dataset.borrar} de ${def.titulo.toLowerCase()}? ${def.avisoEliminar || ''} Esta acción no se puede deshacer.`;
      if (!(await confirmar(`Eliminar ${def.singular.toLowerCase()}`, msg, 'Eliminar'))) return;
      try { await api(`/catalogos/${clave}/${br.dataset.borrar}`, { method: 'DELETE' }); avisar('Registro eliminado'); cargar(); } catch (err) { avisar(err.message, 'error'); }
    }
  });

  function control(c, f) {
    let v = f ? f[c.campo] : c.defecto;
    const req = c.requerido || (c.requeridoAlCrear && !f) ? 'required' : '';
    const ayuda = c.ayuda ? `<small class="ayuda">${esc(c.ayuda)}</small>` : '';
    const et = `<span>${esc(c.titulo)}${req ? '' : ' <span class="opcional">(opcional)</span>'}</span>`;
    if (c.soloLectura) return f ? `<label>${esc(c.titulo)}<input value="${esc(c.tipo === 'dinero' ? $$m(v) : v ?? '')}" disabled><small class="ayuda">Lo calcula el sistema</small></label>` : '';
    switch (c.tipo) {
      case 'booleano': return `<label class="check"><input type="checkbox" name="${c.campo}" ${v ?? c.defecto ? 'checked' : ''}> ${esc(c.titulo)}</label>`;
      case 'ref':
        if (refs[c.campo]) {
          return `<label>${et}<select name="${c.campo}" ${req}><option value="">Selecciona…</option>${refs[c.campo].map((o) => `<option value="${o.id}" ${o.id === v ? 'selected' : ''}>${esc(o[c.etiqueta])}${c.ref === 'mesa' ? ` · ${o.capacidad} pers. · ${esc(o.ubicacion_id__etiqueta || '')}` : ''}${c.ref === 'cliente' && o.telefono ? ` · ${esc(o.telefono)}` : ''}</option>`).join('')}</select>${ayuda}</label>`;
        }
        return `<label>${et}<input type="number" name="${c.campo}" min="1" step="1" ${req} value="${esc(v ?? '')}" placeholder="${c.ref === 'pedido' ? 'Número de folio, p. ej. 961' : 'ID'}">${ayuda}</label>`;
      case 'opcion': return `<label>${et}<select name="${c.campo}" ${req}>${req ? '' : '<option value="">—</option>'}${c.opciones.map((o) => `<option ${o === v ? 'selected' : ''} value="${o}">${o.replace('_', ' ')}</option>`).join('')}</select>${ayuda}</label>`;
      case 'password': return `<label>${et}<input type="password" name="${c.campo}" minlength="${c.min || 6}" ${req} autocomplete="new-password" placeholder="${f ? 'Déjala vacía para no cambiarla' : ''}"></label>`;
      case 'numero': case 'dinero': return `<label>${et}<input type="number" name="${c.campo}" ${req} ${c.min != null ? `min="${c.min}"` : ''} ${c.tipo === 'numero' && c.max ? `max="${c.max}"` : ''} step="${c.tipo === 'dinero' ? '0.01' : '1'}" value="${esc(v ?? '')}">${ayuda}</label>`;
      case 'fecha': return `<label>${et}<input type="date" name="${c.campo}" ${req} value="${esc(v ? String(v).slice(0, 10) : '')}">${ayuda}</label>`;
      case 'hora': return `<label>${et}<input type="time" name="${c.campo}" ${req} value="${esc(v ?? '')}">${ayuda}</label>`;
      case 'fechahora': return `<label>${et}<input type="datetime-local" name="${c.campo}" ${req} value="${aLocal(v)}">${f ? '' : '<small class="ayuda">Vacío = ahora</small>'}</label>`;
      default: return `<label>${et}<input type="${c.tipo === 'email' ? 'email' : 'text'}" name="${c.campo}" ${req} ${c.max ? `maxlength="${c.max}"` : ''} value="${esc(v ?? '')}">${ayuda}</label>`;
    }
  }
  function formulario(f) {
    const m = modal.abrir(f ? `Editar ${def.singular.toLowerCase()} · ID ${f.id}` : `Nuevo: ${def.singular.toLowerCase()}`,
      `<form id="f-cat" class="rejilla" style="gap:12px" novalidate>${def.campos.map((c) => control(c, f)).join('')}</form><p class="error" id="f-error" role="alert"></p>`,
      '<button class="btn" data-cerrar>Cancelar</button><button class="btn btn--primario" id="f-ok">Guardar</button>');
    const form = $('#f-cat', m);
    const enviar = async () => {
      if (!form.reportValidity()) return;
      const datos = Object.fromEntries(new FormData(form));
      def.campos.forEach((c) => {
        if (c.tipo === 'booleano') datos[c.campo] = form[c.campo].checked;
        if (c.tipo === 'fechahora' && datos[c.campo]) datos[c.campo] = new Date(datos[c.campo]).toISOString();
      });
      const boton = $('#f-ok', m); boton.disabled = true;
      try {
        await api(f ? `/catalogos/${clave}/${f.id}` : `/catalogos/${clave}`, { method: f ? 'PUT' : 'POST', body: datos });
        modal.cerrar(); avisar(f ? 'Cambios guardados' : 'Registro creado'); cargar();
      } catch (e) { $('#f-error', m).textContent = e.message; boton.disabled = false; }
    };
    $('#f-ok', m).addEventListener('click', enviar);
    form.addEventListener('submit', (e) => { e.preventDefault(); enviar(); });
    form.querySelector('input:not([disabled]), select')?.focus();
  }
  await cargar();
}

// ---------- Arranque ----------
api('/sesion').then(iniciarApp).catch(() => mostrarLogin());
