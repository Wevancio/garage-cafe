// Definición de las 17 tablas administrables (esquema en 3FN) (CRUD genérico).
// La comparten el servidor (src/catalogos.js) y el modo demo sin servidor (js/demo-api.js).
//
// tipo: texto | numero | dinero | booleano | email | password | ref | opcion | fecha | hora | fechahora
// - ref:        llave foránea; `etiqueta` es la columna que se muestra. Con `entrada: 'numero'` se captura
//               el id a mano (tablas grandes como pedido).
// - soloLectura: se muestra pero lo calcula el sistema (totales, subtotales).
// - soloEscritura: se captura pero nunca se muestra (contraseñas).
// busqueda: columnas de texto (o refs, por su etiqueta) donde busca `?q=`. Un número también busca por id.
(function (raiz) {
  const ADMIN = ['Administrador'];
  const TODOS = ['Cajero', 'Mesero'];

  // Catálogos del sistema (clave fija que usa el código + nombre visible editable)
  const sistema = (tabla, titulo, singular) => ({
    tabla, titulo, singular, grupo: 'Catálogos del sistema', escritura: ADMIN, lectura: TODOS, busqueda: ['clave', 'nombre'],
    campos: [
      { campo: 'clave', titulo: 'Clave', tipo: 'texto', requerido: true, max: 20, ayuda: 'Identificador interno (minúsculas, sin espacios)' },
      { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 50 },
    ],
  });

  const CATALOGOS = {
    'tipos-usuario': {
      tabla: 'tipo_usuario', titulo: 'Tipos de usuario', singular: 'Tipo de usuario', grupo: 'Catálogos',
      escritura: ADMIN, lectura: ADMIN, busqueda: ['nombre', 'descripcion'],
      campos: [
        { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 50 },
        { campo: 'descripcion', titulo: 'Descripción', tipo: 'texto', max: 200 },
      ],
    },
    usuarios: {
      tabla: 'usuario', titulo: 'Usuarios', singular: 'Usuario', grupo: 'Catálogos',
      escritura: ADMIN, lectura: ADMIN, busqueda: ['nombre', 'email', 'tipo_usuario_id'],
      campos: [
        { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 100 },
        { campo: 'email', titulo: 'Correo', tipo: 'email', requerido: true, max: 120 },
        { campo: 'password', titulo: 'Contraseña', tipo: 'password', requeridoAlCrear: true, min: 6, soloEscritura: true },
        { campo: 'tipo_usuario_id', titulo: 'Tipo de usuario', tipo: 'ref', ref: 'tipo_usuario', catalogo: 'tipos-usuario', etiqueta: 'nombre', requerido: true },
        { campo: 'activo', titulo: 'Activo', tipo: 'booleano', defecto: true },
      ],
    },
    categorias: {
      tabla: 'categoria', titulo: 'Categorías', singular: 'Categoría', grupo: 'Catálogos',
      escritura: ADMIN, lectura: TODOS, busqueda: ['nombre', 'descripcion'],
      campos: [
        { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 60 },
        { campo: 'descripcion', titulo: 'Descripción', tipo: 'texto', max: 200 },
        { campo: 'activo', titulo: 'Activa', tipo: 'booleano', defecto: true },
      ],
    },
    productos: {
      tabla: 'producto', titulo: 'Productos', singular: 'Producto', grupo: 'Catálogos',
      escritura: ADMIN, lectura: TODOS, busqueda: ['nombre', 'descripcion', 'categoria_id'],
      campos: [
        { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 100 },
        { campo: 'categoria_id', titulo: 'Categoría', tipo: 'ref', ref: 'categoria', catalogo: 'categorias', etiqueta: 'nombre', requerido: true },
        { campo: 'precio', titulo: 'Precio', tipo: 'dinero', requerido: true, min: 0 },
        { campo: 'descripcion', titulo: 'Descripción', tipo: 'texto', max: 255 },
        { campo: 'disponible', titulo: 'Disponible', tipo: 'booleano', defecto: true },
      ],
    },
    'metodos-pago': {
      tabla: 'metodo_pago', titulo: 'Métodos de pago', singular: 'Método de pago', grupo: 'Catálogos',
      escritura: ADMIN, lectura: TODOS, busqueda: ['nombre'],
      campos: [
        { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 50 },
        { campo: 'activo', titulo: 'Activo', tipo: 'booleano', defecto: true },
      ],
    },
    mesas: {
      tabla: 'mesa', titulo: 'Mesas', singular: 'Mesa', grupo: 'Catálogos',
      escritura: ADMIN, lectura: TODOS, busqueda: ['ubicacion_id', 'estado_mesa_id'],
      campos: [
        { campo: 'numero', titulo: 'Número', tipo: 'numero', requerido: true, min: 1 },
        { campo: 'capacidad', titulo: 'Capacidad', tipo: 'numero', requerido: true, min: 1, max: 20 },
        { campo: 'ubicacion_id', titulo: 'Ubicación', tipo: 'ref', ref: 'ubicacion', catalogo: 'ubicaciones', etiqueta: 'nombre' },
        { campo: 'estado_mesa_id', titulo: 'Estado', tipo: 'ref', ref: 'estado_mesa', catalogo: 'estados-mesa', etiqueta: 'nombre', requerido: true, defecto: 1,
          ayuda: '«Ocupada» no se elige: se calcula cuando la mesa tiene un pedido abierto' },
      ],
    },
    ubicaciones: {
      tabla: 'ubicacion', titulo: 'Ubicaciones', singular: 'Ubicación', grupo: 'Catálogos',
      escritura: ADMIN, lectura: TODOS, busqueda: ['nombre'],
      campos: [{ campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 50 }],
    },
    clientes: {
      tabla: 'cliente', titulo: 'Clientes', singular: 'Cliente', grupo: 'Registros',
      escritura: TODOS, lectura: TODOS, busqueda: ['nombre', 'telefono'],
      campos: [
        { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 100 },
        { campo: 'telefono', titulo: 'Teléfono', tipo: 'texto', max: 20 },
      ],
    },
    reservas: {
      tabla: 'reserva', titulo: 'Reservas', singular: 'Reserva', grupo: 'Registros', orden: 'desc',
      escritura: TODOS, lectura: TODOS, busqueda: ['cliente_id', 'estado_reserva_id', 'origen_reserva_id', 'notas'],
      campos: [
        { campo: 'cliente_id', titulo: 'Cliente', tipo: 'ref', ref: 'cliente', catalogo: 'clientes', etiqueta: 'nombre', requerido: true },
        { campo: 'fecha', titulo: 'Fecha', tipo: 'fecha', requerido: true },
        { campo: 'hora', titulo: 'Hora', tipo: 'hora', requerido: true },
        { campo: 'personas', titulo: 'Personas', tipo: 'numero', requerido: true, min: 1, max: 20 },
        { campo: 'mesa_id', titulo: 'Mesa', tipo: 'ref', ref: 'mesa', catalogo: 'mesas', etiqueta: 'numero', requerido: true },
        { campo: 'estado_reserva_id', titulo: 'Estado', tipo: 'ref', ref: 'estado_reserva', catalogo: 'estados-reserva', etiqueta: 'nombre', requerido: true, defecto: 1 },
        { campo: 'origen_reserva_id', titulo: 'Origen', tipo: 'ref', ref: 'origen_reserva', catalogo: 'origenes-reserva', etiqueta: 'nombre', requerido: true, defecto: 1 },
        { campo: 'notas', titulo: 'Notas', tipo: 'texto', max: 255 },
      ],
    },
    pedidos: {
      tabla: 'pedido', titulo: 'Pedidos', singular: 'Pedido', grupo: 'Registros', orden: 'desc',
      escritura: ADMIN, lectura: ['Cajero'], busqueda: ['tipo_pedido_id', 'estado_pedido_id', 'notas', 'usuario_id'],
      campos: [
        { campo: 'fecha', titulo: 'Fecha', tipo: 'fechahora' },
        { campo: 'tipo_pedido_id', titulo: 'Tipo', tipo: 'ref', ref: 'tipo_pedido', catalogo: 'tipos-pedido', etiqueta: 'nombre', requerido: true, defecto: 1 },
        { campo: 'mesa_id', titulo: 'Mesa', tipo: 'ref', ref: 'mesa', catalogo: 'mesas', etiqueta: 'numero' },
        { campo: 'usuario_id', titulo: 'Atendió', tipo: 'ref', ref: 'usuario', catalogo: 'usuarios', etiqueta: 'nombre', requerido: true },
        { campo: 'estado_pedido_id', titulo: 'Estado', tipo: 'ref', ref: 'estado_pedido', catalogo: 'estados-pedido', etiqueta: 'nombre', requerido: true, defecto: 1 },
        { campo: 'total', titulo: 'Total', tipo: 'dinero', soloLectura: true, calculado: true },
        { campo: 'notas', titulo: 'Notas', tipo: 'texto', max: 255 },
      ],
    },
    'detalle-pedido': {
      tabla: 'detalle_pedido', titulo: 'Detalle de pedidos', singular: 'Renglón de pedido', grupo: 'Registros', orden: 'desc',
      escritura: ADMIN, lectura: ['Cajero'], busqueda: ['producto_id'],
      campos: [
        { campo: 'pedido_id', titulo: 'Pedido', tipo: 'ref', ref: 'pedido', etiqueta: 'id', entrada: 'numero', requerido: true },
        { campo: 'producto_id', titulo: 'Producto', tipo: 'ref', ref: 'producto', catalogo: 'productos', etiqueta: 'nombre', requerido: true },
        { campo: 'cantidad', titulo: 'Cantidad', tipo: 'numero', requerido: true, min: 1, max: 99 },
        { campo: 'precio_unitario', titulo: 'Precio unitario', tipo: 'dinero', min: 0, ayuda: 'Vacío = precio actual del producto' },
        { campo: 'subtotal', titulo: 'Subtotal', tipo: 'dinero', soloLectura: true, calculado: true },
      ],
    },
    pagos: {
      tabla: 'pago', titulo: 'Pagos', singular: 'Pago', grupo: 'Registros', orden: 'desc',
      escritura: ADMIN, lectura: ['Cajero'], busqueda: ['referencia', 'metodo_pago_id'],
      campos: [
        { campo: 'pedido_id', titulo: 'Pedido', tipo: 'ref', ref: 'pedido', etiqueta: 'id', entrada: 'numero', requerido: true },
        { campo: 'metodo_pago_id', titulo: 'Método', tipo: 'ref', ref: 'metodo_pago', catalogo: 'metodos-pago', etiqueta: 'nombre', requerido: true },
        { campo: 'monto', titulo: 'Monto', tipo: 'dinero', requerido: true, min: 0 },
        { campo: 'propina', titulo: 'Propina', tipo: 'dinero', min: 0, defecto: 0 },
        { campo: 'referencia', titulo: 'Referencia', tipo: 'texto', max: 60 },
        { campo: 'fecha', titulo: 'Fecha', tipo: 'fechahora' },
      ],
    },
    'estados-mesa': sistema('estado_mesa', 'Estados de mesa', 'Estado de mesa'),
    'estados-reserva': sistema('estado_reserva', 'Estados de reserva', 'Estado de reserva'),
    'origenes-reserva': sistema('origen_reserva', 'Orígenes de reserva', 'Origen de reserva'),
    'tipos-pedido': sistema('tipo_pedido', 'Tipos de pedido', 'Tipo de pedido'),
    'estados-pedido': sistema('estado_pedido', 'Estados de pedido', 'Estado de pedido'),
  };

  // Columnas únicas (se valida antes de guardar)
  const UNICOS = { tipo_usuario: 'nombre', usuario: 'email', categoria: 'nombre', metodo_pago: 'nombre', mesa: 'numero', ubicacion: 'nombre',
    estado_mesa: 'clave', estado_reserva: 'clave', origen_reserva: 'clave', tipo_pedido: 'clave', estado_pedido: 'clave' };

  const def = { CATALOGOS, UNICOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = def;
  else raiz.GARAGE_CATALOGOS = def;
})(typeof window !== 'undefined' ? window : globalThis);
