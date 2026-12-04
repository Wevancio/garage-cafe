# Alternativas de base de datos para Garage Café

El sistema usa **Knex.js** como capa de acceso a datos, así que el mismo código, las mismas
migraciones (`migrations/`) y los mismos datos demo (`seeds/`) funcionan en cuatro motores. Cambiar de
motor es cuestión de editar `DB_CLIENT` en `.env`; no hay que tocar código.

| `DB_CLIENT` | Motor | Driver | Estado en este repo |
|---|---|---|---|
| `sqlite` *(por defecto)* | SQLite 3 | `better-sqlite3` | Probado: pruebas automáticas + uso manual |
| `pg` | PostgreSQL 13+ | `pg` | Probado contra PostgreSQL 16: migraciones, datos demo y todos los endpoints |
| `mysql` | MySQL 8 / MariaDB 10.6+ | `mysql2` | Incluido; el DDL se genera bien, pero falta probarlo contra un servidor real |
| `mssql` | SQL Server 2019+ / Azure SQL | `tedious` | Incluido; el DDL se genera bien, pero falta probarlo contra un servidor real |

El DDL de cada motor está en [`docs/sql/`](sql/) (generado con `node scripts/generar-sql.js`), por si
el equipo quiere revisarlo o crear las tablas a mano.

---

## Comparativa

| Criterio | SQLite | PostgreSQL | MySQL / MariaDB | SQL Server | Firebase Firestore / MongoDB |
|---|---|---|---|---|---|
| Instalación | Ninguna (un archivo) | Servidor o nube | Servidor o nube | Servidor (Windows/Linux/Docker) | Solo nube (Firestore) / servidor o Atlas |
| Costo | Gratis | Gratis (open source) | Gratis (open source) | Express gratis (hasta 10 GB), Standard de pago | Capa gratuita, luego pago por uso |
| Usuarios simultáneos | Pocos (un solo escritor a la vez) | Muchos | Muchos | Muchos | Muchos |
| Integridad referencial (FK) | Sí | Sí, muy estricta | Sí (InnoDB) | Sí | No (habría que validarla en el código) |
| Reportes SQL (GROUP BY, ventanas) | Buenos | Excelentes | Buenos | Excelentes | Limitados (agregaciones aparte) |
| Hosting gratuito sugerido | — (vive con la app) | Neon, Supabase, Render | Aiven, TiDB Cloud | Azure SQL (capa gratuita) | Firebase Spark / MongoDB Atlas M0 |
| Herramienta visual | DB Browser for SQLite | pgAdmin, DBeaver | MySQL Workbench, DBeaver | SSMS, Azure Data Studio | Consola web |
| Encaja con el diagrama relacional del plan | Sí | Sí | Sí | Sí | Requiere rediseño (documentos) |

### 1. SQLite (recomendado para desarrollo, la demo y las pruebas)
- **Ventajas:** no hay que instalar nada; la BD es el archivo `data/garage_cafe.sqlite`. Arranca con
  `npm start` y carga los datos demo sola. Es ideal para presentar el proyecto en clase y para las
  pruebas de mantenimiento (tareas 43–65).
- **Desventajas:** un solo escritor a la vez; no conviene si varias cajas y meseros registran
  pedidos al mismo tiempo en producción.

### 2. PostgreSQL (recomendado para producción)
- **Ventajas:** es el motor relacional open source más completo; tiene tipos `numeric` exactos para
  dinero, transacciones robustas, funciones de ventana y `date_trunc` para reportes. Hay hosting
  gratuito (Neon, Supabase, Render).
- **Desventajas:** hay que tener un servidor (o un servicio en la nube) y administrar credenciales.
- **Uso:**
  ```bash
  docker compose --profile postgres up --build
  # o con una BD en la nube, en .env:
  DB_CLIENT=pg
  DATABASE_URL=postgres://usuario:clave@host:5432/garage_cafe
  DB_SSL=true
  ```

### 3. MySQL / MariaDB
- **Ventajas:** es muy común en cursos y en hosting compartido (cPanel, XAMPP); si el equipo ya usa
  phpMyAdmin o Workbench, la curva de aprendizaje es mínima.
- **Desventajas:** es un poco menos estricto que PostgreSQL con tipos y fechas, y algunos reportes
  avanzados necesitan versiones 8+.
- **Uso:** `docker compose --profile mysql up --build`, o con XAMPP:
  ```env
  DB_CLIENT=mysql
  DB_HOST=localhost
  DB_PORT=3306
  DB_USER=root
  DB_PASSWORD=
  DB_NAME=garage_cafe
  ```
  (crea antes la base `garage_cafe` en phpMyAdmin).

