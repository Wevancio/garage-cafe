// Sitio público de Garage Café: carta, mesas en vivo y comanda de reserva
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pesos = (n) => `$${Number(n).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const pad = (n) => String(n).padStart(2, '0');
const diaISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const folio = (n) => String(n).padStart(6, '0');

async function api(ruta, opciones = {}) {
  const r = await fetch(`/api/publico${ruta}`, {
    method: opciones.method || 'GET',
    headers: opciones.body ? { 'Content-Type': 'application/json' } : {},
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(datos.error || 'No pudimos conectarnos. Intenta de nuevo.');
  return datos;
}

// ---------- Carta ----------
async function cargarCarta() {
  const cont = $('[data-carta]');
  try {
    const carta = await api('/carta');
    const precios = carta.flatMap((c) => c.productos.map((p) => p.precio));
    const cafe = carta.find((c) => /caf/i.test(c.nombre));
    const desde = cafe ? Math.min(...cafe.productos.map((p) => p.precio)) : Math.min(...precios);
    if (Number.isFinite(desde)) $('[data-desde]').textContent = pesos(desde);
    cont.innerHTML = carta.map((c) => `<div class="carta__grupo"><h3>${esc(c.nombre)}</h3><ul>
      ${c.productos.map((p) => `<li><span>${esc(p.nombre)}</span><span class="precio">${pesos(p.precio)}</span></li>`).join('')}
    </ul></div>`).join('');
  } catch (e) {
    cont.innerHTML = `<p class="cargando">La carta no cargó (${esc(e.message)}). Recarga la página para intentarlo de nuevo.</p>`;
  }
}

// ---------- Mesas en vivo ----------
async function cargarMesas() {
  try {
    const mesas = await api('/mesas');
    const libres = mesas.filter((m) => m.libre).length;
    $('[data-libres]').textContent = `${libres} de ${mesas.length} mesas libres ahora`;
    $('[data-mapa-mini]').innerHTML = mesas.map((m) => `<i class="${m.libre ? 'libre' : 'ocupada'}"></i>`).join('');
    const zonas = ['Interior', 'Terraza', 'Barra'];
    $('[data-plano]').innerHTML = zonas.map((z) => {
      const deZona = mesas.filter((m) => m.ubicacion === z);
      if (!deZona.length) return '';
      return `<div class="zona zona--${z.toLowerCase()}"><h3><span>${z}</span><span>${deZona.filter((m) => m.libre).length} libres</span></h3>
        <div class="zona__mesas">${deZona.map((m) => `<div class="mesa ${m.fuera ? 'fuera' : m.libre ? '' : 'ocupada'}" style="--w:${m.capacidad >= 6 ? 1.8 : m.capacidad >= 4 ? 1.3 : 1}"
          aria-label="Mesa ${m.numero}, ${m.capacidad} personas, ${m.fuera ? 'fuera de servicio' : m.libre ? 'libre' : 'ocupada'}">${m.numero}<small>${m.capacidad}p</small></div>`).join('')}</div></div>`;
    }).join('') + '<div class="plano__leyenda"><span><i></i>Libre</span><span><i class="o"></i>Ocupada</span></div>';
  } catch {
    $('[data-libres]').textContent = 'Aparta tu mesa y te la guardamos hora y media.';
  }
}

// ---------- Comanda de reserva ----------
const form = $('[data-comanda]');
const estado = $('[data-estado]');
let personas = 2;

function horasDisponibles(fecha) {
  const hoy = diaISO(new Date()) === fecha;
  const ahora = new Date(); const minimo = ahora.getHours() * 60 + ahora.getMinutes() + 30;
  const horas = [];
  for (let m = 7 * 60; m <= 19 * 60 + 30; m += 30) if (!hoy || m >= minimo) horas.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return horas;
}
function fechaEnPalabras() {
  const v = form.fecha.value;
  $('[data-fecha-palabras]').textContent = v ? new Date(`${v}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
}
function llenarHoras() {
  fechaEnPalabras();
  const previa = form.hora.value;
  const horas = horasDisponibles(form.fecha.value);
  form.hora.innerHTML = horas.length ? horas.map((h) => `<option ${h === previa ? 'selected' : ''}>${h}</option>`).join('') : '<option value="">Sin horarios hoy</option>';
  if (!horas.includes(previa)) form.hora.value = horas.includes('13:00') ? '13:00' : (horas[0] || '');
}

