---
name: Garage Café
description: Talonario de comandas autocopiante — tinta azul carbón sobre hojas blanca, rosa y canario, con sello rojo para estados y folios.
colors:
  hoja: "#fdfcf8"
  hoja-2: "#f3f2ec"
  rosa: "#f4cfd3"
  rosa-2: "#eebcc2"
  canario: "#f6df6e"
  canario-2: "#efd24a"
  carbon: "#1c2c8c"
  carbon-2: "#2a3ca8"
  carbon-suave: "#5a66a8"
  renglon: "#c9d2ee"
  sello: "#c41230"
  ok: "#17713f"
  aviso: "#8a5a00"
  superficie: "#ffffff"
  superficie-2: "#f2f3f9"
  borde: "#d5daee"
  borde-fuerte: "#9aa5d6"
  ok-suave: "#e3f3e8"
  alerta-suave: "#fdf3cf"
  peligro-suave: "#fbe3e6"
  info-suave: "#e6e9fb"
typography:
  display:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(3rem, 7.4vw, 6rem)"
    fontWeight: 820
    lineHeight: 0.92
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 72"
  headline:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(2.4rem, 5vw, 4.2rem)"
    fontWeight: 820
    lineHeight: 0.92
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 72"
  folio:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.3rem"
    fontWeight: 800
    letterSpacing: "0.04em"
    fontVariation: "'wdth' 62"
  title:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.7rem"
    fontWeight: 850
    lineHeight: 1.1
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 70"
  title-sm:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.12rem"
    fontWeight: 750
    lineHeight: 1.1
    letterSpacing: "0.005em"
    fontVariation: "'wdth' 85"
  cifra:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.85rem"
    fontWeight: 850
    lineHeight: 1.05
    letterSpacing: "-0.005em"
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 72"
  body:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum'"
  body-app:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "'tnum'"
  label:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.74rem"
    fontWeight: 700
    letterSpacing: "0.08em"
rounded:
  sello: "3px"
  hoja: "4px"
  radio: "6px"
  full: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "28px"
  seccion: "clamp(64px, 9vw, 120px)"
components:
  boton-tinta:
    backgroundColor: "{colors.carbon}"
    textColor: "{colors.hoja}"
    rounded: "{rounded.radio}"
    padding: "0 22px"
    height: "48px"
  boton-tinta-hover:
    backgroundColor: "{colors.carbon-2}"
    textColor: "{colors.hoja}"
  boton-canario:
    backgroundColor: "{colors.canario}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.radio}"
    padding: "0 22px"
    height: "48px"
  btn:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.radio}"
    padding: "0 14px"
    height: "38px"
  btn-hover:
    backgroundColor: "{colors.superficie-2}"
  btn-primario:
    backgroundColor: "{colors.carbon}"
    textColor: "{colors.superficie}"
    rounded: "{rounded.radio}"
    padding: "0 14px"
    height: "38px"
  btn-primario-hover:
    backgroundColor: "{colors.carbon-2}"
  campo-renglon:
    backgroundColor: "{colors.hoja}"
    textColor: "{colors.carbon}"
    rounded: "0"
    padding: "4px 0"
    height: "36px"
  campo-app:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.radio}"
    padding: "8px 10px"
    height: "38px"
  etiqueta-sello:
    textColor: "{colors.carbon-suave}"
    typography: "{typography.label}"
    rounded: "{rounded.sello}"
    padding: "2px 7px 1px"
  tarjeta:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.radio}"
    padding: "18px 20px"
  menu-activo:
    backgroundColor: "{colors.canario}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.radio}"
    padding: "8px 10px"
  comanda:
    backgroundColor: "{colors.hoja}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.hoja}"
    padding: "22px 26px 26px"
---

# Design System: Garage Café

## Overview

**Creative North Star: "Talonario de comandas"**

