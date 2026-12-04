// Datos de demostración: catálogos + 45 días de pedidos y reservas
const bcrypt = require('bcryptjs');
const { crearCatalogosSistema } = require('../src/catalogos-sistema');

// Ids fijos de los catálogos del sistema (src/catalogos-sistema.js)
const EM = { disponible: 1, reservada: 2, fuera_servicio: 3 };
const ER = { pendiente: 1, confirmada: 2, completada: 3, cancelada: 4 };
const TP = { mesa: 1, llevar: 2 };
const EP = { abierto: 1, pagado: 2, cancelado: 3 };

function aleatorio(seed) {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}
const pad = (n) => String(n).padStart(2, '0');
const fechaISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

exports.seed = (db) => db.transaction((trx) => poblar(trx));

async function poblar(knex) {
  const mssql = knex.client.config.client === 'mssql';
  const ins = async (t, rows) => {
    for (let i = 0; i < rows.length; i += 100) {
      if (mssql) await knex.raw(`SET IDENTITY_INSERT ${t} ON`);
      await knex(t).insert(rows.slice(i, i + 100));
      if (mssql) await knex.raw(`SET IDENTITY_INSERT ${t} OFF`);
    }
  };
  for (const t of ['pago', 'detalle_pedido', 'pedido', 'reserva', 'cliente', 'mesa', 'ubicacion', 'metodo_pago',
    'producto', 'categoria', 'usuario', 'tipo_usuario']) {
    await knex(t).del();
  }
  await crearCatalogosSistema(knex); // estados, tipos y orígenes (si faltaran)

  await ins('tipo_usuario', [
    { id: 1, nombre: 'Administrador', descripcion: 'Acceso total al sistema' },
    { id: 2, nombre: 'Cajero', descripcion: 'Punto de venta, pagos y reportes' },
    { id: 3, nombre: 'Mesero', descripcion: 'Pedidos, mesas y reservas' },
  ]);

  const hash = bcrypt.hashSync('garage123', 10);
  await ins('usuario', [
    { id: 1, nombre: 'Administrador', email: 'admin@garagecafe.mx', password_hash: hash, tipo_usuario_id: 1, activo: true },
    { id: 2, nombre: 'José', email: 'jose@garagecafe.mx', password_hash: hash, tipo_usuario_id: 2, activo: true },
    { id: 3, nombre: 'Sebastián', email: 'sebastian@garagecafe.mx', password_hash: hash, tipo_usuario_id: 3, activo: true },
    { id: 4, nombre: 'Edgardo', email: 'edgardo@garagecafe.mx', password_hash: hash, tipo_usuario_id: 3, activo: true },
  ]);

  await ins('categoria', [
    { id: 1, nombre: 'Café caliente', descripcion: 'Espresso y derivados' },
    { id: 2, nombre: 'Bebidas frías', descripcion: 'Frappés, cold brew y tés helados' },
    { id: 3, nombre: 'Panadería', descripcion: 'Pan dulce y repostería' },
    { id: 4, nombre: 'Desayunos', descripcion: 'Platillos de la mañana' },
    { id: 5, nombre: 'Snacks', descripcion: 'Para acompañar' },
  ]);

  const productos = [
    [1, 'Espresso', 38, 1], [2, 'Americano', 42, 1], [3, 'Capuchino', 55, 1], [4, 'Latte', 58, 1],
    [5, 'Mocha', 62, 1], [6, 'Flat white', 60, 1],
    [7, 'Cold brew', 65, 2], [8, 'Frappé de caramelo', 72, 2], [9, 'Té chai helado', 60, 2], [10, 'Limonada mineral', 45, 2],
    [11, 'Croissant', 40, 3], [12, 'Concha', 28, 3], [13, 'Brownie', 45, 3], [14, 'Pay de queso', 58, 3],
    [15, 'Chilaquiles verdes', 115, 4], [16, 'Molletes', 85, 4], [17, 'Hot cakes', 95, 4], [18, 'Bagel de salmón', 125, 4],
    [19, 'Galletas de avena', 30, 5], [20, 'Sándwich de jamón', 75, 5],
  ];
  await ins('producto', productos.map(([id, nombre, precio, categoria_id]) => ({
    id, nombre, precio, categoria_id, disponible: true, descripcion: null,
  })));

  await ins('metodo_pago', [
    { id: 1, nombre: 'Efectivo', activo: true },
    { id: 2, nombre: 'Tarjeta de débito', activo: true },
    { id: 3, nombre: 'Tarjeta de crédito', activo: true },
    { id: 4, nombre: 'Transferencia', activo: true },
  ]);

  await ins('ubicacion', [{ id: 1, nombre: 'Interior' }, { id: 2, nombre: 'Terraza' }, { id: 3, nombre: 'Barra' }]);

  const mesas = [];
  for (let i = 1; i <= 12; i++) {
    mesas.push({ id: i, numero: i, capacidad: [2, 2, 4, 4, 4, 6, 2, 4, 4, 6, 8, 2][i - 1],
      ubicacion_id: i <= 6 ? 1 : i <= 10 ? 2 : 3, estado_mesa_id: EM.disponible });
  }
  await ins('mesa', mesas);

  // Pedidos históricos
  const rnd = aleatorio(2026);
  const hoy = new Date();
  const pedidos = []; const detalles = []; const pagos = [];
  let pid = 1; let did = 1; let pgid = 1;
  for (let dia = 45; dia >= 0; dia--) {
    const base = new Date(hoy); base.setDate(hoy.getDate() - dia);
    const finDeSemana = [0, 6].includes(base.getDay());
    const n = Math.floor((finDeSemana ? 22 : 14) + rnd() * 10);
    for (let k = 0; k < n; k++) {
      const f = new Date(base); f.setHours(8 + Math.floor(rnd() * 12), Math.floor(rnd() * 60), 0, 0);
      if (f > hoy) continue; // hoy: solo pedidos hasta la hora actual
      const llevar = rnd() < 0.25;
      let total = 0;
      const items = 1 + Math.floor(rnd() * 4);
      for (let j = 0; j < items; j++) {
        // productos populares con más peso
        const idx = Math.min(productos.length - 1, Math.floor(Math.pow(rnd(), 1.6) * productos.length));
        const [prodId, , precio] = productos[idx];
        const cantidad = 1 + Math.floor(rnd() * 2);
        total += precio * cantidad;
        detalles.push({ id: did++, pedido_id: pid, producto_id: prodId, cantidad, precio_unitario: precio });
      }
      pedidos.push({ id: pid, mesa_id: llevar ? null : 1 + Math.floor(rnd() * 12),
        usuario_id: 2 + Math.floor(rnd() * 3), fecha: f, tipo_pedido_id: llevar ? TP.llevar : TP.mesa,
        estado_pedido_id: EP.pagado });
      pagos.push({ id: pgid++, pedido_id: pid, metodo_pago_id: 1 + Math.floor(rnd() * 4),
        monto: total, propina: Math.round(total * (rnd() < 0.6 ? 0.1 : 0)), fecha: f });
      pid++;
    }
  }
  // Dos pedidos abiertos en este momento
  for (const [mesaId, items] of [[4, [[3, 2], [11, 2]]], [8, [[15, 1], [7, 1]]]]) {
    for (const [prodId, cantidad] of items) {
      const precio = productos.find((x) => x[0] === prodId)[2];
      detalles.push({ id: did++, pedido_id: pid, producto_id: prodId, cantidad, precio_unitario: precio });
    }
    // La mesa queda «ocupada» por tener un pedido abierto (dato derivado, no se guarda)
    pedidos.push({ id: pid++, mesa_id: mesaId, usuario_id: 3, fecha: new Date(hoy.getTime() - 20 * 60000), tipo_pedido_id: TP.mesa, estado_pedido_id: EP.abierto });
  }
  await ins('pedido', pedidos);
  await ins('detalle_pedido', detalles);
  await ins('pago', pagos);

  // Reservas: pasadas (completadas) y próximas
  const reservas = []; let rid = 1;
  // Clientes frecuentes: cada uno se guarda una vez y sus reservas lo referencian
  const clientes = ['Ana López', 'Carlos Ruiz', 'María Pérez', 'Luis Gómez', 'Sofía Díaz', 'Diego Torres', 'Valeria Cruz', 'Jorge Ramos']
    .map((nombre, i) => ({ id: i + 1, nombre, telefono: `55${String(41000000 + i * 1234567).slice(0, 8)}` }));
  await ins('cliente', clientes);
  for (let dia = -30; dia <= 10; dia++) {
    const d = new Date(hoy); d.setDate(hoy.getDate() + dia);
    const n = Math.floor(rnd() * 5);
    for (let k = 0; k < n; k++) {
      const mesa = mesas[Math.floor(rnd() * mesas.length)];
      reservas.push({ id: rid++, mesa_id: mesa.id, cliente_id: 1 + Math.floor(rnd() * clientes.length), fecha: fechaISO(d),
        hora: `${pad(9 + Math.floor(rnd() * 10))}:${rnd() < 0.5 ? '00' : '30'}`,
        personas: Math.max(1, Math.min(mesa.capacidad, 1 + Math.floor(rnd() * mesa.capacidad))),
        estado_reserva_id: dia < 0 ? (rnd() < 0.85 ? ER.completada : ER.cancelada) : (rnd() < 0.6 ? ER.confirmada : ER.pendiente),
        origen_reserva_id: 1, notas: null });
    }
  }
  await ins('reserva', reservas);

  // Ajusta secuencias en PostgreSQL tras insertar ids explícitos
  if (knex.client.config.client === 'pg') {
    for (const t of ['tipo_usuario', 'usuario', 'categoria', 'producto', 'metodo_pago', 'ubicacion', 'mesa', 'cliente', 'reserva', 'pedido', 'detalle_pedido', 'pago']) {
      await knex.raw(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), (SELECT COALESCE(MAX(id),1) FROM ${t}))`);
    }
  }
}
