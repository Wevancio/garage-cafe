// Definición de catálogos (tareas 20–29 del plan). Cada entrada genera un CRUD.
// tipo: texto | numero | dinero | booleano | email | password | ref | opcion | fecha | hora
const CATALOGOS = {
  'tipos-usuario': {
    tabla: 'tipo_usuario', titulo: 'Tipos de usuario', singular: 'Tipo de usuario',
    escritura: ['Administrador'], lectura: ['Administrador'],
    campos: [
      { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 50 },
      { campo: 'descripcion', titulo: 'Descripción', tipo: 'texto', max: 200 },
    ],
  },
  usuarios: {
    tabla: 'usuario', titulo: 'Usuarios', singular: 'Usuario',
    escritura: ['Administrador'], lectura: ['Administrador'],
    campos: [
      { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 100 },
      { campo: 'email', titulo: 'Correo', tipo: 'email', requerido: true, max: 120 },
      { campo: 'password', titulo: 'Contraseña', tipo: 'password', requeridoAlCrear: true, min: 6, soloEscritura: true },
      { campo: 'tipo_usuario_id', titulo: 'Tipo de usuario', tipo: 'ref', ref: 'tipo_usuario', etiqueta: 'nombre', requerido: true },
      { campo: 'activo', titulo: 'Activo', tipo: 'booleano', defecto: true },
    ],
  },
  categorias: {
    tabla: 'categoria', titulo: 'Categorías', singular: 'Categoría',
    escritura: ['Administrador'], lectura: ['Cajero', 'Mesero'],
    campos: [
      { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 60 },
      { campo: 'descripcion', titulo: 'Descripción', tipo: 'texto', max: 200 },
      { campo: 'activo', titulo: 'Activa', tipo: 'booleano', defecto: true },
    ],
  },
  productos: {
    tabla: 'producto', titulo: 'Productos', singular: 'Producto',
    escritura: ['Administrador'], lectura: ['Cajero', 'Mesero'],
    campos: [
      { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 100 },
      { campo: 'categoria_id', titulo: 'Categoría', tipo: 'ref', ref: 'categoria', etiqueta: 'nombre', requerido: true },
      { campo: 'precio', titulo: 'Precio', tipo: 'dinero', requerido: true, min: 0 },
      { campo: 'descripcion', titulo: 'Descripción', tipo: 'texto', max: 255 },
      { campo: 'disponible', titulo: 'Disponible', tipo: 'booleano', defecto: true },
    ],
  },
  'metodos-pago': {
    tabla: 'metodo_pago', titulo: 'Métodos de pago', singular: 'Método de pago',
    escritura: ['Administrador'], lectura: ['Cajero', 'Mesero'],
    campos: [
      { campo: 'nombre', titulo: 'Nombre', tipo: 'texto', requerido: true, max: 50 },
      { campo: 'activo', titulo: 'Activo', tipo: 'booleano', defecto: true },
    ],
  },
  mesas: {
    tabla: 'mesa', titulo: 'Mesas', singular: 'Mesa',
    escritura: ['Administrador'], lectura: ['Cajero', 'Mesero'],
    campos: [
      { campo: 'numero', titulo: 'Número', tipo: 'numero', requerido: true, min: 1 },
      { campo: 'capacidad', titulo: 'Capacidad', tipo: 'numero', requerido: true, min: 1, max: 20 },
      { campo: 'ubicacion', titulo: 'Ubicación', tipo: 'opcion', opciones: ['Interior', 'Terraza', 'Barra'] },
      { campo: 'estado', titulo: 'Estado', tipo: 'opcion', opciones: ['disponible', 'ocupada', 'reservada', 'fuera_servicio'], defecto: 'disponible' },
    ],
  },
};

module.exports = CATALOGOS;
