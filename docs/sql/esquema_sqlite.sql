-- Esquema Garage Café en 3FN para sqlite (generado desde migrations/ con scripts/generar-sql.js)

create table `tipo_usuario` (`id` integer not null primary key autoincrement, `nombre` varchar(50) not null, `descripcion` varchar(200));

create unique index `tipo_usuario_nombre_unique` on `tipo_usuario` (`nombre`);

create table `usuario` (`id` integer not null primary key autoincrement, `nombre` varchar(100) not null, `email` varchar(120) not null, `password_hash` varchar(100) not null, `tipo_usuario_id` integer not null, `activo` boolean not null default '1', `creado_en` datetime default CURRENT_TIMESTAMP, foreign key(`tipo_usuario_id`) references `tipo_usuario`(`id`));

create unique index `usuario_email_unique` on `usuario` (`email`);

create table `categoria` (`id` integer not null primary key autoincrement, `nombre` varchar(60) not null, `descripcion` varchar(200), `activo` boolean not null default '1');

create unique index `categoria_nombre_unique` on `categoria` (`nombre`);

create table `producto` (`id` integer not null primary key autoincrement, `nombre` varchar(100) not null, `descripcion` varchar(255), `precio` float not null, `categoria_id` integer not null, `disponible` boolean not null default '1', foreign key(`categoria_id`) references `categoria`(`id`));

create table `metodo_pago` (`id` integer not null primary key autoincrement, `nombre` varchar(50) not null, `activo` boolean not null default '1');

create unique index `metodo_pago_nombre_unique` on `metodo_pago` (`nombre`);

create table `estado_mesa` (`id` integer not null primary key autoincrement, `clave` varchar(20) not null, `nombre` varchar(50) not null);

create unique index `estado_mesa_clave_unique` on `estado_mesa` (`clave`);

insert into `estado_mesa` (`clave`, `id`, `nombre`) values ('disponible', 1, 'Disponible');

insert into `estado_mesa` (`clave`, `id`, `nombre`) values ('reservada', 2, 'Reservada');

insert into `estado_mesa` (`clave`, `id`, `nombre`) values ('fuera_servicio', 3, 'Fuera de servicio');

create table `estado_reserva` (`id` integer not null primary key autoincrement, `clave` varchar(20) not null, `nombre` varchar(50) not null);

create unique index `estado_reserva_clave_unique` on `estado_reserva` (`clave`);

insert into `estado_reserva` (`clave`, `id`, `nombre`) values ('pendiente', 1, 'Pendiente');

insert into `estado_reserva` (`clave`, `id`, `nombre`) values ('confirmada', 2, 'Confirmada');

insert into `estado_reserva` (`clave`, `id`, `nombre`) values ('completada', 3, 'Completada');

insert into `estado_reserva` (`clave`, `id`, `nombre`) values ('cancelada', 4, 'Cancelada');

create table `origen_reserva` (`id` integer not null primary key autoincrement, `clave` varchar(20) not null, `nombre` varchar(50) not null);

create unique index `origen_reserva_clave_unique` on `origen_reserva` (`clave`);

insert into `origen_reserva` (`clave`, `id`, `nombre`) values ('personal', 1, 'Personal del café');

insert into `origen_reserva` (`clave`, `id`, `nombre`) values ('web', 2, 'Sitio web');

create table `tipo_pedido` (`id` integer not null primary key autoincrement, `clave` varchar(20) not null, `nombre` varchar(50) not null);

create unique index `tipo_pedido_clave_unique` on `tipo_pedido` (`clave`);

insert into `tipo_pedido` (`clave`, `id`, `nombre`) values ('mesa', 1, 'En mesa');

insert into `tipo_pedido` (`clave`, `id`, `nombre`) values ('llevar', 2, 'Para llevar');

create table `estado_pedido` (`id` integer not null primary key autoincrement, `clave` varchar(20) not null, `nombre` varchar(50) not null);

create unique index `estado_pedido_clave_unique` on `estado_pedido` (`clave`);

insert into `estado_pedido` (`clave`, `id`, `nombre`) values ('abierto', 1, 'Abierto');

insert into `estado_pedido` (`clave`, `id`, `nombre`) values ('pagado', 2, 'Pagado');

insert into `estado_pedido` (`clave`, `id`, `nombre`) values ('cancelado', 3, 'Cancelado');

create table `ubicacion` (`id` integer not null primary key autoincrement, `nombre` varchar(50) not null);

create unique index `ubicacion_nombre_unique` on `ubicacion` (`nombre`);

create table `mesa` (`id` integer not null primary key autoincrement, `numero` integer not null, `capacidad` integer not null, `ubicacion_id` integer, `estado_mesa_id` integer not null default '1', foreign key(`ubicacion_id`) references `ubicacion`(`id`), foreign key(`estado_mesa_id`) references `estado_mesa`(`id`));

create unique index `mesa_numero_unique` on `mesa` (`numero`);

create table `cliente` (`id` integer not null primary key autoincrement, `nombre` varchar(100) not null, `telefono` varchar(20), `creado_en` datetime default CURRENT_TIMESTAMP);

create index `cliente_telefono_index` on `cliente` (`telefono`);

create table `reserva` (`id` integer not null primary key autoincrement, `cliente_id` integer not null, `mesa_id` integer not null, `fecha` date not null, `hora` varchar(5) not null, `personas` integer not null, `estado_reserva_id` integer not null default '1', `origen_reserva_id` integer not null default '1', `notas` varchar(255), `creado_en` datetime default CURRENT_TIMESTAMP, foreign key(`cliente_id`) references `cliente`(`id`), foreign key(`mesa_id`) references `mesa`(`id`), foreign key(`estado_reserva_id`) references `estado_reserva`(`id`), foreign key(`origen_reserva_id`) references `origen_reserva`(`id`));

create index `reserva_fecha_mesa_id_index` on `reserva` (`fecha`, `mesa_id`);

create table `pedido` (`id` integer not null primary key autoincrement, `mesa_id` integer, `usuario_id` integer not null, `fecha` datetime not null default CURRENT_TIMESTAMP, `tipo_pedido_id` integer not null default '1', `estado_pedido_id` integer not null default '1', `notas` varchar(255), foreign key(`mesa_id`) references `mesa`(`id`), foreign key(`usuario_id`) references `usuario`(`id`), foreign key(`tipo_pedido_id`) references `tipo_pedido`(`id`), foreign key(`estado_pedido_id`) references `estado_pedido`(`id`));

create index `pedido_fecha_index` on `pedido` (`fecha`);

create table `detalle_pedido` (`id` integer not null primary key autoincrement, `pedido_id` integer not null, `producto_id` integer not null, `cantidad` integer not null, `precio_unitario` float not null, foreign key(`pedido_id`) references `pedido`(`id`) on delete CASCADE, foreign key(`producto_id`) references `producto`(`id`));

create table `pago` (`id` integer not null primary key autoincrement, `pedido_id` integer not null, `metodo_pago_id` integer not null, `monto` float not null, `propina` float not null default '0', `referencia` varchar(60), `fecha` datetime not null default CURRENT_TIMESTAMP, foreign key(`pedido_id`) references `pedido`(`id`), foreign key(`metodo_pago_id`) references `metodo_pago`(`id`));
