# Guía para Registrar gasto

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.

- **Tarea:** Rehacer «Registrar gasto» de la Caja (Caja › 💸 Gastos): primero ¿insumo o material para el local?; insumo con factura → foto a Gemini con un prompt que devuelve un texto que se pega en Appetic y registra todo (total, proveedor, costos, cantidades, presentación); sin factura → líneas a mano con la presentación del insumo (unidad, peso, caja, paquete…); material → concepto y valor.
- **Inicio:** 30 de noviembre de 2026
- **Estado:** ✅ **Terminada** — en producción (`main`, 30-nov, verificado en el sitio) · queda solo probarla con una factura real
- **Proyecto:** `appetic`

---

## 1. Objetivo

Que registrar una compra sea guiado y completo, y que con una foto de la factura (pasada por Gemini) quede registrado todo sin escribir línea por línea. Genérico para todos los locales.

---

## 2. Decisiones CERRADAS

### Del mensaje inicial

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | Primero se elige **¿Insumos o Material para el local?** | Idea del usuario. |
| D2 | **Insumos → ¿tienes factura?** Sí: se sube la foto, Appetic arma un prompt, se abre Gemini, y lo que Gemini responde se pega en Appetic, que registra todo (total, proveedor nuevo o actualizado, costo, cantidades y presentación). No: se llena a mano línea por línea. | Idea del usuario. |
| D3 | La cantidad se escribe en la **presentación del insumo** (unidad, peso, caja, paquete…), que se configura en el insumo. | Idea del usuario. |
| D4 | **Material → solo concepto y valor.** | Idea del usuario. |

### De la ronda 1

| # | Decisión | Por qué |
|---|----------|---------|
| D5 | **El material es un gasto más**: baja la ganancia del día y el reparto de la semana (como hoy en Appetic; distinto de Infiniity). | P1. |
| D6 | **Toda la compra es una cosa** (insumos o material). Si una factura trae de las dos, son dos compras. | P2. |
| D7 | **La foto de la factura se guarda** en el gasto para verla después. | P3. |
| D8 | **Un insumo que no existe se crea solo desde la compra**, con su unidad y presentación, marcado «nuevo» en la revisión. | P4. |
| D9 | **Sin crédito con proveedores**: siempre se paga al momento (Efectivo/Nequi). | P5. |
| D10 | **Siempre se revisa antes de guardar**: Appetic muestra la lista leída y se corrige. | S1. |
| D11 | **Gemini con copiar y pegar** (gratis); Appetic no llama a ninguna IA. | S2. |
| D12 | Si **el total de la factura no cuadra** con la suma de las líneas, **se avisa y la persona decide**. | S3. |

---

## 3. Suposiciones del agente

- **S1** — Es genérico (como todo lo de la guía «Cafetería en Appetic» D3): vive en Caja › Gastos, sin pantallas nuevas.
- **S2** — El cajero sigue pudiendo anotar gastos, como hoy. *(de `firestore.rules`: el cajero crea `tipo == 'gasto'`)*
- **S3** — El paso de Gemini es igual a «✨ Crear con IA» del banner: se copia el prompt y se abre Gemini en otra pestaña; Appetic no llama a ninguna IA. *(de `AdminConfig.jsx` / `utils/promptIA.js`)*
- **S4** — Hoy un insumo tiene una unidad base (g, ml o unidad, con kg/L para escribir grande) y un costo promedio; no tiene «presentaciones» (caja de 24, paquete de 12). Eso hay que agregarlo. *(de `src/utils/inventario.js`)*
- **S5** — Los proveedores ya existen (`proveedores {nombre, whatsapp, insumos}`, en Inventario › Proveedores). *(de `src/services/inventario.js`)*
- **S6** — «¿Para qué producto?» (rentabilidad) se conserva, **por línea**; Gemini no lo sabe, se elige en la revisión (por defecto sin asignar). *(guía «Cafetería en Appetic» D19)*
- **S7** — Presentaciones en el insumo: `presentaciones: [{ id, nombre, cantidad }]` en su unidad base (ej. Coronita: «Caja» = 24 und; café: «Bolsa» = 500 g). Al comprar se elige presentación + cuántas, o la unidad base directo.
- **S8** — Una factura = **un gasto** con su total y sus `lineas[]` (insumo, presentación, cantidad, valor, producto); cada línea además sube el inventario como hoy (`registrarCompra`). La rentabilidad lee las líneas.
- **S9** — Gemini recibe en el prompt la lista de insumos (con unidad y presentaciones) y de proveedores del local, para que use los mismos nombres; responde **solo un bloque** que empieza por `APPETIC-FACTURA` con JSON. Appetic lo lee aunque venga con texto alrededor.
- **S10** — Proveedor desde la factura: nombre, NIT y teléfono; si ya existe (mismo nombre o NIT) se actualiza y se le suman los insumos comprados.
- **S11** — El cajero puede comprar insumos que ya existen; crear insumos o proveedores nuevos es del dueño (las reglas ya lo dicen así). En la cafetería los 4 son dueños.
- **S12** — Material: concepto, valor y de qué cuenta salió; sin factura ni foto (D4).
- **S13** — Un local sin el Paquete Inventario no ve la primera pregunta: su gasto es como el material (concepto y valor).

