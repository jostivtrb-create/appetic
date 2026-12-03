# Guía para Combos, orden y apariencia (Camilo)

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.

- **Tarea:** 3 pedidos de Camilo (WhatsApp, 3-dic-2026): (1) combos con productos a precio más económico, (2) «no se puede editar el orden de los productos», (3) «en apariencia no se puede editar nada: logo, nombre, colores».
- **Inicio:** 3 de diciembre de 2026
- **Estado:** 🟡 Ronda 2 entregada (solo combos), esperando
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
- **Ronda 2 — Combos por dentro** 🟡 entregada · `Cuestionario-2-Combos.html`

## 6. Incógnitas abiertas

1. Precio si elige algo más caro *(ronda 2)*
2. Personalizar productos dentro del combo *(ronda 2)*
3. Mostrar «Ahorras $X» *(ronda 2)*

## 7. Plan de implementación

_(al cerrar las rondas)_

## 8. Bitácora

- **3-dic-2026** — Revisado el código de los 3 pedidos (S1-S4). Ronda 1 entregada.
- **3-dic-2026** — Ronda 1 respondida (todo lo recomendado + las 3 ideas). Orden y apariencia cerrados. Ronda 2 solo para combos (3 preguntas).
