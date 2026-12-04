-- Esquema Garage Café en 3FN para mysql (generado desde migrations/ con scripts/generar-sql.js)

create table `tipo_usuario` (`id` int unsigned not null auto_increment primary key, `nombre` varchar(50) not null, `descripcion` varchar(200));

alter table `tipo_usuario` add unique `tipo_usuario_nombre_unique`(`nombre`);

create table `usuario` (`id` int unsigned not null auto_increment primary key, `nombre` varchar(100) not null, `email` varchar(120) not null, `password_hash` varchar(100) not null, `tipo_usuario_id` int unsigned not null, `activo` boolean not null default '1', `creado_en` timestamp default CURRENT_TIMESTAMP);

alter table `usuario` add unique `usuario_email_unique`(`email`);

alter table `usuario` add constraint `usuario_tipo_usuario_id_foreign` foreign key (`tipo_usuario_id`) references `tipo_usuario` (`id`);

create table `categoria` (`id` int unsigned not null auto_increment primary key, `nombre` varchar(60) not null, `descripcion` varchar(200), `activo` boolean not null default '1');

alter table `categoria` add unique `categoria_nombre_unique`(`nombre`);

create table `producto` (`id` int unsigned not null auto_increment primary key, `nombre` varchar(100) not null, `descripcion` varchar(255), `precio` decimal(10, 2) not null, `categoria_id` int unsigned not null, `disponible` boolean not null default '1');

alter table `producto` add constraint `producto_categoria_id_foreign` foreign key (`categoria_id`) references `categoria` (`id`);

create table `metodo_pago` (`id` int unsigned not null auto_increment primary key, `nombre` varchar(50) not null, `activo` boolean not null default '1');

alter table `metodo_pago` add unique `metodo_pago_nombre_unique`(`nombre`);

create table `estado_mesa` (`id` int unsigned not null auto_increment primary key, `clave` varchar(20) not null, `nombre` varchar(50) not null);

alter table `estado_mesa` add unique `estado_mesa_clave_unique`(`clave`);

insert into `estado_mesa` (`clave`, `id`, `nombre`) values ('disponible', 1, 'Disponible');

insert into `estado_mesa` (`clave`, `id`, `nombre`) values ('reservada', 2, 'Reservada');

insert into `estado_mesa` (`clave`, `id`, `nombre`) values ('fuera_servicio', 3, 'Fuera de servicio');

create table `estado_reserva` (`id` int unsigned not null auto_increment primary key, `clave` varchar(20) not null, `nombre` varchar(50) not null);

alter table `estado_reserva` add unique `estado_reserva_clave_unique`(`clave`);

insert into `estado_reserva` (`clave`, `id`, `nombre`) values ('pendiente', 1, 'Pendiente');

insert into `estado_reserva` (`clave`, `id`, `nombre`) values ('confirmada', 2, 'Confirmada');

insert into `estado_reserva` (`clave`, `id`, `nombre`) values ('completada', 3, 'Completada');

insert into `estado_reserva` (`clave`, `id`, `nombre`) values ('cancelada', 4, 'Cancelada');

create table `origen_reserva` (`id` int unsigned not null auto_increment primary key, `clave` varchar(20) not null, `nombre` varchar(50) not null);

alter table `origen_reserva` add unique `origen_reserva_clave_unique`(`clave`);

insert into `origen_reserva` (`clave`, `id`, `nombre`) values ('personal', 1, 'Personal del café');

insert into `origen_reserva` (`clave`, `id`, `nombre`) values ('web', 2, 'Sitio web');

create table `tipo_pedido` (`id` int unsigned not null auto_increment primary key, `clave` varchar(20) not null, `nombre` varchar(50) not null);

alter table `tipo_pedido` add unique `tipo_pedido_clave_unique`(`clave`);

insert into `tipo_pedido` (`clave`, `id`, `nombre`) values ('mesa', 1, 'En mesa');

insert into `tipo_pedido` (`clave`, `id`, `nombre`) values ('llevar', 2, 'Para llevar');

create table `estado_pedido` (`id` int unsigned not null auto_increment primary key, `clave` varchar(20) not null, `nombre` varchar(50) not null);

alter table `estado_pedido` add unique `estado_pedido_clave_unique`(`clave`);

insert into `estado_pedido` (`clave`, `id`, `nombre`) values ('abierto', 1, 'Abierto');

insert into `estado_pedido` (`clave`, `id`, `nombre`) values ('pagado', 2, 'Pagado');

