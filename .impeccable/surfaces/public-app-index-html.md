---
version: 1
slug: "public-app-index-html"
primary_target: "public/app/index.html"
related_targets: []
---

Scope: app interna (`/app`): tablero, punto de venta, pedidos, mesas, reservas, reportes y catálogos. Mode: Operate.
Users: administrador, cajero y meseros, en caja (PC/tablet) y en el celular. Tasks: tomar y cobrar pedidos en segundos, ver estado de mesas, gestionar reservas, consultar reportes. Constraints: controles estándar; sin perder ninguna función actual.

## Direction contract
THESIS: El mismo talonario de comandas, reducido a lo que sirve para operar: cada pedido y reserva es un folio, y los estados se sellan. Rechaza el panel gris genérico con un acento.
OWN-WORLD: Barra lateral en azul carbón #1c2c8c con tinta blanca; fondo hoja blanca; canario para selección y fila activa; rosa para avisos; rojo sello solo para estados y folios. Archivo (condensada en títulos, cifras tabulares). Densidad media-alta.
STORY: El personal sabe dónde está todo antes de notar el estilo: navegación lateral, áreas de trabajo claras, tablas y gráficas legibles.
FIRST VIEWPORT: Barra lateral carbón con navegación; encabezado con título y acción principal; en el tablero, la fila de cifras del día, los folios abiertos y el mapa de mesas.
FORM: talonario de comandas en modo operativo; seed:501bafc9bb14d833.
SIGNATURE: El ticket del punto de venta es una comanda con borde perforado y folio; al cobrar, el pedido recibe un sello rojo «PAGADO» girado. Las etiquetas de estado son sellos rectangulares con borde, no píldoras.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