Todo el sistema es un talonario autocopiante de cafetería: el original blanco, la copia rosa y la copia canario, escritos con una sola tinta azul de papel carbón y marcados con un sello de goma rojo. El cliente llena su reserva en una comanda de verdad y se lleva un folio sellado; el personal opera sobre los mismos folios. El estilo no decora el papel: el papel es la interfaz. Las hojas son regiones completas de color plano, los campos son renglones, los estados se sellan y los números se escriben en columnas tabulares.

El mismo mundo tiene dos registros. El **sitio público** (modo Persuadir) es expresivo y de baja densidad: campos de canario, rosa y carbón que ocupan secciones enteras, titulares condensados enormes y un talonario a escala de objeto que funciona como formulario. La **app interna** (modo Operar) reduce el talonario a lo que sirve para trabajar: barra lateral carbón, fondo hoja, densidad media-alta, controles estándar; el papel reaparece solo donde el objeto existe de verdad (el ticket del punto de venta, la hoja de inicio de sesión, los sellos de estado). La app tiene un modo oscuro, "papel carbón", que invierte a fondo azul noche con canario como acción primaria.

Se rechaza explícitamente la página de café de categoría (foto grande, menú en tarjetas, crema y serif) y el panel gris genérico con un solo acento.

**Key Characteristics:**
- Una sola tinta: azul carbón para todo texto, borde y trazo; nunca negro.
- Hojas autocopiantes como campos de color plano de región completa (hoja, rosa, canario).
- Rojo sello reservado a estados, folios, foco y errores.
- Archivo variable con eje de ancho: condensada y pesada para titulares, folios y cifras; ancho normal para texto.
- Renglones, perforaciones, líneas punteadas y numeración de folio como estructura, no como adorno.
- Plano por defecto; la única sombra es la de una hoja de papel sobre la mesa.

## Colors

Tres papeles de talonario, una tinta azul y un sello rojo; los semánticos de la app son derivados sobrios de esa misma tinta.

### Primary
- **Azul papel carbón** (carbon): la tinta. Todo el texto, los bordes de 1.5px, la barra lateral de la app, el botón principal, las mesas ocupadas y el fondo de la sección «Visítanos». Su variante **Carbón vivo** (carbon-2) es el hover del botón de tinta.

### Secondary
- **Canario** (canario): la copia canario. Cabecera y portada del sitio, fondo del inicio de sesión, ítem activo del menú, primera cifra del tablero, selección de texto (`::selection`) y halo de foco de los campos de la app. En modo oscuro es la acción primaria. **Canario profundo** (canario-2) es la hoja canario que asoma bajo el talonario.
- **Rosa copia** (rosa): la copia rosa. Fondo de la sección de mesas y de la copia que recibe el folio tras reservar. **Rosa profundo** (rosa-2) queda como tono de uso de la copia.

### Tertiary
- **Rojo sello** (sello): el sello de goma. Folios (Nº 000123), sellos «APARTADA», «PAGADO», «CANCELADO», anillo de foco, cursor de texto en los renglones, errores y avisos de error.

### Neutral
- **Hoja original** (hoja): fondo del sitio y de la app, y papel de toda comanda (formulario de reserva, ticket, hoja de login).
- **Hoja usada** (hoja-2): sombra de uso del original.
- **Tinta tenue** (carbon-suave): etiquetas de campo, encabezados de tabla, texto secundario y placeholders sobre hoja o blanco (5.2:1).
- **Renglón azul pálido** (renglon): las líneas de escritura bajo cada campo de comanda y las del rayado de la carta.
- **Superficie** (superficie) y **Superficie 2** (superficie-2): tarjetas, campos y hover de fila en la app.
- **Borde** (borde) y **Borde fuerte** (borde-fuerte): contornos de tarjeta y campo, y contorno de botones y mesas de la app.
- **Semánticos de la app**: verde **OK** (ok) para pagado, disponible, confirmada; ámbar **Aviso** (aviso) para abierto, pendiente, reservada; el rojo sello hace de peligro; carbón vivo hace de información. Cada uno con su fondo suave (ok-suave, alerta-suave, peligro-suave, info-suave) para estados de fondo como la mesa reservada.

