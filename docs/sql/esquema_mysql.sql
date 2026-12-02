-- Esquema Garage Café para mysql (generado desde migrations/ con scripts/generar-sql.js)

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

create table `mesa` (`id` int unsigned not null auto_increment primary key, `numero` int not null, `capacidad` int not null, `ubicacion` varchar(50), `estado` varchar(20) not null default 'disponible');

alter table `mesa` add unique `mesa_numero_unique`(`numero`);

create table `reserva` (`id` int unsigned not null auto_increment primary key, `mesa_id` int unsigned not null, `cliente_nombre` varchar(100) not null, `cliente_telefono` varchar(20), `fecha` date not null, `hora` varchar(5) not null, `personas` int not null, `estado` varchar(20) not null default 'pendiente', `notas` varchar(255), `creado_en` timestamp default CURRENT_TIMESTAMP);

alter table `reserva` add constraint `reserva_mesa_id_foreign` foreign key (`mesa_id`) references `mesa` (`id`);

create table `pedido` (`id` int unsigned not null auto_increment primary key, `mesa_id` int unsigned, `usuario_id` int unsigned not null, `fecha` timestamp not null default CURRENT_TIMESTAMP, `tipo` varchar(10) not null default 'mesa', `estado` varchar(15) not null default 'abierto', `total` decimal(10, 2) not null default '0', `notas` varchar(255));

alter table `pedido` add constraint `pedido_mesa_id_foreign` foreign key (`mesa_id`) references `mesa` (`id`);

alter table `pedido` add constraint `pedido_usuario_id_foreign` foreign key (`usuario_id`) references `usuario` (`id`);

create table `detalle_pedido` (`id` int unsigned not null auto_increment primary key, `pedido_id` int unsigned not null, `producto_id` int unsigned not null, `cantidad` int not null, `precio_unitario` decimal(10, 2) not null, `subtotal` decimal(10, 2) not null);

alter table `detalle_pedido` add constraint `detalle_pedido_pedido_id_foreign` foreign key (`pedido_id`) references `pedido` (`id`) on delete CASCADE;

alter table `detalle_pedido` add constraint `detalle_pedido_producto_id_foreign` foreign key (`producto_id`) references `producto` (`id`);

create table `pago` (`id` int unsigned not null auto_increment primary key, `pedido_id` int unsigned not null, `metodo_pago_id` int unsigned not null, `monto` decimal(10, 2) not null, `propina` decimal(10, 2) not null default '0', `referencia` varchar(60), `fecha` timestamp not null default CURRENT_TIMESTAMP);

alter table `pago` add constraint `pago_pedido_id_foreign` foreign key (`pedido_id`) references `pedido` (`id`);

alter table `pago` add constraint `pago_metodo_pago_id_foreign` foreign key (`metodo_pago_id`) references `metodo_pago` (`id`);

alter table `pedido` add index `pedido_fecha_index`(`fecha`);

alter table `reserva` add index `reserva_fecha_mesa_id_index`(`fecha`, `mesa_id`);
