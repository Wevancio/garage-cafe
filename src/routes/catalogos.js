// CRUD genérico para las 10 tablas: buscar (con paginación), ver, crear, modificar y eliminar
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { CATALOGOS, UNICOS } = require('../catalogos');
const { SISTEMA } = require('../catalogos-sistema');
const { ROLES } = require('../auth');
const { asincrono, ErrorValidacion, diaISO } = require('../util');

const router = express.Router();

const puede = (usuario, roles) => usuario.rol === ROLES.ADMIN || roles.includes(usuario.rol);

function cargarCatalogo(req, res, next) {
  const cat = CATALOGOS[req.params.catalogo];
  if (!cat) return res.status(404).json({ error: 'Tabla no encontrada' });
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
    if (c.soloLectura) continue;
    let v = cuerpo[c.campo];
    // Al modificar, un campo que no viene se deja como está
    if (!creando && v === undefined && c.tipo !== 'booleano') continue;
    const vacio = v === undefined || v === null || v === '';
    if (c.tipo === 'password') {
      if (vacio) { if (creando) throw new ErrorValidacion(`${c.titulo} es obligatoria`); continue; }
      if (String(v).length < (c.min || 6)) throw new ErrorValidacion(`${c.titulo} debe tener al menos ${c.min} caracteres`);
      fila.password_hash = bcrypt.hashSync(String(v), 10);
      continue;
    }
    if (c.tipo === 'booleano') {
      if (!creando && v === undefined) continue;
      fila[c.campo] = vacio ? (c.defecto ?? false) : v === true || v === 'true' || v === 1 || v === '1';
      continue;
    }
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
      if (c.tipo === 'ref' && !(await db(c.ref).where('id', v).first())) throw new ErrorValidacion(`${c.titulo} ${v} no existe`);
    } else if (c.tipo === 'fecha') {
      v = String(v).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new ErrorValidacion(`${c.titulo} no es una fecha válida`);
    } else if (c.tipo === 'hora') {
      v = String(v).slice(0, 5);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new ErrorValidacion(`${c.titulo} no es una hora válida (HH:MM)`);
    } else if (c.tipo === 'fechahora') {
      v = new Date(v);
      if (Number.isNaN(v.getTime())) throw new ErrorValidacion(`${c.titulo} no es una fecha y hora válidas`);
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
  const u = UNICOS[cat.tabla];
  if (u && fila[u] != null) {
    const q = db(cat.tabla).where(u, fila[u]);
    if (id) q.whereNot('id', id);
    if (await q.first()) throw new ErrorValidacion(`Ya existe un registro con ese ${u}`, 409);
  }
  return fila;
}

// SELECT con las etiquetas de las llaves foráneas (campo__etiqueta)
function consulta(cat) {
  const q = db(`${cat.tabla} as x`).select('x.*');
  if (cat.calculados) q.select(cat.calculados('x'));
  cat.campos.filter((c) => c.tipo === 'ref').forEach((c, i) => {
    q.leftJoin(`${c.ref} as r${i}`, `r${i}.id`, `x.${c.campo}`).select(`r${i}.${c.etiqueta} as ${c.campo}__etiqueta`);
    // Catálogos del sistema: también su clave (la interfaz la usa para el color del estado)
    if (SISTEMA[c.ref]) q.select(`r${i}.clave as ${c.campo}__clave`);
  });
  return q;
}

function buscar(q, cat, texto) {
  const t = String(texto || '').trim().toLowerCase();
  if (!t) return;
  const refs = cat.campos.filter((c) => c.tipo === 'ref');
  q.where((w) => {
    if (/^\d+$/.test(t)) w.orWhere('x.id', Number(t));
    for (const campo of cat.busqueda || []) {
      const i = refs.findIndex((c) => c.campo === campo);
      const col = i >= 0 ? `r${i}.${refs[i].etiqueta}` : `x.${campo}`;
      if (i >= 0 && refs[i].etiqueta === 'id') continue;
      w.orWhereRaw('LOWER(??) LIKE ?', [col, `%${t}%`]);
    }
  });
}

function limpiar(cat, fila) {
  if (!fila) return fila;
  delete fila.password_hash;
  for (const c of cat.campos) {
    if (c.tipo === 'fechahora' && fila[c.campo] != null) fila[c.campo] = db.aFecha(fila[c.campo]);
    if (c.tipo === 'fecha' && fila[c.campo] != null) fila[c.campo] = fila[c.campo] instanceof Date ? diaISO(fila[c.campo]) : String(fila[c.campo]).slice(0, 10);
    if (c.tipo === 'dinero' && fila[c.campo] != null) fila[c.campo] = Number(fila[c.campo]);
    if (c.tipo === 'booleano') fila[c.campo] = !!fila[c.campo];
  }
  return fila;
}

