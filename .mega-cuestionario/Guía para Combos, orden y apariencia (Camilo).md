# Guía para Combos, orden y apariencia (Camilo)

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.

- **Tarea:** 3 pedidos de Camilo (WhatsApp, 3-dic-2026): (1) combos con productos a precio más económico, (2) «no se puede editar el orden de los productos», (3) «en apariencia no se puede editar nada: logo, nombre, colores».
- **Inicio:** 3 de diciembre de 2026
- **Estado:** 🟡 Ronda 1 entregada, esperando
- **Proyecto:** appetic · Catálogo (`AdminProductos.jsx`, `EditorProducto.jsx`, `useArrastre.js`) y Apariencia (`AdminConfig.jsx`)

---

## 1. Objetivo

_(tras la ronda 1)_ — Regla del usuario: la app debe ser muy fácil, no un laberinto.

## 2. Decisiones CERRADAS

_(ninguna todavía)_

## 3. Suposiciones del agente

- **S1** — Combos **no existen** en el panel. Hay «armables» en algunos menús de dev (`armableSeleccion.js`) pero no se crean desde el panel. · *(grep `combo`/`armable` en `src/pages/Admin`)*
- **S2** — Ordenar productos **sí existe**: arrastrando la manija `⠿` (30 px, gris, opacidad .75) en la esquina de cada tarjeta, solo con estado «Todos», orden «Como en el menú» y una categoría abierta. Por eso Camilo no lo encuentra. · *(AdminProductos.jsx:139, 318; Catalogo.css:233)*
- **S3** — Ordenar **categorías** solo se puede en PC (la manija sale al pasar el mouse, `@media (min-width:1024px)`). · *(Catalogo.css:196, 243)*
- **S4** — Apariencia hoy: portada, animación del logo, colores de la Caja. Logo, nombre y `tema` (primary, primaryStrong, primarySoft, onPrimary, accent, bg) los pone el desarrollador. · *(AdminConfig.jsx:255-257, src/dev/saborDelDia.js)*
- **S5** — Cambiar el nombre no cambia el `slug` (link/QR).

## 4. Descartado

_(nada todavía)_

## 5. Estado de las rondas

- **Ronda 1 — Visión general** 🟡 entregada · `Cuestionario-1-Combos-Orden-Apariencia.html`

## 6. Incógnitas abiertas

1. Modelo del combo (fijo o con elección), dónde se ve y si descuenta inventario *(ronda 1)*
2. Forma de ordenar en celular *(ronda 1)*
3. Qué de la apariencia abre al dueño y cómo elige colores *(ronda 1)*

## 7. Plan de implementación

_(al cerrar las rondas)_

## 8. Bitácora

- **3-dic-2026** — Revisado el código de los 3 pedidos (S1-S4). Ronda 1 entregada.
