-- Esquema Garage Café para sqlite (generado desde migrations/ con scripts/generar-sql.js)

create table `tipo_usuario` (`id` integer not null primary key autoincrement, `nombre` varchar(50) not null, `descripcion` varchar(200));

create unique index `tipo_usuario_nombre_unique` on `tipo_usuario` (`nombre`);

create table `usuario` (`id` integer not null primary key autoincrement, `nombre` varchar(100) not null, `email` varchar(120) not null, `password_hash` varchar(100) not null, `tipo_usuario_id` integer not null, `activo` boolean not null default '1', `creado_en` datetime default CURRENT_TIMESTAMP, foreign key(`tipo_usuario_id`) references `tipo_usuario`(`id`));

create unique index `usuario_email_unique` on `usuario` (`email`);

create table `categoria` (`id` integer not null primary key autoincrement, `nombre` varchar(60) not null, `descripcion` varchar(200), `activo` boolean not null default '1');

create unique index `categoria_nombre_unique` on `categoria` (`nombre`);

create table `producto` (`id` integer not null primary key autoincrement, `nombre` varchar(100) not null, `descripcion` varchar(255), `precio` float not null, `categoria_id` integer not null, `disponible` boolean not null default '1', foreign key(`categoria_id`) references `categoria`(`id`));

create table `metodo_pago` (`id` integer not null primary key autoincrement, `nombre` varchar(50) not null, `activo` boolean not null default '1');

create unique index `metodo_pago_nombre_unique` on `metodo_pago` (`nombre`);

create table `mesa` (`id` integer not null primary key autoincrement, `numero` integer not null, `capacidad` integer not null, `ubicacion` varchar(50), `estado` varchar(20) not null default 'disponible');

create unique index `mesa_numero_unique` on `mesa` (`numero`);

create table `reserva` (`id` integer not null primary key autoincrement, `mesa_id` integer not null, `cliente_nombre` varchar(100) not null, `cliente_telefono` varchar(20), `fecha` date not null, `hora` varchar(5) not null, `personas` integer not null, `estado` varchar(20) not null default 'pendiente', `notas` varchar(255), `creado_en` datetime default CURRENT_TIMESTAMP, foreign key(`mesa_id`) references `mesa`(`id`));

create table `pedido` (`id` integer not null primary key autoincrement, `mesa_id` integer, `usuario_id` integer not null, `fecha` datetime not null default CURRENT_TIMESTAMP, `tipo` varchar(10) not null default 'mesa', `estado` varchar(15) not null default 'abierto', `total` float not null default '0', `notas` varchar(255), foreign key(`mesa_id`) references `mesa`(`id`), foreign key(`usuario_id`) references `usuario`(`id`));

create table `detalle_pedido` (`id` integer not null primary key autoincrement, `pedido_id` integer not null, `producto_id` integer not null, `cantidad` integer not null, `precio_unitario` float not null, `subtotal` float not null, foreign key(`pedido_id`) references `pedido`(`id`) on delete CASCADE, foreign key(`producto_id`) references `producto`(`id`));

create table `pago` (`id` integer not null primary key autoincrement, `pedido_id` integer not null, `metodo_pago_id` integer not null, `monto` float not null, `propina` float not null default '0', `referencia` varchar(60), `fecha` datetime not null default CURRENT_TIMESTAMP, foreign key(`pedido_id`) references `pedido`(`id`), foreign key(`metodo_pago_id`) references `metodo_pago`(`id`));

create index `pedido_fecha_index` on `pedido` (`fecha`);

create index `reserva_fecha_mesa_id_index` on `reserva` (`fecha`, `mesa_id`);
