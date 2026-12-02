# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Personal de Garage Café** (app interna, `/app`): Administrador (catálogos, usuarios, reportes), Cajero (punto de venta, cobros, reportes) y Meseros (pedidos, mesas, reservas). Trabajan de pie durante el servicio, en una computadora o tablet en la caja y en el celular en el piso.
- **Clientes de la cafetería** (sitio público, `/`): quieren saber qué se sirve, dónde y cuándo abre, y apartar una mesa.

## Product Purpose
Sistema web de la cafetería: punto de venta, mapa de mesas, agenda de reservas y reportes de ventas, ocupación y productos más vendidos, además de un sitio público donde el cliente reserva y la reserva llega directo a la agenda del personal. Funciona si un pedido se toma y se cobra en segundos y si una reserva no puede chocar con otra.

## Positioning
Las reservas que hace el cliente en el sitio público usan la misma regla de disponibilidad que el personal: mesa por capacidad y 90 minutos por reserva. El menú público se lee del mismo catálogo que usa el punto de venta, así que precios y disponibilidad nunca difieren.

## Operating Context
Proyecto académico del Equipo 1 (José, Sebastián y Edgardo), planeado de oct a dic 2026 con tareas de análisis, diseño, codificación y pruebas. Se presenta en clase con datos de demostración.

## Capabilities and Constraints
- Stack existente: Node.js + Express 5 + Knex; frontend en JavaScript sin framework; Chart.js. BD intercambiable (SQLite, PostgreSQL, MySQL, SQL Server).
- Roles con permisos validados en el servidor.
- Moneda MXN, idioma español (México).

## Brand Commitments
Nombre: "Garage Café". No hay logo, paleta ni fotos oficiales.

## Evidence on Hand
Solo datos de demostración (menú de 20 productos, 12 mesas). La dirección, los horarios y las fotos del sitio público son **de ejemplo** y deben marcarse así; no hay reseñas, clientes ni cifras reales y no deben inventarse.

## Product Principles
1. La operación primero: en la app, velocidad y legibilidad antes que expresión.
2. Una sola verdad: el sitio público muestra los mismos datos que el sistema interno.
3. Nada inventado: lo que es de ejemplo se dice como tal.
4. Funciona igual en el celular del mesero que en la caja.

## Accessibility & Inclusion
WCAG 2.1 AA; objetivos táctiles de 44 px en móvil; respeta reduced-motion.
