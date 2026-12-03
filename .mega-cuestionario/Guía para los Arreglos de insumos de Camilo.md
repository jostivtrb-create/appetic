# Guía para los Arreglos de insumos de Camilo

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.
> Si se cierra la sesión, se retoma leyendo este archivo.

- **Tarea:** Camilo (audio 2-dic-2026) pide (1) poder BORRAR insumos que ya no usa y (2) que el agua panela, creada con su costo en ml, sume al costo del producto.
- **Inicio:** 3 de diciembre de 2026
- **Estado:** 🟡 Ronda 1 entregada, esperando
- **Proyecto:** appetic · Inventario (`src/pages/Admin/AdminInventario.jsx`, `src/services/inventario.js`, `src/utils/inventario.js`, `firestore.rules`)

---

## 1. Objetivo

_(se escribe tras la ronda 1)_

---

## 2. Decisiones CERRADAS

_(ninguna todavía)_

---

## 3. Suposiciones del agente

- **S1** — **Causa del agua panela:** en «Nuevo insumo», el campo «¿Cuánto costó eso?» guarda el texto ya formateado (`$5.000`) y luego hace `Number(f.costo) > 0` → `NaN` desde el 2.º dígito → `costoUnit = 0`. Todo insumo creado con costo quedó en $0. Se arregla sí o sí. · *(AdminInventario.jsx, `guardar`, línea ~197)*
- **S2** — Hoy el costo de un insumo existente **no se puede editar**: solo se pone al crearlo o cambia con una compra (`registrarCompra` → `costoTrasCompra`). · *(services/inventario.js)*
- **S3** — Ocultar (`activo:false`) **no** saca el insumo de las recetas: las ventas siguen descontándolo (`consumoDe`) y su costo sigue en `costoPlato` (porId usa todos). La hoja de enlazar ya no lo lista en el selector. · *(AdminInventario.jsx, utils/inventario.js)*
- **S4** — Borrar está prohibido por reglas (`allow delete` solo superadmin en demo). Habrá que cambiar `firestore.rules` y desplegarlas (/Actualizar_Reglas_Firebase).
- **S5** — Los movimientos de inventario y las compras guardan el `nombre` del insumo, así que el historial sigue legible tras borrar.
- **S6** — Hay dos «costos de producto»: el de recetas (Inventario → Enlazar) y el de Rentabilidad (gastos asignados, `utils/rentabilidad.js`). Se pregunta cuál mira Camilo.

---

## 4. Descartado (no volver a proponer)

_(nada todavía)_

---

## 5. Estado de las rondas

- **Ronda 1 — Visión general** 🟡 entregada, esperando · `Cuestionario-1-Insumos-Camilo.html`

---

## 6. Incógnitas abiertas

1. Qué pasa al borrar un insumo enlazado *(ronda 1)*
2. Si «ocultar» convive con «borrar» *(ronda 1)*
3. Cómo se escribe el costo (por L/kg/und o total) y si se puede editar después *(ronda 1)*
4. Si se hacen «preparaciones» *(ronda 1)*
5. Dónde ve Camilo el costo *(ronda 1)*

---

## 7. Plan de implementación

_(al cerrar las rondas)_

---

## 8. Bitácora

- **3-dic-2026** — Investigado el código; encontrada la causa del agua panela (S1). Ronda 1 entregada.
