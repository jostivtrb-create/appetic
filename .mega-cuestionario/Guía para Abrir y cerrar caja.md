# Guía para Abrir y cerrar caja

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.

- **Tarea:** Dos pedidos de Camilo (audio del 30-nov-2026, cafetería All In): (1) **abrir y cerrar la caja cada día** con base (ej. $100.000), cierre contando efectivo y verificando Nequi, con descuadre (+/−); caja cerrada = no se vende; los fiados se tienen en cuenta. (2) **Una compra para varios productos**: si compra café, que se sume a tinto, café con leche, etc. (hoy cada línea va a un solo producto).
- **Inicio:** 1 de diciembre de 2026
- **Estado:** 🟡 Ronda 1 entregada, esperando
- **Proyecto:** `appetic`

---

## 1. Objetivo

Que cada día se sepa si la caja cuadra (efectivo y Nequi) con un abrir/cerrar formal, y que lo que se compra para varios productos les reparta el costo a todos.

---

## 2. Decisiones CERRADAS

*(ninguna todavía)*

---

## 3. Suposiciones del agente

- **S1** — **Choque con decisiones viejas** (se pregunta en la ronda 1): «Cuentas del negocio» D7 = sin abrir ni cerrar caja, saldos continuos; «Mejoras frente a Loggro» D17/D18 = arqueo cuando quieran y el cajero cuenta a ciegas.
- **S2** — Los saldos de Appetic son continuos (`resumen/saldos`): el «debería haber» del cierre = saldo de Efectivo en ese momento (ya incluye base, ventas, gastos, abonos y movimientos). No hace falta sumar a mano. *(de `src/services/cuentas.js`)*
- **S3** — El conteo de billetes ya existe (🧮 Contar, `ContarCaja.jsx` + `/api/arqueo`): el cierre lo reutiliza.
- **S4** — Lo fiado no es plata en la caja: en el cierre sale aparte («Fiado hoy»), nunca suma al efectivo esperado. *(guía «Cafetería en Appetic» F4)*
- **S5** — Una línea de compra hoy tiene un solo `destino` (`CompraInsumos.jsx`); el material viejo tenía «repartir entre varios» en partes iguales. *(de `src/utils/rentabilidad.js`)*

---

## 4. Descartado

*(nada todavía)*

---

## 5. Estado de las rondas

- **Ronda 1 — Visión general** 🟡 entregada, esperando · `Cuestionario-1-Abrir-cerrar-caja.html`

---

## 6. Incógnitas abiertas

1. ¿Abrir/cerrar es una opción por local o cambia para todos? *(ronda 1)*
2. ¿Qué pasa con la plata al cerrar (queda la base, se saca lo demás…)? *(ronda 1)*
3. ¿Cómo se verifica Nequi? *(ronda 1)*
4. ¿Qué pasa con un descuadre? *(ronda 1)*
5. ¿Cómo se reparte una compra entre varios productos? *(ronda 1)*

---

## 7. Plan de implementación

*(al cerrar las rondas)*

---

## 8. Bitácora

- **1-dic-2026** — Audio de Camilo transcrito; investigación y ronda 1.
