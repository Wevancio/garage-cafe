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

## Modelo de datos

```mermaid
erDiagram
    TIPO_USUARIO ||--o{ USUARIO : clasifica
    USUARIO ||--o{ PEDIDO : registra
    CATEGORIA ||--o{ PRODUCTO : agrupa
    MESA ||--o{ PEDIDO : "se sirve en"
    MESA ||--o{ RESERVA : "se reserva"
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
    MESA {
        int id PK
        int numero UK
        int capacidad
        string ubicacion
        string estado
    }
    RESERVA {
        int id PK
        int mesa_id FK
        string cliente_nombre
        string cliente_telefono
        date fecha
        string hora
        int personas
        string estado
        string notas
    }
    PEDIDO {
        int id PK
        int mesa_id FK "nulo si es para llevar"
        int usuario_id FK
        timestamp fecha
        string tipo "mesa | llevar"
        string estado "abierto | pagado | cancelado"
        decimal total
        string notas
    }
    DETALLE_PEDIDO {
        int id PK
        int pedido_id FK
        int producto_id FK
        int cantidad
        decimal precio_unitario "precio al momento de la venta"
        decimal subtotal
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

**Decisiones de diseño**
- `detalle_pedido.precio_unitario` guarda el precio del momento de la venta, para que cambiar
  el precio de un producto no altere los reportes históricos.
- Los catálogos tienen `activo`/`disponible`: un registro que ya se usó no se puede borrar
  (la llave foránea lo impide y la API responde 409), pero se puede desactivar.
- `reserva.hora` es texto `HH:MM` y `reserva.fecha` es `date`, porque así se comportan igual
  en los cuatro motores. Una reserva ocupa la mesa 90 minutos para detectar choques.