### Named Rules
**La regla de la tinta única.** Todo lo escrito va en azul carbón o en su tinta tenue. No hay negro ni gris neutro en ninguna superficie.

**La regla del sello.** El rojo sello marca estados, folios, foco y errores, y nada más. Un botón, un titular o un fondo rojo es un error del sistema.

**La regla del papel plano.** Las hojas son campos de color plano que ocupan regiones completas. Sin degradados entre papeles; el único patrón permitido es el rayado de renglones.

## Typography

**Display Font:** Archivo variable autoalojada (pesos 100–900, ancho 62–125%), con system-ui como respaldo.
**Body Font:** Archivo, la misma familia a ancho normal.
**Label/Mono Font:** Archivo en mayúsculas espaciadas; no hay monoespaciada: las cifras usan `tabular-nums`.

**Character:** Una sola familia que cambia de voz con el eje de ancho: condensada y pesada suena a rótulo de imprenta y folio numerado; a ancho normal es una letra clara de formulario.

### Hierarchy
- **Display** (820, clamp(3rem, 7.4vw, 6rem), 0.92, ancho 72%): h1 de la portada pública. La dirección de «Visítanos» llega a 900 y ancho 62% como cartel de calle.
- **Headline** (820, clamp(2.4rem, 5vw, 4.2rem), 0.92, ancho 72%): h2 de sección en el sitio, con `text-wrap: balance`.
- **Folio** (800–900, ancho 62%, rojo sello): números de folio; en la copia rosa crece a clamp(3rem, 9vw, 4.6rem).
- **Title** (850, 1.7rem, ancho 70%): título de vista en la barra de la app (1.45rem en móvil); también títulos de modal (1.4rem).
- **Title-sm** (750, 1.12rem, ancho 85%): encabezados de tarjeta en la app.
- **Cifra** (850, 1.85rem, ancho 72%, tabular): cifras del día, totales, número de mesa y precios en botones de producto.
- **Body** (400, 17px/1.5 en el sitio, 16px en móvil; 15px/1.45 en la app): texto corrido, medida de 34–46ch en el sitio.
- **Label** (700, 0.70–0.78rem, 0.06–0.12em, MAYÚSCULAS, tinta tenue): etiquetas de campo, encabezados de tabla, grupos del menú lateral, sellos de estado.

### Named Rules
**La regla del ancho.** Condensado (62–85%) solo para titulares, folios, cifras y sellos; el texto que se lee de corrido va siempre a ancho 100%.

**La regla de la columna.** Todo número usa cifras tabulares (`font-variant-numeric: tabular-nums` en `body`); los precios se alinean como en una cuenta escrita.

## Layout

**Sitio.** Una envoltura de `min(1200px, 100% - 2 × clamp(16px, 4vw, 40px))`. Cada sección es un campo de papel a sangre completa (canario, hoja rayada, rosa, carbón), separado del siguiente por una línea de tinta de 1.5px, con relleno vertical `seccion`. La portada es una rejilla 1.05fr / 0.95fr: texto a la izquierda, talonario (máx. 500px) a la derecha. La carta fluye en columnas de periódico (`columns: 3 280px`) con renglones de 40px de fondo. Por debajo de 900px las rejillas pasan a una columna; por debajo de 560px la navegación deja solo «Personal» y los botones de sección se vuelven de ancho completo.

**App.** Rejilla de barra lateral fija de 232px + área principal; barra superior pegajosa de 68px con título y acciones; contenido con relleno 24px 28px y huecos de 20px. Rejillas `auto-fit` (tarjetas ≥340px, productos ≥148px, mesas ≥150px). Las cifras del día son una sola tira dividida por guiones, no tarjetas sueltas. Punto de venta: catálogo + ticket de 370px pegajoso; por debajo de 980px el ticket baja y aparece una barra inferior carbón con total y acción. Por debajo de 760px la barra lateral se vuelve cajón (264px) y todo control táctil sube a 44px.

