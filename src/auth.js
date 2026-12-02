const bcrypt = require('bcryptjs');
const db = require('./db');

// Permisos por rol (tipo_usuario.nombre)
const ROLES = {
  ADMIN: 'Administrador',
  CAJERO: 'Cajero',
  MESERO: 'Mesero',
};

async function login(email, password) {
  const u = await db('usuario as u')
    .join('tipo_usuario as t', 't.id', 'u.tipo_usuario_id')
    .select('u.id', 'u.nombre', 'u.email', 'u.password_hash', 'u.activo', 't.nombre as rol')
    .where('u.email', String(email || '').trim().toLowerCase())
    .first();
  if (!u || !u.activo || !bcrypt.compareSync(String(password || ''), u.password_hash)) return null;
  return { id: u.id, nombre: u.nombre, email: u.email, rol: u.rol };
}

function requiereSesion(req, res, next) {
  if (!req.session.usuario) return res.status(401).json({ error: 'Inicia sesión para continuar' });
  next();
}

function requiereRol(...roles) {
  return (req, res, next) => {
    const u = req.session.usuario;
    if (!u) return res.status(401).json({ error: 'Inicia sesión para continuar' });
    if (u.rol !== ROLES.ADMIN && !roles.includes(u.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para esta acción' });
    }
    next();
  };
}

module.exports = { ROLES, login, requiereSesion, requiereRol };
