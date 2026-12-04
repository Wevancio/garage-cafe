// Tablas administrables: definición compartida + reglas de negocio del servidor (esquema 3FN).
const db = require('./db');
const { CATALOGOS, UNICOS } = require('../public/js/catalogos-def');
const { ErrorValidacion } = require('./util');
const { esDelSistema } = require('./catalogos-sistema');
const { olvidar, totalPedido } = require('./claves');

// Reglas para los catálogos del sistema: sus filas base no se borran ni cambian de clave
function reglasSistema(tabla) {
  return {
    async validar(fila, { id, creando }) {
      fila.clave = String(fila.clave || '').trim().toLowerCase().replace(/\s+/g, '_');
      if (!/^[a-z0-9_]+$/.test(fila.clave)) throw new ErrorValidacion('La clave solo admite minúsculas, números y guion bajo');
      if (!creando) {
        const antes = await db(tabla).where('id', id).first();
        if (esDelSistema(tabla, antes.clave) && antes.clave !== fila.clave) {
          throw new ErrorValidacion(`«${antes.clave}» es una clave del sistema y no se puede cambiar (sí puedes cambiar el nombre)`);
        }
      }
      return fila;
    },
    async eliminar(trx, id) {
      const fila = await trx(tabla).where('id', id).first();
      if (esDelSistema(tabla, fila.clave)) throw new ErrorValidacion(`«${fila.nombre}» es parte del sistema y no se puede eliminar`, 409);
      return trx(tabla).where('id', id).del();
    },
    async despues() { olvidar(tabla); },
    avisoEliminar: 'Los valores del sistema no se pueden eliminar.',
  };
}

const REGLAS = {
  reservas: {
    // Mismas reglas que la agenda: capacidad, horario y choques de 90 min
    async validar(fila, { id }) {
      const reservas = require('./routes/reservas');
      return reservas.validar(fila, id);
    },
  },
  pedidos: {
    // total = suma de los renglones (no se guarda)
    calculados: (alias) => [totalPedido(alias)],
    async validar(fila, { creando }) {
      const tp = await db('tipo_pedido').where('id', fila.tipo_pedido_id).first();
      if (tp.clave === 'llevar') fila.mesa_id = null;
      else if (!fila.mesa_id) throw new ErrorValidacion('Un pedido en mesa necesita mesa');
      if (!fila.fecha) { if (creando) fila.fecha = new Date(); else delete fila.fecha; }
      return fila;
    },
    // Borra en cascada sus renglones y pagos
    async eliminar(trx, id) {
      await trx('pago').where('pedido_id', id).del();
      await trx('detalle_pedido').where('pedido_id', id).del();
      return trx('pedido').where('id', id).del();
    },
    avisoEliminar: 'Se eliminarán también sus productos y pagos.',
  },
  'detalle-pedido': {
    // subtotal = cantidad × precio_unitario (no se guarda)
    calculados: (alias) => [db.raw(`${alias}.cantidad * ${alias}.precio_unitario as subtotal`)],
    async validar(fila) {
      if (fila.precio_unitario == null) fila.precio_unitario = Number((await db('producto').where('id', fila.producto_id).first()).precio);
      return fila;
    },
  },
  pagos: {
    async validar(fila, { creando }) {
      if (!fila.fecha) { if (creando) fila.fecha = new Date(); else delete fila.fecha; }
      return fila;
    },
  },
};
for (const [clave, def] of Object.entries(CATALOGOS)) {
  if (def.grupo === 'Catálogos del sistema') Object.assign(def, reglasSistema(def.tabla));
}
for (const [clave, reglas] of Object.entries(REGLAS)) Object.assign(CATALOGOS[clave], reglas);

module.exports = { CATALOGOS, UNICOS };