Ritmo de espaciado en múltiplos de 4: 4, 8, 12, 16, 20, 28.

## Elevation & Depth

Plano por defecto, con profundidad por papel y tinta: los planos se separan con bordes de 1.5px, líneas punteadas y cambios de papel. La única sombra con significado es la de una hoja de papel físico (comanda, ticket, hoja de login, avisos). El talonario público añade profundidad apilando hojas desfasadas y giradas (rosa +1°, canario +2.2°), no sombras más grandes.

### Shadow Vocabulary
- **Sombra de hoja** (`box-shadow: 0 1px 1px rgba(28,44,140,.08), 0 8px 24px -8px rgba(28,44,140,.22)`): cualquier objeto de papel suelto sobre la mesa.
- **Sombra de app** (`box-shadow: 0 1px 1px rgba(28,44,140,.06), 0 6px 18px -10px rgba(28,44,140,.28)`): reservada para superficies flotantes de la app.
- **Levante de botón** (`box-shadow: 0 6px 14px -8px rgba(28,44,140,.6)`): solo en hover del botón público, junto con −1px de elevación.
- **Modal** (`box-shadow: 0 24px 60px -12px rgba(10,13,36,.45)`): diálogos.

### Named Rules
**La regla de la hoja suelta.** Solo proyecta sombra lo que es una hoja de papel suelta. Tarjetas, tablas y mesas son planas y se definen con borde.

## Shapes

Esquinas suaves y pequeñas: 6px (radio) para botones, campos, tarjetas y mesas; 4px (hoja) para hojas de papel; 3px (sello) para sellos de estado. La perforación del talonario es un borde superior dentado hecho con máscara (`radial-gradient` de círculos de 4px cada 16px) y marca toda comanda: formulario de reserva, ticket y hoja de login. Las líneas son la gramática: 1.5px sólida para contornos, 2px de tinta bajo cada cabecera de comanda, 1.5px punteada para cortes y separaciones, puntos de relleno entre platillo y precio. Los sellos son rectángulos con borde grueso (3–3.5px), girados entre −8° y −9°, en multiplicar sobre el papel. Lo único redondo son los contadores de personas y la cápsula de cantidad del ticket.

## Components

### Buttons
Tinta firme sobre papel; presionar se siente como apretar un sello.
- **Shape:** esquinas suaves (6px), contorno de tinta de 1.5px.
- **Público, tinta:** fondo carbón, texto hoja, 650, 48px de alto, 22px laterales. Hover: carbón vivo, −1px y levante. Active: escala 0.97.
- **Público, canario:** fondo canario con texto carbón, sobre el campo carbón de «Visítanos».
- **App, normal:** superficie blanca, borde fuerte, 38px (44px en móvil). Hover: superficie 2 y borde de tinta.
- **App, primario:** carbón con texto blanco; en modo oscuro canario con texto azul noche.
- **App, peligro / fantasma / lateral:** texto rojo con borde mezclado; transparente sin borde; transparente con borde blanco translúcido sobre la barra lateral.

### Chips (sellos de estado)
- **Style:** rectángulo de 3px con borde de 1.5px del color de su texto, 0.7rem, 800, ancho 80%, MAYÚSCULAS. Nunca píldoras.
- **State:** verde OK (pagado, disponible, confirmada, completada), ámbar aviso (abierto, pendiente, reservada), rojo (cancelado, fuera de servicio), carbón vivo (ocupada). Las reservas que llegan del sitio llevan sello rojo con borde punteado.

### Cards / Containers
- **Corner Style:** 6px.
- **Background:** superficie blanca sobre fondo hoja.
- **Shadow Strategy:** ninguna (regla de la hoja suelta).
- **Border:** 1.5px de borde.
- **Internal Padding:** 18px 20px (14px en móvil).

