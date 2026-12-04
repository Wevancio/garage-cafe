# ☕ Garage Café: sistema web de punto de venta, mesas y reservas

Aplicación web del **Equipo 1** (José, Sebastián y Edgardo) basada en el plan de trabajo
*Garage Café*. Cubre los tres módulos del plan:

| Módulo | Qué hace |
|---|---|
| **Gestión de Menú y Catálogos** | CRUD de Productos, Categorías, Usuarios, Tipos de usuario, Métodos de pago y Mesas, con validaciones y control de acceso por rol |
| **Gestión de Pedidos y Pagos (Punto de venta)** | Captura de pedidos en mesa o para llevar, edición mientras están abiertos, cobro (efectivo con cambio, tarjeta o transferencia, con propina), cancelación y ticket imprimible |
| **Gestión de Reservas y Mesas** | Agenda por día, disponibilidad según fecha, hora y personas, detección de choques (90 min por reserva), estados (pendiente, confirmada, completada, cancelada) y mapa de mesas en vivo |
| **Sitio público** | Página de la cafetería en `/`: la carta (leída del mismo catálogo del POS), el plano de mesas en vivo y una comanda de reserva en línea que entrega un folio y llega a la agenda del personal marcada como «web» |
| **Reportes y gráficos** | Ventas e ingresos por pedido, ocupación de mesas y reservaciones, productos más vendidos, y un reporte por cada catálogo con exportación a CSV e impresión |

## Inicio rápido

Requisitos: **Node.js 22.13 o superior**.

> **Windows:** si PowerShell dice que «la ejecución de scripts está deshabilitada», usa `npm.cmd install` y `npm.cmd start`, o ejecuta una vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
> Si `better-sqlite3` no se puede compilar (pide Python o Visual Studio), no pasa nada: es opcional y el sistema usa el SQLite integrado en Node (`node:sqlite`).

```bash
git clone <url-del-repositorio> garage-cafe
cd garage-cafe
npm install
cp .env.example .env
npm start
```

Si ya tenías una base de una versión anterior, al arrancar se convierte sola al esquema normalizado (3FN) sin perder datos.

Abre <http://localhost:3000> para ver el **sitio público** y <http://localhost:3000/app/> para la **app del personal**. La primera vez se crean las tablas y se cargan **datos de
demostración**: 20 productos, 12 mesas, unos 45 días de ventas y reservas.

| Usuario | Rol | Contraseña |
|---|---|---|
| `admin@garagecafe.mx` | Administrador (todo) | `garage123` |
| `jose@garagecafe.mx` | Cajero (POS, cobros, reportes) | `garage123` |
| `sebastian@garagecafe.mx`, `edgardo@garagecafe.mx` | Mesero (pedidos, mesas, reservas) | `garage123` |

### Scripts

| Comando | Descripción |
|---|---|
| `npm start` | Inicia el servidor (aplica las migraciones pendientes) |
| `npm run dev` | Igual, pero se reinicia solo al guardar cambios |
| `npm test` | Pruebas automáticas de la API (SQLite en memoria) |
| `npm run migrate` / `npm run seed` | Aplica las migraciones / recarga los datos demo |
| `npm run db:reset` | Borra todo y vuelve a crear la BD con los datos demo |
| `node scripts/generar-sql.js` | Regenera el DDL de cada motor en `docs/sql/` |

## Demo en GitHub Pages

**En línea:** sitio público en <https://wevancio.github.io/garage-cafe/> · app del personal en <https://wevancio.github.io/garage-cafe/app/> (`admin@garagecafe.mx` / `garage123`).

GitHub Pages solo sirve archivos estáticos, así que en `*.github.io` la página corre en **modo demo**: `public/js/demo-api.js` simula la API en el navegador con los mismos datos de ejemplo y las mismas reglas (roles, choques de reservas, folios, reportes, CSV). Lo que cada visitante hace se guarda solo en su navegador y se puede reiniciar desde el aviso inferior. Para probar el modo demo en local, agrega `?demo` a la URL.

