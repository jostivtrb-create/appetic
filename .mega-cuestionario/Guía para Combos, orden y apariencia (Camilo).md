# Guía para Combos, orden y apariencia (Camilo)

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.

- **Tarea:** 3 pedidos de Camilo (WhatsApp, 3-dic-2026): (1) combos con productos a precio más económico, (2) «no se puede editar el orden de los productos», (3) «en apariencia no se puede editar nada: logo, nombre, colores».
- **Inicio:** 3 de diciembre de 2026
- **Estado:** ✅ Terminada y publicada (3-dic-2026) · reglas desplegadas, `main` en Vercel OK
- **Proyecto:** appetic · Catálogo (`AdminProductos.jsx`, `EditorProducto.jsx`, `useArrastre.js`) y Apariencia (`AdminConfig.jsx`)

---

## 1. Objetivo

_(tras la ronda 1)_ — Regla del usuario: la app debe ser muy fácil, no un laberinto.

## 2. Decisiones CERRADAS

### De la ronda 1

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | Combo **con elección** («1 perro a elegir + 1 bebida a elegir» por $X); el fijo es el caso de una sola opción | Cubre los dos casos |
| D2 | Los combos van en su **propia categoría «Combos»** | Simple, como cualquier categoría |
| D3 | Vender un combo **descuenta los insumos** de cada producto elegido | El inventario ya está andando |
| D4 | Ordenar en celular: botón visible **«↕️ Ordenar»** que pone flechas ▲▼ | Tocar, no arrastrar: no es un laberinto |
| D5 | (S1) El mismo arreglo para **categorías** | Hoy solo se ordenan en PC |
| D6 | El dueño puede cambiar **logo, nombre, descripción y colores del menú** | Pedido de Camilo |
| D7 | Colores: **un color principal** (o sacado del logo) y la app arma el resto | Pedir 6 colores es un laberinto |
| D8 | (S2) La app ajusta sola la letra si el color no se lee | Evita botones ilegibles |
| D9 | (S3) Cambiar el nombre **no** cambia el link | No romper QR impresos |

### De la ronda 2

| # | Decisión | Por qué |
|---|----------|---------|
| D10 | Combo a **precio fijo**, elija lo que elija | Simple; el dueño mete en el combo lo que le sirva a ese precio |
| D11 | Cada producto del combo va **tal cual**; el comentario sirve para «sin cebolla» | Un paso para el cliente y la cocina |
| D12 | **No** se muestra «Ahorras $X» | Decisión del usuario |

## 3. Suposiciones del agente

- **S1** — Combos **no existen** en el panel. Hay «armables» en algunos menús de dev (`armableSeleccion.js`) pero no se crean desde el panel. · *(grep `combo`/`armable` en `src/pages/Admin`)*
- **S2** — Ordenar productos **sí existe**: arrastrando la manija `⠿` (30 px, gris, opacidad .75) en la esquina de cada tarjeta, solo con estado «Todos», orden «Como en el menú» y una categoría abierta. Por eso Camilo no lo encuentra. · *(AdminProductos.jsx:139, 318; Catalogo.css:233)*
- **S3** — Ordenar **categorías** solo se puede en PC (la manija sale al pasar el mouse, `@media (min-width:1024px)`). · *(Catalogo.css:196, 243)*
- **S4** — Apariencia hoy: portada, animación del logo, colores de la Caja. Logo, nombre y `tema` (primary, primaryStrong, primarySoft, onPrimary, accent, bg) los pone el desarrollador. · *(AdminConfig.jsx:255-257, src/dev/saborDelDia.js)*
- **S6** — Combo = un producto más (para el menú, la caja, el mesero, la cocina y el TV) cuyos `gruposOpciones` tienen opciones que apuntan a productos del catálogo (`refProducto`). Así reusa todo el flujo de elegir/carrito/comanda. Se crea con «＋ Nuevo combo» en el Catálogo. · *(utils/adiciones.js, comandaItems.js)*
- **S7** — Para descontar inventario, la venta tiene que guardar qué productos eligió (hoy guarda `opciones` como texto): se agrega la selección a los ítems y `consumoDe` suma las recetas de los productos elegidos. · *(CajaVender.jsx:327-340, utils/inventario.js)*
- **S8** — El logo nuevo se usa donde hoy se lee `local.logo` (menú, TV, panel). El color «sacado del logo» es una sugerencia que el dueño puede cambiar.
- **S5** — Cambiar el nombre no cambia el `slug` (link/QR).

## 4. Descartado

_(nada todavía)_

## 5. Estado de las rondas

- **Ronda 1 — Visión general** ✅ respondida · `Cuestionario-1-Combos-Orden-Apariencia.html`
- **Ronda 2 — Combos por dentro** ✅ respondida · `Cuestionario-2-Combos.html`
- **Ronda 3** ❌ no se hace: no queda nada que adivinar.

## 6. Incógnitas abiertas

_(ninguna)_

## 7. Plan de implementación

- [x] 1 · **Ordenar**: botón «↕️ Ordenar» en la barra del Catálogo → hoja `OrdenarMenu.jsx` con ▲▼ para categorías y, al abrir una, para sus productos (guarda en cada toque). El filtro que se llamaba «Ordenar:» ahora dice «Ver:» (solo cambia la vista).
- [x] 2 · **Apariencia**: nuevas partes «🏷️ Nombre y frase», «🔰 Logo» (se guarda al subir, `subirLogo`) y «🎨 Colores del menú» (10 colores + «Otro» + «Sacar el color de mi logo», vista previa). `utils/colores.js` arma el `tema` desde un color y pone la letra que se lee (contraste WCAG).
- [x] 3 · Reglas: en el local DEMO no se cambian `nombre`, `logo` ni `tema` (como ya pasaba con WhatsApp).
- [x] 4 · **Combos**: «🍱 Nuevo combo» → editor con pestaña «🍱 Qué lleva» (partes con productos del catálogo); va a la categoría «Combos» (se crea sola). Opciones con id `p:<productoId>`; si una parte tiene un solo producto, ya viene elegida.
- [x] 5 · Inventario: `consumoDe` suma las recetas de los productos elegidos en el combo; la Caja le pasa la selección. Los combos no salen en «Enlazar productos».
- [x] 6 · Probado en la demo (celular y PC): ordenar, nombre/logo/color, crear combo y abrirlo en la Caja ($18.000, bebida fija preseleccionada).
- [x] 7 · Desplegar reglas y publicar (`main`).

## 8. Bitácora

- **3-dic-2026** — Revisado el código de los 3 pedidos (S1-S4). Ronda 1 entregada.
- **3-dic-2026** — Ronda 1 respondida (todo lo recomendado + las 3 ideas). Orden y apariencia cerrados. Ronda 2 solo para combos (3 preguntas).
- **3-dic-2026** — Ronda 2 respondida. Construido todo (pasos 1-6).
  - Sobre la marcha: el filtro «Ordenar:» confundía (solo cambia la vista, no el menú): ahora dice «Ver:». Probablemente por eso Camilo creyó que no se podía ordenar.
  - Sobre la marcha: una parte del combo elige 1 producto; para «2 perros» se ponen dos partes (no se puede elegir el mismo producto dos veces en una parte).
  - Sobre la marcha: en el local demo la identidad queda bloqueada (🔒), igual que WhatsApp y horario.
  - Pendiente conocido: `local.icono` (si algún local lo tiene) no cambia con el logo nuevo.
- **3-dic-2026** — Publicado: reglas por la API (service-account), `main` en `638a43d`, Vercel ✅. Mensaje para Camilo enviado al usuario.