### 4. SQL Server
- **Ventajas:** conviene si la escuela o el negocio ya usa herramientas Microsoft (SSMS, Power BI
  para los reportes, Azure). La edición Express es gratuita.
- **Desventajas:** la imagen es pesada (más de 1.5 GB) y hay que crear la base a mano antes de migrar.
- **Uso:**
  ```bash
  docker compose --profile sqlserver up -d sqlserver
  docker compose exec sqlserver /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P Garage_Cafe_2026 -Q "CREATE DATABASE garage_cafe"
  docker compose --profile sqlserver up --build
  ```

### 5. NoSQL (Firebase Firestore o MongoDB): solo como alternativa a considerar
No está implementado. El modelo del plan (Pedido → DetallePedido → Producto, Pago → MetodoPago,
Reserva → Mesa) es claramente relacional, y los reportes de ventas y ocupación dependen de joins y
agregaciones. Con Firestore habría que desnormalizar (por ejemplo, copiar el nombre y el precio del
producto dentro de cada pedido) y mantener contadores para los reportes. Solo vale la pena si se
busca una app móvil con sincronización en tiempo real y sin servidor propio.

---

## Recomendación

1. **Desarrollo, presentación y pruebas:** SQLite (ya viene configurado y no requiere nada).
2. **Producción en la cafetería:** PostgreSQL, en Neon o Supabase (gratis para este volumen) o en
   Docker en una computadora del local.
3. **Si el curso exige MySQL o SQL Server:** basta con cambiar `DB_CLIENT`; las migraciones crean
   las mismas tablas.

## Modelo de datos (tercera forma normal)

El esquema tiene **17 tablas** y cumple la **tercera forma normal (3FN)**. La migración `migrations/20261111000000_esquema_inicial.js` crea una base nueva ya normalizada; `migrations/20261204000000_normalizar_3fn.js` convierte una base creada con el esquema anterior sin perder datos. El DDL de cada motor está en [`docs/sql/`](sql/).

```mermaid
erDiagram
    TIPO_USUARIO ||--o{ USUARIO : clasifica
    USUARIO ||--o{ PEDIDO : registra
    CATEGORIA ||--o{ PRODUCTO : agrupa
    UBICACION ||--o{ MESA : contiene
    ESTADO_MESA ||--o{ MESA : "estado manual"
    CLIENTE ||--o{ RESERVA : hace
    MESA ||--o{ RESERVA : "se reserva"
    ESTADO_RESERVA ||--o{ RESERVA : califica
    ORIGEN_RESERVA ||--o{ RESERVA : "llega por"
    MESA ||--o{ PEDIDO : "se sirve en"
    TIPO_PEDIDO ||--o{ PEDIDO : clasifica
    ESTADO_PEDIDO ||--o{ PEDIDO : califica
    PEDIDO ||--|{ DETALLE_PEDIDO : contiene
    PRODUCTO ||--o{ DETALLE_PEDIDO : "se vende en"
    PEDIDO ||--o{ PAGO : "se liquida con"
    METODO_PAGO ||--o{ PAGO : usa

    TIPO_USUARIO {
        int id PK
        string nombre UK
        string descripcion
    }
    USUARIO {
        int id PK
        string nombre
        string email UK
        string password_hash
        int tipo_usuario_id FK
        bool activo
        timestamp creado_en
    }
    CATEGORIA {
        int id PK
        string nombre UK
        string descripcion
        bool activo
    }
    PRODUCTO {
        int id PK
        string nombre
        string descripcion
        decimal precio
        int categoria_id FK
        bool disponible
    }
    METODO_PAGO {
        int id PK
        string nombre UK
        bool activo
    }
    UBICACION {
        int id PK
        string nombre UK
    }
    ESTADO_MESA {
        int id PK
        string clave UK "disponible, reservada, fuera_servicio"
        string nombre
    }
    MESA {
        int id PK
        int numero UK
        int capacidad
        int ubicacion_id FK
        int estado_mesa_id FK
    }
    CLIENTE {
        int id PK
        string nombre
        string telefono
        timestamp creado_en
    }
    ESTADO_RESERVA {
        int id PK
        string clave UK "pendiente, confirmada, completada, cancelada"
        string nombre
    }
    ORIGEN_RESERVA {
        int id PK
        string clave UK "personal, web"
        string nombre
    }
    RESERVA {
        int id PK
        int cliente_id FK
        int mesa_id FK
        date fecha
        string hora
        int personas
        int estado_reserva_id FK
        int origen_reserva_id FK
        string notas
        timestamp creado_en
    }
    TIPO_PEDIDO {
        int id PK
        string clave UK "mesa, llevar"
        string nombre
    }
    ESTADO_PEDIDO {
        int id PK
        string clave UK "abierto, pagado, cancelado"
        string nombre
    }
    PEDIDO {
        int id PK
        int mesa_id FK "nulo si es para llevar"
        int usuario_id FK
        timestamp fecha
        int tipo_pedido_id FK
        int estado_pedido_id FK
        string notas
    }
    DETALLE_PEDIDO {
        int id PK
        int pedido_id FK
        int producto_id FK
        int cantidad
        decimal precio_unitario "precio al momento de la venta"
    }
    PAGO {
        int id PK
        int pedido_id FK
        int metodo_pago_id FK
        decimal monto
        decimal propina
        string referencia
        timestamp fecha
    }
```

