const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const CATALOGOS = require('../catalogos');
const { ROLES } = require('../auth');
const { asincrono, ErrorValidacion } = require('../util');

const router = express.Router();

const puede = (usuario, roles) => usuario.rol === ROLES.ADMIN || roles.includes(usuario.rol);

function cargarCatalogo(req, res, next) {
  const cat = CATALOGOS[req.params.catalogo];
  if (!cat) return res.status(404).json({ error: 'Catálogo no encontrado' });
  const escribe = ['POST', 'PUT', 'DELETE'].includes(req.method);
  if (!puede(req.session.usuario, escribe ? cat.escritura : [...cat.lectura, ...cat.escritura])) {
    return res.status(403).json({ error: 'No tienes permiso para esta acción' });
  }
  req.cat = cat;
  next();
}

async function validar(cat, cuerpo, creando, id) {
  const fila = {};
  for (const c of cat.campos) {
    let v = cuerpo[c.campo];
    const vacio = v === undefined || v === null || v === '';
    if (c.tipo === 'password') {
      if (vacio) { if (creando) throw new ErrorValidacion(`${c.titulo} es obligatoria`); continue; }
      if (String(v).length < (c.min || 6)) throw new ErrorValidacion(`${c.titulo} debe tener al menos ${c.min} caracteres`);
      fila.password_hash = bcrypt.hashSync(String(v), 10);
      continue;
    }
    if (c.tipo === 'booleano') { fila[c.campo] = vacio ? (c.defecto ?? false) : v === true || v === 'true' || v === 1 || v === '1'; continue; }
    if (vacio) {
      if (c.requerido) throw new ErrorValidacion(`${c.titulo} es obligatorio`);
      fila[c.campo] = c.defecto ?? null;
      continue;
    }
    if (['numero', 'dinero', 'ref'].includes(c.tipo)) {
      v = Number(v);
      if (!Number.isFinite(v)) throw new ErrorValidacion(`${c.titulo} debe ser numérico`);
      if (c.tipo !== 'dinero' && !Number.isInteger(v)) throw new ErrorValidacion(`${c.titulo} debe ser entero`);
      if (c.min != null && v < c.min) throw new ErrorValidacion(`${c.titulo} debe ser ≥ ${c.min}`);
      if (c.tipo === 'numero' && c.max != null && v > c.max) throw new ErrorValidacion(`${c.titulo} debe ser ≤ ${c.max}`);
      if (c.tipo === 'ref' && !(await db(c.ref).where('id', v).first())) throw new ErrorValidacion(`${c.titulo} no existe`);
    } else {
      v = String(v).trim();
      if (c.max && v.length > c.max) throw new ErrorValidacion(`${c.titulo} admite máximo ${c.max} caracteres`);
      if (c.tipo === 'email') {
        v = v.toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new ErrorValidacion('Correo inválido');
      }
      if (c.tipo === 'opcion' && !c.opciones.includes(v)) throw new ErrorValidacion(`${c.titulo} no es válido`);
    }
    fila[c.campo] = v;
  }
  // Unicidad
  const unicos = { tipo_usuario: 'nombre', usuario: 'email', categoria: 'nombre', metodo_pago: 'nombre', mesa: 'numero' };
  const u = unicos[cat.tabla];
  if (u && fila[u] != null) {
    const q = db(cat.tabla).where(u, fila[u]);
    if (id) q.whereNot('id', id);
    if (await q.first()) throw new ErrorValidacion(`Ya existe un registro con ese ${u}`, 409);
  }
  return fila;
}

function consultaLista(cat) {
  const q = db(`${cat.tabla} as x`).select('x.*');
  cat.campos.filter((c) => c.tipo === 'ref').forEach((c, i) => {
    q.leftJoin(`${c.ref} as r${i}`, `r${i}.id`, `x.${c.campo}`).select(`r${i}.${c.etiqueta} as ${c.campo}__etiqueta`);
  });
  return q;
}

const limpiar = (fila) => { if (fila) delete fila.password_hash; return fila; };

// Metadatos para que el frontend construya formularios y tablas
router.get('/', (req, res) => {
  const u = req.session.usuario;
  res.json(Object.entries(CATALOGOS)
    .filter(([, c]) => puede(u, [...c.lectura, ...c.escritura]))
    .map(([clave, c]) => ({ clave, titulo: c.titulo, singular: c.singular, campos: c.campos, editable: puede(u, c.escritura) })));
});

router.get('/:catalogo', cargarCatalogo, asincrono(async (req, res) => {
  const filas = await consultaLista(req.cat).orderBy('x.id');
  res.json(filas.map(limpiar));
}));

router.get('/:catalogo/:id', cargarCatalogo, asincrono(async (req, res) => {
  const fila = await consultaLista(req.cat).where('x.id', req.params.id).first();
  if (!fila) return res.status(404).json({ error: 'No encontrado' });
  res.json(limpiar(fila));
}));

router.post('/:catalogo', cargarCatalogo, asincrono(async (req, res) => {
  const fila = await validar(req.cat, req.body, true);
  const [r] = await db(req.cat.tabla).insert(fila, ['id']);
  const id = typeof r === 'object' ? r.id : r;
  res.status(201).json(limpiar(await consultaLista(req.cat).where('x.id', id).first()));
}));

router.put('/:catalogo/:id', cargarCatalogo, asincrono(async (req, res) => {
  const { id } = req.params;
  if (!(await db(req.cat.tabla).where('id', id).first())) return res.status(404).json({ error: 'No encontrado' });
  const fila = await validar(req.cat, req.body, false, id);
  if (req.cat.tabla === 'usuario' && Number(id) === req.session.usuario.id && fila.activo === false) {
    throw new ErrorValidacion('No puedes desactivar tu propio usuario');
  }
  await db(req.cat.tabla).where('id', id).update(fila);
  res.json(limpiar(await consultaLista(req.cat).where('x.id', id).first()));
}));

router.delete('/:catalogo/:id', cargarCatalogo, asincrono(async (req, res) => {
  const { id } = req.params;
  if (req.cat.tabla === 'usuario' && Number(id) === req.session.usuario.id) {
    throw new ErrorValidacion('No puedes eliminar tu propio usuario');
  }
  try {
    const n = await db(req.cat.tabla).where('id', id).del();
    if (!n) return res.status(404).json({ error: 'No encontrado' });
    res.status(204).end();
  } catch (e) {
    // Violación de llave foránea en cualquier motor
    if (/foreign|FOREIGN|REFERENCE|constraint/i.test(e.message)) {
      throw new ErrorValidacion('No se puede eliminar: el registro está en uso. Desactívalo en su lugar.', 409);
    }
    throw e;
  }
}));

module.exports = router;
