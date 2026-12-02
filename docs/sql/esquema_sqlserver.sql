-- Esquema Garage Café para sqlserver (generado desde migrations/ con scripts/generar-sql.js)

CREATE TABLE [tipo_usuario] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(50) not null, [descripcion] nvarchar(200));

CREATE UNIQUE INDEX [tipo_usuario_nombre_unique] ON [tipo_usuario] ([nombre]) WHERE [nombre] IS NOT NULL;

CREATE TABLE [usuario] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(100) not null, [email] nvarchar(120) not null, [password_hash] nvarchar(100) not null, [tipo_usuario_id] int not null, [activo] bit not null CONSTRAINT [usuario_activo_default] DEFAULT '1', [creado_en] datetime2 CONSTRAINT [usuario_creado_en_default] DEFAULT CURRENT_TIMESTAMP, CONSTRAINT [usuario_tipo_usuario_id_foreign] FOREIGN KEY ([tipo_usuario_id]) REFERENCES [tipo_usuario] ([id]));

CREATE UNIQUE INDEX [usuario_email_unique] ON [usuario] ([email]) WHERE [email] IS NOT NULL;

CREATE TABLE [categoria] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(60) not null, [descripcion] nvarchar(200), [activo] bit not null CONSTRAINT [categoria_activo_default] DEFAULT '1');

CREATE UNIQUE INDEX [categoria_nombre_unique] ON [categoria] ([nombre]) WHERE [nombre] IS NOT NULL;

CREATE TABLE [producto] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(100) not null, [descripcion] nvarchar(255), [precio] decimal(10, 2) not null, [categoria_id] int not null, [disponible] bit not null CONSTRAINT [producto_disponible_default] DEFAULT '1', CONSTRAINT [producto_categoria_id_foreign] FOREIGN KEY ([categoria_id]) REFERENCES [categoria] ([id]));

CREATE TABLE [metodo_pago] ([id] int identity(1,1) not null primary key, [nombre] nvarchar(50) not null, [activo] bit not null CONSTRAINT [metodo_pago_activo_default] DEFAULT '1');

CREATE UNIQUE INDEX [metodo_pago_nombre_unique] ON [metodo_pago] ([nombre]) WHERE [nombre] IS NOT NULL;

CREATE TABLE [mesa] ([id] int identity(1,1) not null primary key, [numero] int not null, [capacidad] int not null, [ubicacion] nvarchar(50), [estado] nvarchar(20) not null CONSTRAINT [mesa_estado_default] DEFAULT 'disponible');

CREATE UNIQUE INDEX [mesa_numero_unique] ON [mesa] ([numero]) WHERE [numero] IS NOT NULL;

CREATE TABLE [reserva] ([id] int identity(1,1) not null primary key, [mesa_id] int not null, [cliente_nombre] nvarchar(100) not null, [cliente_telefono] nvarchar(20), [fecha] date not null, [hora] nvarchar(5) not null, [personas] int not null, [estado] nvarchar(20) not null CONSTRAINT [reserva_estado_default] DEFAULT 'pendiente', [notas] nvarchar(255), [creado_en] datetime2 CONSTRAINT [reserva_creado_en_default] DEFAULT CURRENT_TIMESTAMP, CONSTRAINT [reserva_mesa_id_foreign] FOREIGN KEY ([mesa_id]) REFERENCES [mesa] ([id]));

CREATE TABLE [pedido] ([id] int identity(1,1) not null primary key, [mesa_id] int, [usuario_id] int not null, [fecha] datetime2 not null CONSTRAINT [pedido_fecha_default] DEFAULT CURRENT_TIMESTAMP, [tipo] nvarchar(10) not null CONSTRAINT [pedido_tipo_default] DEFAULT 'mesa', [estado] nvarchar(15) not null CONSTRAINT [pedido_estado_default] DEFAULT 'abierto', [total] decimal(10, 2) not null CONSTRAINT [pedido_total_default] DEFAULT '0', [notas] nvarchar(255), CONSTRAINT [pedido_mesa_id_foreign] FOREIGN KEY ([mesa_id]) REFERENCES [mesa] ([id]), CONSTRAINT [pedido_usuario_id_foreign] FOREIGN KEY ([usuario_id]) REFERENCES [usuario] ([id]));

CREATE TABLE [detalle_pedido] ([id] int identity(1,1) not null primary key, [pedido_id] int not null, [producto_id] int not null, [cantidad] int not null, [precio_unitario] decimal(10, 2) not null, [subtotal] decimal(10, 2) not null, CONSTRAINT [detalle_pedido_pedido_id_foreign] FOREIGN KEY ([pedido_id]) REFERENCES [pedido] ([id]) ON DELETE CASCADE, CONSTRAINT [detalle_pedido_producto_id_foreign] FOREIGN KEY ([producto_id]) REFERENCES [producto] ([id]));

CREATE TABLE [pago] ([id] int identity(1,1) not null primary key, [pedido_id] int not null, [metodo_pago_id] int not null, [monto] decimal(10, 2) not null, [propina] decimal(10, 2) not null CONSTRAINT [pago_propina_default] DEFAULT '0', [referencia] nvarchar(60), [fecha] datetime2 not null CONSTRAINT [pago_fecha_default] DEFAULT CURRENT_TIMESTAMP, CONSTRAINT [pago_pedido_id_foreign] FOREIGN KEY ([pedido_id]) REFERENCES [pedido] ([id]), CONSTRAINT [pago_metodo_pago_id_foreign] FOREIGN KEY ([metodo_pago_id]) REFERENCES [metodo_pago] ([id]));

CREATE INDEX [pedido_fecha_index] ON [pedido] ([fecha]);

CREATE INDEX [reserva_fecha_mesa_id_index] ON [reserva] ([fecha], [mesa_id]);