### Cómo se cumple cada forma normal

**1FN: valores atómicos, sin grupos repetidos.** Cada columna guarda un solo valor. Los productos de un pedido no se guardan en una lista dentro de `pedido`, sino como filas de `detalle_pedido`, y los pagos van en filas de `pago`.

**2FN: sin dependencias parciales.** Todas las tablas usan una llave primaria simple (`id`), así que ningún atributo puede depender de solo una parte de la llave. En `detalle_pedido`, `cantidad` y `precio_unitario` dependen del renglón completo, no solo del pedido o solo del producto.

**3FN: sin dependencias transitivas ni datos derivados.** Ningún atributo no clave depende de otro atributo no clave:

| Antes (desnormalizado) | Problema | Ahora (3FN) |
|---|---|---|
| `mesa.ubicacion` = 'Terraza' (texto) | El mismo texto se repetía en cada mesa; renombrar «Terraza» obligaba a editar todas | Tabla `ubicacion` + `mesa.ubicacion_id` |
| `mesa.estado` = 'ocupada' / 'disponible'… | Valores de texto libres; «ocupada» además duplicaba un hecho que ya está en `pedido` | Tabla `estado_mesa` para el estado manual (disponible, reservada, fuera de servicio); «ocupada» **se calcula**: la mesa tiene un pedido abierto |
| `reserva.cliente_nombre`, `reserva.cliente_telefono` | El nombre dependía del cliente, no de la reserva (`reserva → teléfono → nombre`): dependencia transitiva; un cliente con 10 reservas aparecía 10 veces | Tabla `cliente` + `reserva.cliente_id`; si el teléfono ya existe se reutiliza el cliente |
| `reserva.estado`, `reserva.origen` (texto) | Texto repetido sin catálogo | Tablas `estado_reserva` y `origen_reserva` |
| `pedido.tipo`, `pedido.estado` (texto) | Texto repetido sin catálogo | Tablas `tipo_pedido` y `estado_pedido` |
| `pedido.total` | Dato derivado: es la suma de sus renglones y podía quedar desincronizado | Se elimina; el total se calcula con `SUM(cantidad * precio_unitario)` |
| `detalle_pedido.subtotal` | Dato derivado: `cantidad × precio_unitario` | Se elimina; se calcula al consultar |

**Decisiones de diseño**
- `detalle_pedido.precio_unitario` **no** es redundante con `producto.precio`: guarda el precio del momento de la venta, para que cambiar el precio de un producto no altere los pedidos ni los reportes históricos.
- `pago.monto` tampoco es derivado: registra el hecho de cuánto se cobró (podría haber pagos parciales o divididos).
- Los catálogos de estados, tipos y orígenes tienen una `clave` fija que usa el código (`pagado`, `web`…) y un `nombre` que ve el usuario. Desde la app se puede cambiar el nombre (p. ej. «Pagado» → «Cobrado») y el cambio aparece en todos los registros sin tocarlos. Las filas del sistema no se pueden borrar ni cambiar de clave, pero se pueden agregar valores nuevos.
- Los catálogos tienen `activo`/`disponible`: un registro que ya se usó no se puede borrar (la llave foránea lo impide y la API responde 409), pero se puede desactivar.
- `reserva.hora` es texto `HH:MM` y `reserva.fecha` es `date`, porque así se comportan igual en los cuatro motores. Una reserva ocupa la mesa 90 minutos para detectar choques.
