# Guía para Registrar gasto

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.

- **Tarea:** Rehacer «Registrar gasto» de la Caja (Caja › 💸 Gastos): primero ¿insumo o material para el local?; insumo con factura → foto a Gemini con un prompt que devuelve un texto que se pega en Appetic y registra todo (total, proveedor, costos, cantidades, presentación); sin factura → líneas a mano con la presentación del insumo (unidad, peso, caja, paquete…); material → concepto y valor.
- **Inicio:** 30 de noviembre de 2026
- **Estado:** 🟡 Ronda 1 entregada, esperando
- **Proyecto:** `appetic`

---

## 1. Objetivo

Que registrar una compra sea guiado y completo, y que con una foto de la factura (pasada por Gemini) quede registrado todo sin escribir línea por línea. Genérico para todos los locales.

---

## 2. Decisiones CERRADAS

*(ninguna todavía)*

---

## 3. Suposiciones del agente

- **S1** — Es genérico (como todo lo de la guía «Cafetería en Appetic» D3): vive en Caja › Gastos, sin pantallas nuevas.
- **S2** — El cajero sigue pudiendo anotar gastos, como hoy. *(de `firestore.rules`: el cajero crea `tipo == 'gasto'`)*
- **S3** — El paso de Gemini es igual a «✨ Crear con IA» del banner: se copia el prompt y se abre Gemini en otra pestaña; Appetic no llama a ninguna IA. *(de `AdminConfig.jsx` / `utils/promptIA.js`)*
- **S4** — Hoy un insumo tiene una unidad base (g, ml o unidad, con kg/L para escribir grande) y un costo promedio; no tiene «presentaciones» (caja de 24, paquete de 12). Eso hay que agregarlo. *(de `src/utils/inventario.js`)*
- **S5** — Los proveedores ya existen (`proveedores {nombre, whatsapp, insumos}`, en Inventario › Proveedores). *(de `src/services/inventario.js`)*
- **S6** — «¿Para qué producto?» (rentabilidad) se conserva, por línea. *(guía «Cafetería en Appetic» D19)*

---

## 4. Descartado

*(nada todavía)*

---

## 5. Estado de las rondas

- **Ronda 1 — Visión general** 🟡 entregada, esperando · `Cuestionario-1-Registrar-gasto.html`

---

## 6. Incógnitas abiertas

1. ¿El material para el local baja el reparto de la semana o sale aparte (como en Infiniity)? *(ronda 1)*
2. ¿Insumo/material se elige por compra o por línea (una factura con las dos cosas)? *(ronda 1)*
3. ¿Se guarda la foto de la factura en Appetic? *(ronda 1)*
4. Insumos que no existen: ¿se crean solos desde la compra? *(ronda 1)*
5. ¿Compras a crédito con el proveedor? *(ronda 1)*

---

## 7. Plan de implementación

*(al cerrar las rondas)*

---

## 8. Bitácora

- **30-nov-2026** — Investigación y ronda 1.
