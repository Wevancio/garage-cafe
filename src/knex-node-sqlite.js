// Cliente de Knex sobre el SQLite integrado en Node (node:sqlite, Node 22.13+).
// Se usa cuando el módulo nativo better-sqlite3 no se pudo instalar (por ejemplo,
// en Windows con una versión de Node sin binario precompilado).
const Client_BetterSQLite3 = require('knex/lib/dialects/better-sqlite3');

// node:sqlite avisa que es experimental; ese aviso no aporta nada aquí.
const emitir = process.emitWarning;
process.emitWarning = function (aviso, ...resto) {
  if (String(aviso?.message || aviso).includes('SQLite is an experimental feature')) return;
  return emitir.call(process, aviso, ...resto);
};

const LECTURA = /^\s*(select|pragma|with|explain|values)\b|\breturning\b/i;

class Client_NodeSQLite extends Client_BetterSQLite3 {
  _driver() {
    return require('node:sqlite');
  }

  async acquireRawConnection() {
    return new this.driver.DatabaseSync(this.connectionSettings.filename);
  }

  async destroyRawConnection(connection) {
    return connection.close();
  }

  async _query(connection, obj) {
    if (!obj.sql) throw new Error('The query is empty');
    if (!connection) throw new Error('No connection provided');
    const statement = connection.prepare(obj.sql);
    const bindings = this._formatBindings(obj.bindings);
    const lee = typeof statement.columns === 'function' ? statement.columns().length > 0 : LECTURA.test(obj.sql);
    if (lee) {
      obj.response = statement.all(...bindings).map((fila) => ({ ...fila }));
      return obj;
    }
    const r = statement.run(...bindings);
    obj.response = r;
    obj.context = { lastID: Number(r.lastInsertRowid), changes: Number(r.changes) };
    return obj;
  }
}

Object.assign(Client_NodeSQLite.prototype, { driverName: 'node:sqlite' });

module.exports = Client_NodeSQLite;
