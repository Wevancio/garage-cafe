-- Esquema Garage Café en 3FN para sqlserver (generado desde migrations/ con scripts/generar-sql.js)

CREATE TABLE [tipo_usuario] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(50) not null, [descripcion] nvarchar(200));

CREATE UNIQUE INDEX [tipo_usuario_nombre_unique] ON [tipo_usuario] ([nombre]) WHERE [nombre] IS NOT NULL;

CREATE TABLE [usuario] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(100) not null, [email] nvarchar(120) not null, [password_hash] nvarchar(100) not null, [tipo_usuario_id] int not null, [activo] bit not null CONSTRAINT [usuario_activo_default] DEFAULT '1', [creado_en] datetime2 CONSTRAINT [usuario_creado_en_default] DEFAULT CURRENT_TIMESTAMP, CONSTRAINT [usuario_tipo_usuario_id_foreign] FOREIGN KEY ([tipo_usuario_id]) REFERENCES [tipo_usuario] ([id]));

CREATE UNIQUE INDEX [usuario_email_unique] ON [usuario] ([email]) WHERE [email] IS NOT NULL;

CREATE TABLE [categoria] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(60) not null, [descripcion] nvarchar(200), [activo] bit not null CONSTRAINT [categoria_activo_default] DEFAULT '1');

CREATE UNIQUE INDEX [categoria_nombre_unique] ON [categoria] ([nombre]) WHERE [nombre] IS NOT NULL;

CREATE TABLE [producto] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(100) not null, [descripcion] nvarchar(255), [precio] decimal(10, 2) not null, [categoria_id] int not null, [disponible] bit not null CONSTRAINT [producto_disponible_default] DEFAULT '1', CONSTRAINT [producto_categoria_id_foreign] FOREIGN KEY ([categoria_id]) REFERENCES [categoria] ([id]));

CREATE TABLE [metodo_pago] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(50) not null, [activo] bit not null CONSTRAINT [metodo_pago_activo_default] DEFAULT '1');

CREATE UNIQUE INDEX [metodo_pago_nombre_unique] ON [metodo_pago] ([nombre]) WHERE [nombre] IS NOT NULL;

CREATE TABLE [estado_mesa] ([id] int identity(1,1) not null primary key, [clave] nvarchar(20) not null, [nombre] nvarchar(50) not null);

CREATE UNIQUE INDEX [estado_mesa_clave_unique] ON [estado_mesa] ([clave]) WHERE [clave] IS NOT NULL;

insert into [estado_mesa] ([clave], [id], [nombre]) values ('disponible', 1, 'Disponible');

insert into [estado_mesa] ([clave], [id], [nombre]) values ('reservada', 2, 'Reservada');

insert into [estado_mesa] ([clave], [id], [nombre]) values ('fuera_servicio', 3, 'Fuera de servicio');

CREATE TABLE [estado_reserva] ([id] int identity(1,1) not null primary key, [clave] nvarchar(20) not null, [nombre] nvarchar(50) not null);

CREATE UNIQUE INDEX [estado_reserva_clave_unique] ON [estado_reserva] ([clave]) WHERE [clave] IS NOT NULL;

insert into [estado_reserva] ([clave], [id], [nombre]) values ('pendiente', 1, 'Pendiente');

insert into [estado_reserva] ([clave], [id], [nombre]) values ('confirmada', 2, 'Confirmada');

insert into [estado_reserva] ([clave], [id], [nombre]) values ('completada', 3, 'Completada');

insert into [estado_reserva] ([clave], [id], [nombre]) values ('cancelada', 4, 'Cancelada');

CREATE TABLE [origen_reserva] ([id] int identity(1,1) not null primary key, [clave] nvarchar(20) not null, [nombre] nvarchar(50) not null);

CREATE UNIQUE INDEX [origen_reserva_clave_unique] ON [origen_reserva] ([clave]) WHERE [clave] IS NOT NULL;

insert into [origen_reserva] ([clave], [id], [nombre]) values ('personal', 1, 'Personal del café');

insert into [origen_reserva] ([clave], [id], [nombre]) values ('web', 2, 'Sitio web');

CREATE TABLE [tipo_pedido] ([id] int identity(1,1) not null primary key, [clave] nvarchar(20) not null, [nombre] nvarchar(50) not null);

CREATE UNIQUE INDEX [tipo_pedido_clave_unique] ON [tipo_pedido] ([clave]) WHERE [clave] IS NOT NULL;

insert into [tipo_pedido] ([clave], [id], [nombre]) values ('mesa', 1, 'En mesa');

insert into [tipo_pedido] ([clave], [id], [nombre]) values ('llevar', 2, 'Para llevar');

CREATE TABLE [estado_pedido] ([id] int identity(1,1) not null primary key, [clave] nvarchar(20) not null, [nombre] nvarchar(50) not null);

CREATE UNIQUE INDEX [estado_pedido_clave_unique] ON [estado_pedido] ([clave]) WHERE [clave] IS NOT NULL;

insert into [estado_pedido] ([clave], [id], [nombre]) values ('abierto', 1, 'Abierto');

insert into [estado_pedido] ([clave], [id], [nombre]) values ('pagado', 2, 'Pagado');