---

## 4. Descartado

*(nada todavía)*

---

## 5. Estado de las rondas

- **Ronda 1 — Visión general** ✅ respondida · `Cuestionario-1-Registrar-gasto.html`
- **Ronda 2** ❌ no se hace: ya no queda nada que adivinar.

---

## 6. Incógnitas abiertas

Ninguna.

---

## 7. Plan de implementación

- [x] 1 · `utils/compras.js`: armar la compra, presentaciones → cantidad base, el prompt de Gemini y leer su respuesta (con pruebas).
- [x] 2 · Presentaciones en el editor de insumo (Inventario).
- [x] 3 · Caja › Gastos por pasos: ¿Insumos o Material? → Material (concepto, valor, cuenta) · Insumos → ¿factura? → foto + Gemini + pegar · o a mano → **Revisión** (líneas, nuevos, proveedor, total vs suma, cuenta, producto) → Registrar.
- [x] 4 · Servicio: foto a Storage (`locales/{id}/facturas/`), crear insumos y proveedor, un gasto con `lineas[]`, subir inventario por línea.
- [x] 5 · Rentabilidad lee las líneas; el historial de gastos muestra la factura y las líneas.
- [x] 6 · Probar en vista previa (celular y PC), build, subir a la rama.

---

## 8. Bitácora

- **30-nov-2026** — Investigación y ronda 1.
- **30-nov-2026** — Construido. `src/utils/compras.js` (presentaciones, prompt, leer la respuesta de Gemini aunque traiga texto, ```json```, comas de más o «$ 96.000», emparejar por nombre sin tildes, cuadre y reparto de la diferencia) con 8 pruebas en `prueba-appetic.mjs`. `CompraInsumos.jsx`: ¿factura? → foto (cámara del celular) → «✨ Copiar instrucciones y abrir Gemini» → pegar → **Revisión** (proveedor nuevo/existente con NIT y teléfono, líneas con insumo existente o «＋ nuevo», cuántas × presentación, valor, «Entran X · $/kg», producto) → total contra suma con dos salidas (repartir / el total es la suma) → cuenta → Registrar. Caja › Gastos pregunta primero 🧺 Insumos / 🪑 Material; el material quedó como el formulario de siempre sin la casilla de inventario. Inventario › insumo: «¿Cómo se compra?» (presentaciones). Historial: 🧺/🪑, «N productos» y «📎 factura». Rentabilidad lee el producto de cada línea.
- **Probado en vista previa (390 px):** factura de prueba con 2 cajas de Coronita (5 → 53 und), 2 bolsas de café de 500 g (presentación «Bolsa» creada sola, 1.000 → 2.000 g), «Leche de almendras» nueva (creada, 1 L), proveedor «Distribuidora La 14» creado con NIT y sus 3 insumos; total $125.000 vs suma $124.000 → «Repartirla» → registrada. Sin ensanchar la pantalla.
- *Decidido sobre la marcha:* la foto se toma con la cámara (`capture`), se manda a Gemini adjuntándola allá (Appetic no puede pasársela); el prompt lleva la lista de insumos con sus presentaciones y los proveedores para que Gemini use los mismos nombres. Eliminar una compra devuelve la plata pero **no baja el inventario** (igual que antes); si hace falta, se corrige con Contar.
- **30-nov-2026** — Subido a `main` con permiso y verificado en lo que sirve appetic.vercel.app. HTML de la ronda borrado.
