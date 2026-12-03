// Definición de las 10 tablas administrables (CRUD genérico).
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
      escritura: ADMIN, lectura: TODOS, busqueda: ['ubicacion', 'estado'],
      campos: [
        { campo: 'numero', titulo: 'Número', tipo: 'numero', requerido: true, min: 1 },
        { campo: 'capacidad', titulo: 'Capacidad', tipo: 'numero', requerido: true, min: 1, max: 20 },
        { campo: 'ubicacion', titulo: 'Ubicación', tipo: 'opcion', opciones: ['Interior', 'Terraza', 'Barra'] },
        { campo: 'estado', titulo: 'Estado', tipo: 'opcion', opciones: ['disponible', 'ocupada', 'reservada', 'fuera_servicio'], defecto: 'disponible' },
      ],
    },
    reservas: {
      tabla: 'reserva', titulo: 'Reservas', singular: 'Reserva', grupo: 'Registros', orden: 'desc',
      escritura: TODOS, lectura: TODOS, busqueda: ['cliente_nombre', 'cliente_telefono', 'estado', 'origen', 'notas'],
      campos: [
        { campo: 'cliente_nombre', titulo: 'Cliente', tipo: 'texto', requerido: true, max: 100 },
        { campo: 'cliente_telefono', titulo: 'Teléfono', tipo: 'texto', max: 20 },
        { campo: 'fecha', titulo: 'Fecha', tipo: 'fecha', requerido: true },
        { campo: 'hora', titulo: 'Hora', tipo: 'hora', requerido: true },
        { campo: 'personas', titulo: 'Personas', tipo: 'numero', requerido: true, min: 1, max: 20 },
        { campo: 'mesa_id', titulo: 'Mesa', tipo: 'ref', ref: 'mesa', catalogo: 'mesas', etiqueta: 'numero', requerido: true },
        { campo: 'estado', titulo: 'Estado', tipo: 'opcion', opciones: ['pendiente', 'confirmada', 'completada', 'cancelada'], defecto: 'pendiente', requerido: true },
        { campo: 'origen', titulo: 'Origen', tipo: 'opcion', opciones: ['personal', 'web'], defecto: 'personal', requerido: true },
        { campo: 'notas', titulo: 'Notas', tipo: 'texto', max: 255 },
      ],
    },
    pedidos: {
      tabla: 'pedido', titulo: 'Pedidos', singular: 'Pedido', grupo: 'Registros', orden: 'desc',
      escritura: ADMIN, lectura: ['Cajero'], busqueda: ['tipo', 'estado', 'notas', 'usuario_id'],
      campos: [
        { campo: 'fecha', titulo: 'Fecha', tipo: 'fechahora' },
        { campo: 'tipo', titulo: 'Tipo', tipo: 'opcion', opciones: ['mesa', 'llevar'], defecto: 'mesa', requerido: true },
        { campo: 'mesa_id', titulo: 'Mesa', tipo: 'ref', ref: 'mesa', catalogo: 'mesas', etiqueta: 'numero' },
        { campo: 'usuario_id', titulo: 'Atendió', tipo: 'ref', ref: 'usuario', catalogo: 'usuarios', etiqueta: 'nombre', requerido: true },
        { campo: 'estado', titulo: 'Estado', tipo: 'opcion', opciones: ['abierto', 'pagado', 'cancelado'], defecto: 'abierto', requerido: true },
        { campo: 'total', titulo: 'Total', tipo: 'dinero', soloLectura: true },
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
        { campo: 'subtotal', titulo: 'Subtotal', tipo: 'dinero', soloLectura: true },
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
  };

  // Columnas únicas (se valida antes de guardar)
  const UNICOS = { tipo_usuario: 'nombre', usuario: 'email', categoria: 'nombre', metodo_pago: 'nombre', mesa: 'numero' };

  const def = { CATALOGOS, UNICOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = def;
  else raiz.GARAGE_CATALOGOS = def;
})(typeof window !== 'undefined' ? window : globalThis);