insert into [estado_pedido] ([clave], [id], [nombre]) values ('cancelado', 3, 'Cancelado');

CREATE TABLE [ubicacion] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(50) not null);

CREATE UNIQUE INDEX [ubicacion_nombre_unique] ON [ubicacion] ([nombre]) WHERE [nombre] IS NOT NULL;

CREATE TABLE [mesa] ([id] int identity(1,1) not null primary key, [numero] int not null, [capacidad] int not null, [ubicacion_id] int, [estado_mesa_id] int not null CONSTRAINT [mesa_estado_mesa_id_default] DEFAULT '1', CONSTRAINT [mesa_ubicacion_id_foreign] FOREIGN KEY ([ubicacion_id]) REFERENCES [ubicacion] ([id]), CONSTRAINT [mesa_estado_mesa_id_foreign] FOREIGN KEY ([estado_mesa_id]) REFERENCES [estado_mesa] ([id]));

CREATE UNIQUE INDEX [mesa_numero_unique] ON [mesa] ([numero]) WHERE [numero] IS NOT NULL;

CREATE TABLE [cliente] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(100) not null, [telefono] nvarchar(20), [creado_en] datetime2 CONSTRAINT [cliente_creado_en_default] DEFAULT CURRENT_TIMESTAMP);

CREATE INDEX [cliente_telefono_index] ON [cliente] ([telefono]);

CREATE TABLE [reserva] ([id] int identity(1,1) not null primary key, [cliente_id] int not null, [mesa_id] int not null, [fecha] date not null, [hora] nvarchar(5) not null, [personas] int not null, [estado_reserva_id] int not null CONSTRAINT [reserva_estado_reserva_id_default] DEFAULT '1', [origen_reserva_id] int not null CONSTRAINT [reserva_origen_reserva_id_default] DEFAULT '1', [notas] nvarchar(255), [creado_en] datetime2 CONSTRAINT [reserva_creado_en_default] DEFAULT CURRENT_TIMESTAMP, CONSTRAINT [reserva_cliente_id_foreign] FOREIGN KEY ([cliente_id]) REFERENCES [cliente] ([id]), CONSTRAINT [reserva_mesa_id_foreign] FOREIGN KEY ([mesa_id]) REFERENCES [mesa] ([id]), CONSTRAINT [reserva_estado_reserva_id_foreign] FOREIGN KEY ([estado_reserva_id]) REFERENCES [estado_reserva] ([id]), CONSTRAINT [reserva_origen_reserva_id_foreign] FOREIGN KEY ([origen_reserva_id]) REFERENCES [origen_reserva] ([id]));

CREATE INDEX [reserva_fecha_mesa_id_index] ON [reserva] ([fecha], [mesa_id]);

CREATE TABLE [pedido] ([id] int identity(1,1) not null primary key, [mesa_id] int, [usuario_id] int not null, [fecha] datetime2 not null CONSTRAINT [pedido_fecha_default] DEFAULT CURRENT_TIMESTAMP, [tipo_pedido_id] int not null CONSTRAINT [pedido_tipo_pedido_id_default] DEFAULT '1', [estado_pedido_id] int not null CONSTRAINT [pedido_estado_pedido_id_default] DEFAULT '1', [notas] nvarchar(255), CONSTRAINT [pedido_mesa_id_foreign] FOREIGN KEY ([mesa_id]) REFERENCES [mesa] ([id]), CONSTRAINT [pedido_usuario_id_foreign] FOREIGN KEY ([usuario_id]) REFERENCES [usuario] ([id]), CONSTRAINT [pedido_tipo_pedido_id_foreign] FOREIGN KEY ([tipo_pedido_id]) REFERENCES [tipo_pedido] ([id]), CONSTRAINT [pedido_estado_pedido_id_foreign] FOREIGN KEY ([estado_pedido_id]) REFERENCES [estado_pedido] ([id]));

CREATE INDEX [pedido_fecha_index] ON [pedido] ([fecha]);

CREATE TABLE [detalle_pedido] ([id] int identity(1,1) not null primary key, [pedido_id] int not null, [producto_id] int not null, [cantidad] int not null, [precio_unitario] decimal(10, 2) not null, CONSTRAINT [detalle_pedido_pedido_id_foreign] FOREIGN KEY ([pedido_id]) REFERENCES [pedido] ([id]) ON DELETE CASCADE, CONSTRAINT [detalle_pedido_producto_id_foreign] FOREIGN KEY ([producto_id]) REFERENCES [producto] ([id]));

CREATE TABLE [pago] ([id] int identity(1,1) not null primary key, [pedido_id] int not null, [metodo_pago_id] int not null, [monto] decimal(10, 2) not null, [propina] decimal(10, 2) not null CONSTRAINT [pago_propina_default] DEFAULT '0', [referencia] nvarchar(60), [fecha] datetime2 not null CONSTRAINT [pago_fecha_default] DEFAULT CURRENT_TIMESTAMP, CONSTRAINT [pago_pedido_id_foreign] FOREIGN KEY ([pedido_id]) REFERENCES [pedido] ([id]), CONSTRAINT [pago_metodo_pago_id_foreign] FOREIGN KEY ([metodo_pago_id]) REFERENCES [metodo_pago] ([id]));