let consulta = 0;
async function revisarDisponibilidad() {
  if (!form.fecha.value || !form.hora.value) { estado.textContent = 'Hoy ya no hay horarios; elige otro día.'; return; }
  const n = ++consulta;
  try {
    const r = await api(`/disponibilidad?fecha=${form.fecha.value}&hora=${form.hora.value}&personas=${personas}`);
    if (n !== consulta) return;
    estado.classList.toggle('error', r.disponibles === 0);
    estado.textContent = r.disponibles
      ? `Hay ${r.disponibles} ${r.disponibles === 1 ? 'mesa' : 'mesas'} para ${personas} a las ${form.hora.value}${r.zonas.length ? ` (${r.zonas.join(', ').toLowerCase()})` : ''}.`
      : 'A esa hora ya no hay mesa para ese número de personas. Prueba media hora antes o después.';
  } catch (e) { if (n === consulta) { estado.classList.add('error'); estado.textContent = e.message; } }
}

function ponerPersonas(n) {
  personas = Math.max(1, Math.min(12, n));
  $('[data-personas]').textContent = personas;
  form.personas.value = personas;
  revisarDisponibilidad();
}

function fechaInicial() {
  const hoy = new Date();
  form.fecha.value = horasDisponibles(diaISO(hoy)).length ? diaISO(hoy) : diaISO(new Date(hoy.getTime() + 864e5));
  llenarHoras();
}

function iniciarComanda() {
  const hoy = new Date(); const max = new Date(); max.setDate(max.getDate() + 60);
  form.fecha.min = diaISO(hoy); form.fecha.max = diaISO(max);
  fechaInicial();
  $('[data-menos]').addEventListener('click', () => ponerPersonas(personas - 1));
  $('[data-mas]').addEventListener('click', () => ponerPersonas(personas + 1));
  form.fecha.addEventListener('change', () => { llenarHoras(); revisarDisponibilidad(); });
  form.hora.addEventListener('change', revisarDisponibilidad);
  form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  form.addEventListener('submit', enviar);
  revisarDisponibilidad();
}

async function enviar(e) {
  e.preventDefault();
  const faltan = [];
  if (!form.cliente_nombre.value.trim()) faltan.push(form.cliente_nombre);
  if (form.cliente_telefono.value.replace(/\D/g, '').length < 8) faltan.push(form.cliente_telefono);
  if (faltan.length) {
    faltan.forEach((c) => c.setAttribute('aria-invalid', 'true'));
    estado.classList.add('error');
    estado.textContent = faltan[0] === form.cliente_nombre ? 'Escribe a nombre de quién va la reserva.' : 'Escribe un teléfono de al menos 8 dígitos para confirmarte.';
    faltan[0].focus();
    return;
  }
  const boton = form.querySelector('[type=submit]');
  boton.disabled = true; boton.textContent = 'Apartando…';
  try {
    const datos = Object.fromEntries(new FormData(form));
    delete datos.personas_vista;
    const r = await api('/reservas', { method: 'POST', body: datos });
    mostrarCopia(r);
  } catch (err) {
    estado.classList.add('error'); estado.textContent = err.message;
  } finally {
    boton.disabled = false; boton.textContent = 'Apartar mesa';
  }
}

function mostrarCopia(r) {
  const fecha = new Date(`${r.fecha}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  const cuerpo = $('[data-copia-cuerpo]');
  cuerpo.innerHTML = `
    <h3>Copia del cliente</h3>
    <span class="folio-grande">Nº ${folio(r.folio)}</span>
    <span class="sello cae" aria-hidden="true">APARTADA</span>
    <dl>
      <dt>Nombre</dt><dd>${esc(r.nombre)}</dd>
      <dt>Día</dt><dd>${esc(fecha)}, ${esc(r.hora)}</dd>
      <dt>Mesa</dt><dd>${r.mesa} · ${esc((r.zona || '').toLowerCase())} · ${r.personas} ${r.personas === 1 ? 'persona' : 'personas'}</dd>
    </dl>
    <p>Te llamamos para confirmar. Si no puedes venir, avísanos con tu folio.</p>
    <div class="talon">
      <span>Talón · presenta este folio en la barra <b class="folio">Nº ${folio(r.folio)}</b></span>
      <button class="boton" type="button" data-otra>Hacer otra reserva</button>
    </div>`;
  cuerpo.classList.add('visible');
  form.classList.add('arrancada');
  form.setAttribute('aria-hidden', 'true');
  $('[data-copia]').setAttribute('aria-hidden', 'false');
  $('[data-folio-previo]').textContent = folio(r.folio + 1);
  const otra = $('[data-otra]', cuerpo);
  otra.focus({ preventScroll: true });
  otra.addEventListener('click', () => {
    form.reset(); fechaInicial(); ponerPersonas(2);
    form.classList.remove('arrancada'); form.removeAttribute('aria-hidden');
    cuerpo.classList.remove('visible'); $('[data-copia]').setAttribute('aria-hidden', 'true');
    form.cliente_nombre.focus();
  });
  cargarMesas();
}

iniciarComanda();
cargarCarta();
cargarMesas();
