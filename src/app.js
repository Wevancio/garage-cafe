const path = require('path');
const express = require('express');
const session = require('express-session');
const { login, requiereSesion } = require('./auth');
const { asincrono } = require('./util');

function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use(express.json({ limit: '100kb' }));
  app.use(session({
    name: 'garage.sid',
    secret: process.env.SESSION_SECRET || 'garage-cafe-dev',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 10 },
  }));

  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use('/vendor/chart.js', express.static(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist')));

  app.post('/api/login', asincrono(async (req, res) => {
    const u = await login(req.body.email, req.body.password);
    if (!u) return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    req.session.regenerate((err) => {
      if (err) throw err;
      req.session.usuario = u;
      res.json(u);
    });
  }));
  app.post('/api/logout', (req, res) => req.session.destroy(() => res.status(204).end()));
  app.get('/api/sesion', requiereSesion, (req, res) => res.json(req.session.usuario));

  app.use('/api/publico', require('./routes/publico'));
  app.use('/api/catalogos', requiereSesion, require('./routes/catalogos'));
  app.use('/api/pedidos', requiereSesion, require('./routes/pedidos'));
  app.use('/api/reservas', requiereSesion, require('./routes/reservas'));
  app.use('/api/mesas', requiereSesion, require('./routes/mesas'));
  app.use('/api/reportes', requiereSesion, require('./routes/reportes'));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Error interno del servidor' : err.message });
  });
  return app;
}

module.exports = crearApp;