### Inputs / Fields
- **Renglón de comanda (sitio y ticket):** sin caja; texto 500 sobre fondo transparente, línea inferior renglón de 1.5px, etiqueta en mayúsculas tenue encima. Foco: la línea pasa a tinta y el cursor es rojo sello. Error: el texto pasa a rojo sello.
- **Campo de app:** caja blanca, borde de 1.5px, 6px, 38px. Hover: borde fuerte. Foco: borde de tinta y halo canario de 3px.

### Navigation
- **Sitio:** cabecera pegajosa en canario con línea de tinta inferior; enlaces 600 con subrayado que crece de izquierda a derecha en hover; «Personal» como botón contorneado que se rellena de tinta.
- **App:** barra lateral carbón, texto casi blanco, grupos en etiqueta mayúscula a 70% de opacidad, iconos de trazo de 18px y 1.8 de grosor. Ítem activo: rectángulo canario con texto carbón 700. En móvil, cajón deslizante con velo.
- **Pestañas:** texto tenue con línea inferior de 3px en tinta para la activa.

### Comanda (componente firma)
La hoja original del talonario: papel hoja, borde superior perforado, cabecera con título en mayúsculas condensadas y folio rojo, línea de tinta de 2px, renglones de campo y acción de ancho completo. En el sitio es el formulario de reserva sobre dos hojas desfasadas (rosa y canario); al enviar, la hoja se arranca hacia arriba (−115%, −5°, 550ms), la copia rosa se endereza con el folio grande y cae el sello «APARTADA». En la app es el ticket del punto de venta (pegajoso, 370px), con total en cifra grande y el sello «PAGADO» al cobrar.

### Sello
Rectángulo de borde rojo de 3–3.5px, 900, ancho 70%, 1.6–1.9rem, girado −8°/−9°, opacidad 0.9 en multiplicar. Cae desde escala 1.5 y −14° a su posición en 260ms con la curva de salida. Sin movimiento con `prefers-reduced-motion`.

### Plano de mesas
Mesas como rectángulos de tinta cuyo ancho crece con la capacidad; libre en hoja, ocupada rellena de carbón, fuera de servicio punteada a media opacidad. En la app las mesas son tarjetas con número en cifra condensada grande; ocupada usa el fondo de la barra lateral, reservada el fondo ámbar suave.

## Do's and Don'ts

### Do:
- **Do** escribir todo en azul carbón (#1c2c8c) o tinta tenue; el blanco solo como tinta sobre carbón.
- **Do** usar canario, rosa y hoja como campos planos de sección completa, separados por líneas de tinta de 1.5px.
- **Do** reservar el rojo sello (#c41230) para folios, sellos de estado, foco y errores.
- **Do** condensar con el eje de ancho de Archivo (62–85%) los titulares, folios, cifras y sellos, y dejar el texto corrido a 100%.
- **Do** dibujar los estados como sellos rectangulares con borde (3px de esquina), no como píldoras rellenas.
- **Do** marcar toda comanda con la perforación superior y la línea de tinta de 2px bajo su cabecera.
- **Do** usar cifras tabulares en todo número y alinear precios a la derecha.
- **Do** mantener 44px de objetivo táctil en móvil y apagar toda animación con `prefers-reduced-motion`.
- **Do** usar como foco un anillo rojo sello de 3px, y canario cuando el fondo es carbón.

### Don't:
- **Don't** usar negro, gris neutro, crema ni serif: el sistema rechaza la estética de café de categoría.
- **Don't** construir la carta como rejilla de tarjetas con foto; es una lista de renglones con puntos de relleno hasta el precio.
- **Don't** usar el rojo sello en botones, titulares o fondos.
- **Don't** dar sombra a tarjetas, tablas o mesas; solo las hojas de papel sueltas la llevan.
- **Don't** convertir el panel de la app en gris genérico con un acento: barra lateral carbón, fondo hoja y canario para lo activo.
- **Don't** poner etiquetas en tinta tenue sobre la copia rosa: ahí la etiqueta va en tinta plena.
- **Don't** inventar datos: dirección, horario y fotos de ejemplo se dicen como tales.
