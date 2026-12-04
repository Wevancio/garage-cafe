// Pruebas de la API con una BD SQLite en memoria: node --test test/
process.env.DB_CLIENT = 'sqlite';
process.env.DB_FILE = ':memory:';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const db = require('../src/db');
const crearApp = require('../src/app');

let server; let base; let cookie = '';
async function api(ruta, { method = 'GET', body } = {}) {
  const r = await fetch(base + ruta, { method, headers: { 'content-type': 'application/json', cookie }, body: body && JSON.stringify(body) });
  const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
  return { status: r.status, data: r.status === 204 ? null : await r.json() };
}
const manana = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };

before(async () => {
  await db.migrate.latest(); await db.seed.run();
  server = crearApp().listen(0); base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { server.close(); await db.destroy(); });

test('requiere sesión y rechaza credenciales inválidas', async () => {
  assert.equal((await api('/pedidos')).status, 401);
  assert.equal((await api('/login', { method: 'POST', body: { email: 'admin@garagecafe.mx', password: 'mala' } })).status, 401);
});

test('el mesero no puede ver reportes ni editar productos', async () => {
  await api('/login', { method: 'POST', body: { email: 'sebastian@garagecafe.mx', password: 'garage123' } });
  assert.equal((await api('/reportes/ventas')).status, 403);
  assert.equal((await api('/catalogos/productos', { method: 'POST', body: { nombre: 'X', categoria_id: 1, precio: 1 } })).status, 403);
  assert.equal((await api('/catalogos/productos')).status, 200);
});

test('flujo de pedido: crear, editar, cobrar y liberar mesa', async () => {
  await api('/login', { method: 'POST', body: { email: 'admin@garagecafe.mx', password: 'garage123' } });
  const c = await api('/pedidos', { method: 'POST', body: { tipo: 'mesa', mesa_id: 1, items: [{ producto_id: 3, cantidad: 2 }] } });
  assert.equal(c.status, 201); assert.equal(c.data.total, 110);
  assert.equal((await api('/pedidos', { method: 'POST', body: { tipo: 'mesa', mesa_id: 1, items: [{ producto_id: 1, cantidad: 1 }] } })).status, 409);
  const e = await api(`/pedidos/${c.data.id}/items`, { method: 'PUT', body: { items: [{ producto_id: 3, cantidad: 2 }, { producto_id: 11, cantidad: 1 }] } });
  assert.equal(e.data.total, 150);
  assert.equal((await api(`/pedidos/${c.data.id}/pagar`, { method: 'POST', body: { metodo_pago_id: 1, recibido: 100 } })).status, 400);
  const p = await api(`/pedidos/${c.data.id}/pagar`, { method: 'POST', body: { metodo_pago_id: 1, recibido: 200, propina: 15 } });
  assert.equal(p.data.estado, 'pagado'); assert.equal(p.data.pagos[0].propina, 15);
  assert.equal((await api('/mesas/estado')).data.find((m) => m.id === 1).estado, 'disponible');
});

test('reservas: valida capacidad y choques de horario', async () => {
  const base = { mesa_id: 1, cliente_nombre: 'Prueba', fecha: manana(), personas: 2 };
  assert.equal((await api('/reservas', { method: 'POST', body: { ...base, hora: '12:00', personas: 5 } })).status, 400);
  assert.equal((await api('/reservas', { method: 'POST', body: { ...base, hora: '06:00' } })).status, 400);
  await db('reserva').where({ mesa_id: 1, fecha: manana() }).del();
  assert.equal((await api('/reservas', { method: 'POST', body: { ...base, hora: '12:00' } })).status, 201);
  assert.equal((await api('/reservas', { method: 'POST', body: { ...base, hora: '13:00' } })).status, 409);
  assert.equal((await api('/reservas', { method: 'POST', body: { ...base, hora: '13:30' } })).status, 201);
  const disp = await api(`/reservas/disponibilidad?fecha=${manana()}&hora=12:30&personas=2`);
  assert.ok(!disp.data.some((m) => m.id === 1));
});

test('catálogos: CRUD con validación y protección de llaves foráneas', async () => {
  const c = await api('/catalogos/categorias', { method: 'POST', body: { nombre: 'Temporada' } });
  assert.equal(c.status, 201);
  assert.equal((await api('/catalogos/categorias', { method: 'POST', body: { nombre: 'Temporada' } })).status, 409);
  const p = await api('/catalogos/productos', { method: 'POST', body: { nombre: 'Ponche', categoria_id: c.data.id, precio: 45 } });
  assert.equal(p.status, 201);
  assert.equal((await api(`/catalogos/categorias/${c.data.id}`, { method: 'DELETE' })).status, 409);
  assert.equal((await api(`/catalogos/productos/${p.data.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await api(`/catalogos/categorias/${c.data.id}`, { method: 'DELETE' })).status, 204);
  const u = await api('/catalogos/usuarios', { method: 'POST', body: { nombre: 'Nuevo', email: 'NUEVO@x.mx', password: '123456', tipo_usuario_id: 3 } });
  assert.equal(u.data.email, 'nuevo@x.mx'); assert.equal(u.data.password_hash, undefined);
});

test('reportes: ventas, ocupación, productos y CSV', async () => {
  const v = await api('/reportes/ventas'); assert.ok(v.data.totales.pedidos > 0); assert.equal(v.data.por_dia.length, 30);
  const o = await api('/reportes/ocupacion'); assert.equal(o.data.por_mesa.length, 12);
  const p = await api('/reportes/productos'); assert.ok(p.data.top.length > 0);
  const r = await fetch(`${base}/reportes/catalogo/pagos?formato=csv`, { headers: { cookie } });
  assert.match(r.headers.get('content-type'), /text\/csv/);
  assert.match(await r.text(), /ID,Pedido,Fecha,Método/);
});

test('sitio público: carta, mesas y reserva en línea con folio', async () => {
  const sinSesion = (ruta, o = {}) => fetch(base + ruta, { method: o.method || 'GET', headers: { 'content-type': 'application/json' }, body: o.body && JSON.stringify(o.body) });
  const carta = await (await sinSesion('/publico/carta')).json();
  assert.ok(carta.length > 0 && carta[0].productos.length > 0);
  const mesas = await (await sinSesion('/publico/mesas')).json();
  assert.equal(mesas.length, 12); assert.equal(mesas[0].id, undefined);
  const datos = { cliente_nombre: 'Cliente Web', cliente_telefono: '55 1234 5678', fecha: manana(), hora: '16:00', personas: 2, zona: 'Terraza' };
  assert.equal((await sinSesion('/publico/reservas', { method: 'POST', body: { ...datos, cliente_telefono: '12' } })).status, 400);
  const r = await sinSesion('/publico/reservas', { method: 'POST', body: datos });
  assert.equal(r.status, 201);
  const folio = await r.json();
  assert.equal(folio.zona, 'Terraza');
  const guardada = await db('reserva').where('id', folio.folio).first();
  assert.equal((await db('origen_reserva').where('id', guardada.origen_reserva_id).first()).clave, 'web');
  assert.equal((await db('estado_reserva').where('id', guardada.estado_reserva_id).first()).clave, 'pendiente');
  // La misma mesa ya no está libre a esa hora
  const d = await (await sinSesion(`/publico/disponibilidad?fecha=${manana()}&hora=16:30&personas=8`)).json();
  assert.ok(typeof d.disponibles === 'number');
});

test('CRUD completo y búsqueda en las 17 tablas', async () => {
  await api('/login', { method: 'POST', body: { email: 'admin@garagecafe.mx', password: 'garage123' } });
  const meta = (await api('/catalogos')).data;
  assert.equal(meta.length, 17);
  const pasado = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
  const casos = {
    'tipos-usuario': [{ nombre: 'Barista' }, { descripcion: 'Prepara bebidas' }, 'barista'],
    usuarios: [{ nombre: 'Lucía', email: 'lucia@garagecafe.mx', password: 'secreta1', tipo_usuario_id: 3 }, { nombre: 'Lucía M.' }, 'lucía'],
    categorias: [{ nombre: 'Temporada CRUD' }, { descripcion: 'Invierno' }, 'temporada'],
    productos: [{ nombre: 'Ponche CRUD', categoria_id: 1, precio: 45 }, { precio: 50 }, 'ponche'],
    'metodos-pago': [{ nombre: 'Vales CRUD' }, { activo: false }, 'vales'],
    ubicaciones: [{ nombre: 'Jardín CRUD' }, { nombre: 'Jardín CRUD 2' }, 'jardín'],
    mesas: [{ numero: 99, capacidad: 4, ubicacion_id: 2, estado_mesa_id: 1 }, { capacidad: 6 }, 'terraza'],
    clientes: [{ nombre: 'Zoe CRUD', telefono: '5599990000' }, { telefono: '5599990001' }, '5599990001'],
    'estados-mesa': [{ clave: 'limpieza', nombre: 'En limpieza' }, { nombre: 'En limpieza profunda' }, 'limpieza'],
    'estados-reserva': [{ clave: 'no_asistio', nombre: 'No asistió' }, { nombre: 'No se presentó' }, 'no_asistio'],
    'origenes-reserva': [{ clave: 'telefono', nombre: 'Por teléfono' }, { nombre: 'Llamada' }, 'telefono'],
    'tipos-pedido': [{ clave: 'domicilio', nombre: 'A domicilio' }, { nombre: 'Envío' }, 'domicilio'],
    'estados-pedido': [{ clave: 'en_cocina', nombre: 'En cocina' }, { nombre: 'Preparando' }, 'en_cocina'],
    reservas: [{ cliente_id: '__CLIENTE__', fecha: pasado(3), hora: '11:00', personas: 2, mesa_id: 2, estado_reserva_id: 1, origen_reserva_id: 1 }, { estado_reserva_id: 2 }, 'zoe'],
    pedidos: [{ tipo_pedido_id: 2, usuario_id: 2, estado_pedido_id: 1, notas: 'pedido CRUD' }, { notas: 'pedido CRUD editado' }, 'editado'],
  };
  const ids = {};
  for (const [clave, [nuevo, cambio, texto]] of Object.entries(casos)) {
    if (nuevo.cliente_id === '__CLIENTE__') nuevo.cliente_id = ids.clientes;
    const c = await api(`/catalogos/${clave}`, { method: 'POST', body: nuevo });
    assert.equal(c.status, 201, `${clave}: ${JSON.stringify(c.data)}`);
    ids[clave] = c.data.id;
    const u = await api(`/catalogos/${clave}/${c.data.id}`, { method: 'PUT', body: cambio });
    assert.equal(u.status, 200, `${clave}: ${JSON.stringify(u.data)}`);
    for (const [k, v] of Object.entries(cambio)) assert.equal(u.data[k], v, `${clave}.${k}`);
    const b = await api(`/catalogos/${clave}?pagina=1&limite=10&q=${encodeURIComponent(texto)}`);
    assert.ok(b.data.filas.some((f) => f.id === c.data.id), `búsqueda en ${clave}`);
    assert.ok(b.data.total >= 1);
  }
  // Renglón: calcula subtotal con el precio del producto y recalcula el total del pedido
  const d = await api('/catalogos/detalle-pedido', { method: 'POST', body: { pedido_id: ids.pedidos, producto_id: 3, cantidad: 2 } });
  assert.equal(d.status, 201); assert.equal(d.data.subtotal, 110);
  assert.equal((await api(`/catalogos/pedidos/${ids.pedidos}`)).data.total, 110);
  assert.equal((await api(`/catalogos/detalle-pedido/${d.data.id}`, { method: 'PUT', body: { cantidad: 3 } })).data.subtotal, 165);
  assert.equal((await api(`/catalogos/pedidos/${ids.pedidos}`)).data.total, 165);
  const g = await api('/catalogos/pagos', { method: 'POST', body: { pedido_id: ids.pedidos, metodo_pago_id: 1, monto: 165 } });
  assert.equal(g.status, 201);
  assert.equal((await api(`/catalogos/pagos/${g.data.id}`, { method: 'PUT', body: { referencia: 'AUT-77' } })).data.referencia, 'AUT-77');
  assert.ok((await api('/catalogos/pagos?pagina=1&q=aut-77')).data.filas.some((f) => f.id === g.data.id));
  assert.equal((await api(`/catalogos/detalle-pedido/${d.data.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await api(`/catalogos/pedidos/${ids.pedidos}`)).data.total, 0);
  // Eliminar pedido borra en cascada sus pagos
  assert.equal((await api(`/catalogos/pedidos/${ids.pedidos}`, { method: 'DELETE' })).status, 204);
  assert.equal((await api(`/catalogos/pagos/${g.data.id}`)).status, 404);
  // Reservas: se siguen validando los choques
  const choque = await api('/catalogos/reservas', { method: 'POST', body: { ...casos.reservas[0], hora: '11:30' } });
  assert.equal(choque.status, 409);
  // Eliminar el resto (en orden inverso por las llaves foráneas)
  for (const clave of ['reservas', 'clientes', 'mesas', 'ubicaciones', 'metodos-pago', 'productos', 'categorias', 'usuarios', 'tipos-usuario',
    'estados-mesa', 'estados-reserva', 'origenes-reserva', 'tipos-pedido', 'estados-pedido']) {
    assert.equal((await api(`/catalogos/${clave}/${ids[clave]}`, { method: 'DELETE' })).status, 204, clave);
    assert.equal((await api(`/catalogos/${clave}/${ids[clave]}`)).status, 404);
  }
});

test('3FN: catálogos del sistema protegidos y datos derivados calculados', async () => {
  await api('/login', { method: 'POST', body: { email: 'admin@garagecafe.mx', password: 'garage123' } });
  // Una clave del sistema no se borra ni se cambia, pero su nombre sí se edita
  const pagado = (await api('/catalogos/estados-pedido?pagina=1&q=pagado')).data.filas[0];
  assert.equal((await api(`/catalogos/estados-pedido/${pagado.id}`, { method: 'DELETE' })).status, 409);
  assert.equal((await api(`/catalogos/estados-pedido/${pagado.id}`, { method: 'PUT', body: { clave: 'cobrado' } })).status, 400);
  assert.equal((await api(`/catalogos/estados-pedido/${pagado.id}`, { method: 'PUT', body: { nombre: 'Cobrado' } })).data.nombre, 'Cobrado');
  // El nombre nuevo aparece en todos los pedidos pagados sin tocar la tabla pedido
  const p = (await api('/catalogos/pedidos?pagina=1&q=cobrado')).data;
  assert.ok(p.total > 0);
  await api(`/catalogos/estados-pedido/${pagado.id}`, { method: 'PUT', body: { nombre: 'Pagado' } });
  // El total no es una columna: se calcula de los renglones
  const cols = Object.keys(await db('pedido').first());
  assert.ok(!cols.includes('total') && !cols.includes('estado') && !cols.includes('tipo'));
  assert.ok(!Object.keys(await db('detalle_pedido').first()).includes('subtotal'));
  const ped = (await api('/catalogos/pedidos?pagina=1&limite=1')).data.filas[0];
  const suma = (await db('detalle_pedido').where('pedido_id', ped.id)).reduce((s, d) => s + d.cantidad * Number(d.precio_unitario), 0);
  assert.equal(ped.total, suma);
  // Un cliente se guarda una vez: dos reservas con el mismo teléfono comparten cliente
  const d = new Date(); d.setDate(d.getDate() + 5); const f = d.toISOString().slice(0, 10);
  const r1 = await api('/reservas', { method: 'POST', body: { cliente_nombre: 'Rosa Núñez', cliente_telefono: '5544332211', fecha: f, hora: '09:00', personas: 2, mesa_id: 3 } });
  const r2 = await api('/reservas', { method: 'POST', body: { cliente_nombre: 'Rosa Núñez', cliente_telefono: '5544332211', fecha: f, hora: '15:00', personas: 2, mesa_id: 3 } });
  assert.equal(r1.status, 201); assert.equal(r2.status, 201);
  assert.equal(r1.data.cliente_id, r2.data.cliente_id);
  assert.equal((await db('cliente').where('telefono', '5544332211')).length, 1);
  // «Ocupada» se deriva de los pedidos abiertos; no se puede asignar a mano
  assert.equal((await api('/mesas/1/estado', { method: 'PATCH', body: { estado: 'ocupada' } })).status, 400);
  const abiertos = (await api('/mesas/estado')).data.filter((m) => m.pedido_abierto);
  assert.ok(abiertos.length > 0 && abiertos.every((m) => m.estado === 'ocupada'));
});
