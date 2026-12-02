---
version: 1
slug: "public-index-html"
primary_target: "public/index.html"
related_targets: []
---

Scope: sitio público de Garage Café (`/`). Mode: Persuade.
Audience: clientes y estudiantes que quieren saber qué se sirve, cuándo abre y apartar mesa. Action: apartar una mesa (formulario real, conectado a la agenda). Proof: la carta y la disponibilidad salen del mismo sistema del personal. Constraints: proyecto académico; dirección y horario son de ejemplo y se marcan así; sin fotos ni reseñas inventadas.

## Direction contract
THESIS: La página es un talonario de comandas: el cliente llena su reserva como una comanda y recibe el folio sellado que el personal ve en la barra. Rechaza la página de café de categoría (foto grande, menú en tarjetas, crema y serif).
OWN-WORLD: Hojas autocopiantes en campos que ocupan regiones completas: original blanco #fdfcf8, copia rosa #f4cfd3, copia canario #f6df6e. Toda la tinta en azul carbón #1c2c8c; sello de goma rojo #c41230 solo para estados y folios. Archivo con ejes de ancho: condensada y pesada para titulares y folios, normal para texto. Renglones azul pálido, perforaciones, numeración de folio.
STORY: Entiende qué es (café de especialidad y desayunos), ve la carta con precios reales del sistema y cuántas mesas hay libres, aparta mesa y se lleva un folio.
FIRST VIEWPORT: Izquierda: h1 grande condensado que nombra el café y la zona, un dato duro (horario) y la carta corta. Derecha, a escala de objeto: el talonario con tres hojas desfasadas (blanca encima, rosa y canario asomando); la hoja blanca ES el formulario de reserva funcionando, con el botón «Apartar mesa». En móvil: el h1 y luego el talonario completo.
FORM: talonario de comandas autocopiante, candidato 3 de 7 en mi lista ordenada; seed:501bafc9bb14d833 (tirada degradada, sin retadores).
SIGNATURE: Al enviar, la hoja se desprende por la perforación, aparece la copia rosa con el folio y un sello rojo «APARTADA» cae girado (escala 1.4→1, 220 ms, ease-out). Sin movimiento con reduced-motion.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