insert into `estado_pedido` (`clave`, `id`, `nombre`) values ('cancelado', 3, 'Cancelado');

create table `ubicacion` (`id` int unsigned not null auto_increment primary key, `nombre` varchar(50) not null);

alter table `ubicacion` add unique `ubicacion_nombre_unique`(`nombre`);

create table `mesa` (`id` int unsigned not null auto_increment primary key, `numero` int not null, `capacidad` int not null, `ubicacion_id` int unsigned, `estado_mesa_id` int unsigned not null default '1');

alter table `mesa` add unique `mesa_numero_unique`(`numero`);

alter table `mesa` add constraint `mesa_ubicacion_id_foreign` foreign key (`ubicacion_id`) references `ubicacion` (`id`);

alter table `mesa` add constraint `mesa_estado_mesa_id_foreign` foreign key (`estado_mesa_id`) references `estado_mesa` (`id`);

create table `cliente` (`id` int unsigned not null auto_increment primary key, `nombre` varchar(100) not null, `telefono` varchar(20), `creado_en` timestamp default CURRENT_TIMESTAMP);

alter table `cliente` add index `cliente_telefono_index`(`telefono`);

create table `reserva` (`id` int unsigned not null auto_increment primary key, `cliente_id` int unsigned not null, `mesa_id` int unsigned not null, `fecha` date not null, `hora` varchar(5) not null, `personas` int not null, `estado_reserva_id` int unsigned not null default '1', `origen_reserva_id` int unsigned not null default '1', `notas` varchar(255), `creado_en` timestamp default CURRENT_TIMESTAMP);

alter table `reserva` add constraint `reserva_cliente_id_foreign` foreign key (`cliente_id`) references `cliente` (`id`);

alter table `reserva` add constraint `reserva_mesa_id_foreign` foreign key (`mesa_id`) references `mesa` (`id`);

alter table `reserva` add constraint `reserva_estado_reserva_id_foreign` foreign key (`estado_reserva_id`) references `estado_reserva` (`id`);

alter table `reserva` add constraint `reserva_origen_reserva_id_foreign` foreign key (`origen_reserva_id`) references `origen_reserva` (`id`);

alter table `reserva` add index `reserva_fecha_mesa_id_index`(`fecha`, `mesa_id`);

create table `pedido` (`id` int unsigned not null auto_increment primary key, `mesa_id` int unsigned, `usuario_id` int unsigned not null, `fecha` timestamp not null default CURRENT_TIMESTAMP, `tipo_pedido_id` int unsigned not null default '1', `estado_pedido_id` int unsigned not null default '1', `notas` varchar(255));

alter table `pedido` add constraint `pedido_mesa_id_foreign` foreign key (`mesa_id`) references `mesa` (`id`);

alter table `pedido` add constraint `pedido_usuario_id_foreign` foreign key (`usuario_id`) references `usuario` (`id`);

alter table `pedido` add constraint `pedido_tipo_pedido_id_foreign` foreign key (`tipo_pedido_id`) references `tipo_pedido` (`id`);

alter table `pedido` add constraint `pedido_estado_pedido_id_foreign` foreign key (`estado_pedido_id`) references `estado_pedido` (`id`);

alter table `pedido` add index `pedido_fecha_index`(`fecha`);

create table `detalle_pedido` (`id` int unsigned not null auto_increment primary key, `pedido_id` int unsigned not null, `producto_id` int unsigned not null, `cantidad` int not null, `precio_unitario` decimal(10, 2) not null);

alter table `detalle_pedido` add constraint `detalle_pedido_pedido_id_foreign` foreign key (`pedido_id`) references `pedido` (`id`) on delete CASCADE;

alter table `detalle_pedido` add constraint `detalle_pedido_producto_id_foreign` foreign key (`producto_id`) references `producto` (`id`);

create table `pago` (`id` int unsigned not null auto_increment primary key, `pedido_id` int unsigned not null, `metodo_pago_id` int unsigned not null, `monto` decimal(10, 2) not null, `propina` decimal(10, 2) not null default '0', `referencia` varchar(60), `fecha` timestamp not null default CURRENT_TIMESTAMP);

alter table `pago` add constraint `pago_pedido_id_foreign` foreign key (`pedido_id`) references `pedido` (`id`);

alter table `pago` add constraint `pago_metodo_pago_id_foreign` foreign key (`metodo_pago_id`) references `metodo_pago` (`id`);