const metaPublica = (clave, c, u) => ({
  clave, titulo: c.titulo, singular: c.singular, grupo: c.grupo, campos: c.campos,
  editable: puede(u, c.escritura), avisoEliminar: c.avisoEliminar || null,
});

// Metadatos para que el frontend construya tablas y formularios
router.get('/', (req, res) => {
  const u = req.session.usuario;
  res.json(Object.entries(CATALOGOS).filter(([, c]) => puede(u, [...c.lectura, ...c.escritura])).map(([k, c]) => metaPublica(k, c, u)));
});

// Lista. Sin ?pagina devuelve el arreglo completo (lo usan el POS y los selectores).
// Con ?pagina=N&limite=M&q=texto devuelve { filas, total, pagina, limite }.
router.get('/:catalogo', cargarCatalogo, asincrono(async (req, res) => {
  const cat = req.cat;
  const q = consulta(cat);
  buscar(q, cat, req.query.q);
  const dir = cat.orden === 'desc' ? 'desc' : 'asc';
  if (req.query.pagina === undefined) {
    return res.json((await q.orderBy('x.id', dir)).map((f) => limpiar(cat, f)));
  }
  const limite = Math.min(200, Math.max(1, Number(req.query.limite) || 25));
  const pagina = Math.max(1, Number(req.query.pagina) || 1);
  const conteo = consulta(cat).clearSelect().count({ n: 'x.id' });
  buscar(conteo, cat, req.query.q);
  const [{ n }] = await conteo;
  const filas = await q.orderBy('x.id', dir).limit(limite).offset((pagina - 1) * limite);
  res.json({ filas: filas.map((f) => limpiar(cat, f)), total: Number(n), pagina, limite });
}));

router.get('/:catalogo/:id', cargarCatalogo, asincrono(async (req, res) => {
  const fila = await consulta(req.cat).where('x.id', req.params.id).first();
  if (!fila) return res.status(404).json({ error: 'No encontrado' });
  res.json(limpiar(req.cat, fila));
}));

router.post('/:catalogo', cargarCatalogo, asincrono(async (req, res) => {
  const cat = req.cat;
  let fila = await validar(cat, req.body, true);
  if (cat.validar) fila = await cat.validar(fila, { creando: true });
  for (const c of cat.campos) if (c.soloLectura) delete fila[c.campo];
  const id = await db.transaction(async (trx) => {
    const [r] = await trx(cat.tabla).insert(fila, ['id']);
    const nuevo = typeof r === 'object' ? r.id : r;
    if (cat.despues) await cat.despues(trx, { antes: null, despues: { ...fila, id: nuevo } });
    return nuevo;
  });
  res.status(201).json(limpiar(cat, await consulta(cat).where('x.id', id).first()));
}));

router.put('/:catalogo/:id', cargarCatalogo, asincrono(async (req, res) => {
  const cat = req.cat;
  const { id } = req.params;
  const antes = await db(cat.tabla).where('id', id).first();
  if (!antes) return res.status(404).json({ error: 'No encontrado' });
  let fila = await validar(cat, req.body, false, id);
  if (cat.validar) fila = await cat.validar({ ...limpiar(cat, { ...antes }), ...fila }, { creando: false, id });
  delete fila.id;
  if (!fila.password_hash) delete fila.password_hash;
  for (const c of cat.campos) if (c.soloLectura) delete fila[c.campo];
  if (cat.tabla === 'usuario' && Number(id) === req.session.usuario.id && fila.activo === false) {
    throw new ErrorValidacion('No puedes desactivar tu propio usuario');
  }
  await db.transaction(async (trx) => {
    await trx(cat.tabla).where('id', id).update(fila);
    if (cat.despues) await cat.despues(trx, { antes, despues: { ...antes, ...fila } });
  });
  res.json(limpiar(cat, await consulta(cat).where('x.id', id).first()));
}));

router.delete('/:catalogo/:id', cargarCatalogo, asincrono(async (req, res) => {
  const cat = req.cat;
  const { id } = req.params;
  if (cat.tabla === 'usuario' && Number(id) === req.session.usuario.id) {
    throw new ErrorValidacion('No puedes eliminar tu propio usuario');
  }
  const antes = await db(cat.tabla).where('id', id).first();
  if (!antes) return res.status(404).json({ error: 'No encontrado' });
  try {
    await db.transaction(async (trx) => {
      if (cat.eliminar) await cat.eliminar(trx, id);
      else await trx(cat.tabla).where('id', id).del();
      if (cat.despues) await cat.despues(trx, { antes, despues: null });
    });
    res.status(204).end();
  } catch (e) {
    // Violación de llave foránea en cualquier motor
    if (/foreign|FOREIGN|REFERENCE|constraint/i.test(e.message)) {
      throw new ErrorValidacion('No se puede eliminar: el registro está en uso. Desactívalo o elimina primero lo que depende de él.', 409);
    }
    throw e;
  }
}));

module.exports = router;