Si Pages está configurado como **Deploy from a branch** (raíz de `main`), `index.html` y `app/index.html` en la raíz redirigen a `public/` para que la demo también funcione así.

El flujo `.github/workflows/pages.yml` publica la carpeta `public/` en cada push a `main`. Para activarlo, en GitHub ve a **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Administrar tablas (CRUD)

El esquema está en **tercera forma normal** (17 tablas; detalle y diagrama ER en [docs/BASES_DE_DATOS.md](docs/BASES_DE_DATOS.md#modelo-de-datos-tercera-forma-normal)). En la app, los grupos **Catálogos**, **Registros (tablas)** y **Catálogos del sistema** del menú dan acceso a las 17 tablas, cada una con **buscar** (en el servidor, con paginación de 25), **crear**, **modificar** y **eliminar**. La definición de cada tabla vive en `public/js/catalogos-def.js` (la comparten el servidor y el modo demo) y sus reglas en `src/catalogos.js`:

| Tablas | Quién modifica | Reglas |
|---|---|---|
| Tipos de usuario, Usuarios, Categorías, Productos, Métodos de pago, Mesas, Ubicaciones | Administrador | Nombres/correo/número únicos; no se borra un registro en uso (se desactiva) |
| Clientes, Reservas | Todo el personal | Reservas con las validaciones de la agenda: capacidad, horario 7–21 h y choques de 90 min; un cliente se reutiliza por teléfono |
| Pedidos, Detalle de pedidos, Pagos | Administrador | Total y subtotales calculados (no se guardan); eliminar un pedido borra sus renglones y pagos; precio vacío = precio actual del producto |
| Estados de mesa, Estados de reserva, Orígenes de reserva, Tipos de pedido, Estados de pedido | Administrador | Clave fija + nombre editable; los valores del sistema no se borran ni cambian de clave |

## Base de datos

Por defecto usa **SQLite**, que no requiere instalar nada. También funciona con **PostgreSQL**,
**MySQL/MariaDB** y **SQL Server** cambiando `DB_CLIENT` en `.env`, o con Docker:

```bash
docker compose --profile postgres up --build
```

Los perfiles disponibles son `sqlite`, `postgres`, `mysql` y `sqlserver`. La comparativa, la
recomendación y el diagrama entidad-relación están en
**[docs/BASES_DE_DATOS.md](docs/BASES_DE_DATOS.md)**.

## Arquitectura

```
garage-cafe/
├── knexfile.js            # Selección del motor de BD (DB_CLIENT)
├── migrations/            # Esquema (tarea 19: diagrama de BD)
├── seeds/                 # Datos de demostración
├── src/
│   ├── server.js          # Arranque: migra, siembra si está vacía y escucha
│   ├── app.js             # Express: sesión, rutas y manejo de errores
│   ├── auth.js            # Login con bcrypt y permisos por rol
│   ├── catalogos.js       # Definición declarativa de los catálogos
│   └── routes/
│       ├── catalogos.js   # CRUD genérico     → /api/catalogos/:catalogo
│       ├── pedidos.js     # POS y pagos       → /api/pedidos
│       ├── reservas.js    # Reservas          → /api/reservas
│       ├── mesas.js       # Mapa de mesas     → /api/mesas
│       └── reportes.js    # Reportes          → /api/reportes
├── public/
│   ├── index.html         # Sitio público (carta, mesas, reserva en línea)
│   ├── app/index.html     # App del personal
│   ├── css/               # tokens.css (compartido), sitio.css, app.css
│   ├── js/                # sitio.js, app.js
│   └── fonts/             # Archivo (variable, autoalojada)
├── test/                  # Pruebas (node:test)
└── docs/                  # Alternativas de BD y DDL por motor
```

- **Backend:** Node.js, Express 5, Knex, express-session y bcryptjs.
- **Frontend:** JavaScript sin framework, adaptable a móvil y con modo oscuro automático en la
  app. Las gráficas usan Chart.js.
- **Diseño:** sistema visual «Talonario de comandas», documentado en [DESIGN.md](DESIGN.md).
- **Seguridad:** contraseñas con bcrypt, sesión en cookie `httpOnly`, permisos validados en el
  servidor, consultas parametrizadas y salida HTML escapada.

### API principal

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/publico/carta`, `/api/publico/mesas`, `/api/publico/disponibilidad` | Sitio público, sin sesión |
| `POST` | `/api/publico/reservas` | Reserva en línea: asigna la mesa más chica que quepa y devuelve el folio (máximo 8 por hora por IP) |
| `POST` | `/api/login`, `/api/logout` | Iniciar o cerrar sesión |
| `GET/POST/PUT/DELETE` | `/api/catalogos/:tabla[/:id]` | CRUD de las 17 tablas (`tipos-usuario`, `usuarios`, `categorias`, `productos`, `metodos-pago`, `mesas`, `ubicaciones`, `clientes`, `reservas`, `pedidos`, `detalle-pedido`, `pagos`, `estados-mesa`, `estados-reserva`, `origenes-reserva`, `tipos-pedido`, `estados-pedido`). Búsqueda y paginación con `?q=texto&pagina=1&limite=25` |
| `GET/POST` | `/api/pedidos` | Listar (`?estado=&desde=&hasta=`) o crear `{tipo, mesa_id, items:[{producto_id,cantidad}]}` |
| `PUT` | `/api/pedidos/:id/items` | Reemplazar los productos de un pedido abierto |
| `POST` | `/api/pedidos/:id/pagar` | `{metodo_pago_id, propina, recibido, referencia}` |
| `POST` | `/api/pedidos/:id/cancelar` | Cancelar el pedido y liberar la mesa |
| `GET/POST/PUT/DELETE` | `/api/reservas[/:id]` | Agenda (`?fecha=` o `?desde=&hasta=`) |
| `GET` | `/api/reservas/disponibilidad` | `?fecha=&hora=&personas=` |
| `GET`, `PATCH` | `/api/mesas/estado`, `/api/mesas/:id/estado` | Mapa de mesas en vivo |
| `GET` | `/api/reportes/{resumen,ventas,ocupacion,productos}` | Reportes con `?desde=&hasta=` |
| `GET` | `/api/reportes/catalogo/:clave[?formato=csv]` | Reporte por catálogo |

## Correspondencia con el plan de trabajo

| ID del plan | Tarea | Dónde está |
|---|---|---|
| 9, 13, 16 | Menú y Catálogos (RF, CU, DS) | `src/catalogos.js`, `src/routes/catalogos.js`, vista *Catálogos* |
| 10, 14, 17 | Pedidos y Pagos (RF, CU, DS) | `src/routes/pedidos.js`, vistas *Punto de venta* y *Pedidos* |
| 11, 15, 18 | Reservas y Mesas (RF, CU, DS) | `src/routes/reservas.js`, `src/routes/mesas.js`, vistas *Reservas* y *Mesas* |
| 12 | Requerimientos no funcionales | Roles, bcrypt, diseño adaptable, cuatro motores de BD, pruebas |
| 19 | Diagrama de base de datos | `migrations/`, `docs/BASES_DE_DATOS.md` (diagrama ER en 3FN) |
| 20–29 | Catálogos: Usuarios, TipoUsuario, Pedido, DetallePedido, Pago, Productos, Categoría, MetodoPago, Mesa, Reserva | CRUD con búsqueda en las 17 tablas (`/api/catalogos/:tabla`, vista «Administrar tablas») |
| 30–39 | Reportes de cada catálogo | *Reportes → Reportes por catálogo* (CSV e impresión) |
| 40 | Ventas e ingresos por pedido | *Reportes → Ventas e ingresos* |
| 41 | Ocupación de mesas y reservaciones | *Reportes → Ocupación y reservas* |
| 42 | Productos más vendidos del menú | *Reportes → Productos más vendidos* |
| 43–65 | Pruebas de mantenimiento | `test/api.test.js` (base para ampliar) |
