// Envuelve handlers async para enviar errores al middleware
const asincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

class ErrorValidacion extends Error {
  constructor(mensaje, status = 400) { super(mensaje); this.status = status; }
}

const pad = (n) => String(n).padStart(2, '0');
const diaISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Rango de fechas desde query (?desde=YYYY-MM-DD&hasta=YYYY-MM-DD). Por defecto: últimos 30 días
function rango(q, diasPorDefecto = 30) {
  const hasta = q.hasta ? new Date(`${q.hasta}T23:59:59.999`) : new Date();
  let desde;
  if (q.desde) desde = new Date(`${q.desde}T00:00:00`);
  else { desde = new Date(hasta); desde.setDate(desde.getDate() - diasPorDefecto + 1); desde.setHours(0, 0, 0, 0); }
  if (Number.isNaN(desde.getTime()) || Number.isNaN(hasta.getTime())) throw new ErrorValidacion('Rango de fechas inválido');
  if (desde > hasta) throw new ErrorValidacion('La fecha inicial debe ser anterior a la final');
  return { desde, hasta };
}

const dinero = (n) => Math.round(Number(n || 0) * 100) / 100;

function aCSV(filas, columnas) {
  const esc = (v) => {
    if (v == null) return '';
    const s = v instanceof Date ? v.toISOString() : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const cab = columnas.map((c) => esc(c.titulo)).join(',');
  return '﻿' + [cab, ...filas.map((f) => columnas.map((c) => esc(f[c.campo])).join(','))].join('\n');
}

module.exports = { asincrono, ErrorValidacion, diaISO, rango, dinero, aCSV, pad };
