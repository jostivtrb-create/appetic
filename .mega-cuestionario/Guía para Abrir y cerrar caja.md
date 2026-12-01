# Guía para Abrir y cerrar caja

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.

- **Tarea:** Dos pedidos de Camilo (audio del 30-nov-2026, cafetería All In): (1) **abrir y cerrar la caja cada día** con base (ej. $100.000), cierre contando efectivo y verificando Nequi, con descuadre (+/−); caja cerrada = no se vende; los fiados se tienen en cuenta. (2) **Una compra para varios productos**: si compra café, que se sume a tinto, café con leche, etc. (hoy cada línea va a un solo producto).
- **Inicio:** 1 de diciembre de 2026
- **Estado:** ✅ Terminado (1-dic-2026) · en producción · la opción queda apagada en la cafetería hasta que el dueño la prenda
- **Proyecto:** `appetic`

---

## 1. Objetivo

Que cada día se sepa si la caja cuadra (efectivo y Nequi) con un abrir/cerrar formal, y que lo que se compra para varios productos les reparta el costo a todos.

---

## 2. Decisiones CERRADAS

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | **Abrir y cerrar caja es una opción por local, apagada por defecto.** «Cuentas del negocio» D7 (sin abrir ni cerrar) sigue para los locales que no la prendan. | P1 (choque resuelto por Stiven). |
| D2 | **Al cerrar se deja la base para mañana y el resto del efectivo se entrega** (sale de la caja hacia quien lo recibe). | P2. |
| D3 | **Nequi (y cada cuenta que no es efectivo) se verifica escribiendo lo que dice su app**; Appetic compara. | P3. |
| D4 | **Un descuadre queda anotado y la caja se ajusta a lo contado** (mañana se arranca con lo que de verdad hay). El dueño ve el historial de cierres y quién cerró. | P4. |
| D5 | **Una compra para varios productos se reparte según lo que cada uno gasta de verdad** (recetas × lo vendido en el período). | P5. |
| D6 | **Caja cerrada = no se cobra**; primero hay que abrir. | S1. |
| D7 | **Los pedidos (WhatsApp, mesero, QR) se reciben con la caja cerrada**; solo no se cobran hasta abrir. | S2. |
| D8 | **El cierre arma el reporte del día** con un botón para mandarlo por WhatsApp. | S3. |

---

## 3. Suposiciones del agente

- **S1** — **Choque con decisiones viejas** (se pregunta en la ronda 1): «Cuentas del negocio» D7 = sin abrir ni cerrar caja, saldos continuos; «Mejoras frente a Loggro» D17/D18 = arqueo cuando quieran y el cajero cuenta a ciegas.
- **S2** — Los saldos de Appetic son continuos (`resumen/saldos`): el «debería haber» del cierre = saldo de Efectivo en ese momento (ya incluye base, ventas, gastos, abonos y movimientos). No hace falta sumar a mano. *(de `src/services/cuentas.js`)*
- **S3** — El conteo de billetes ya existe (🧮 Contar, `ContarCaja.jsx` + `/api/arqueo`): el cierre lo reutiliza.
- **S4** — Lo fiado no es plata en la caja: en el cierre sale aparte («Fiado hoy»), nunca suma al efectivo esperado. *(guía «Cafetería en Appetic» F4)*
- **S6** — Config: `local.cajaDiaria = { activa, base }` en *Configuración › Cuentas y pagos* (Paquete Contabilidad). Base por defecto $100.000.
- **S7** — Abrir: quien abre cuenta el efectivo; si no es la base que debía haber, la diferencia se anota y se ajusta (D4). Se puede reabrir el mismo día si cerraron temprano.
- **S8** — Abrir y cerrar lo hacen el dueño y el cajero. El cajero ve el descuadre solo si el local tiene «El cajero ve cuánto hay en caja»; si no, cuenta a ciegas como hoy (Loggro D18) y el dueño lo ve en el historial.
- **S9** — El cierre lo hace el servidor (`/api/caja`, como `/api/arqueo`): lee los saldos, guarda el turno, ajusta y anota la entrega en una sola transacción. Necesita internet.
- **S10** — La entrega es un «retiro» de Efectivo con concepto «Entrega del cierre · a <quien>»; se elige a quién (los dueños) — no es gasto ni baja la ganancia.
- **S11** — «Repartir según lo que gasta»: en la línea de la compra, «Repartir entre varios productos» con los productos que llevan ese insumo en su receta ya marcados; el costo se reparte al calcular la rentabilidad (vendido × receta en ese mes); si ninguno se vendió, partes iguales.
- **S5** — Una línea de compra hoy tiene un solo `destino` (`CompraInsumos.jsx`); el material viejo tenía «repartir entre varios» en partes iguales. *(de `src/utils/rentabilidad.js`)*

---

## 4. Descartado

*(nada todavía)*

---

## 5. Estado de las rondas

- **Ronda 1 — Visión general** ✅ respondida · `Cuestionario-1-Abrir-cerrar-caja.html`
- **Ronda 2** ❌ no se hace: ya no queda nada que adivinar.

---

## 6. Incógnitas abiertas

Ninguna.

---

## 7. Plan de implementación

- [x] 1 · `utils/cajaDiaria.js` (cuadre, entrega, reporte) con pruebas; `api/caja.js` (abrir / cerrar en transacción); reglas `caja/estado` y `turnos` (solo lectura).
- [x] 2 · Configuración › Cuentas y pagos › «Abrir y cerrar caja» (activa + base).
- [x] 3 · Caja: estado en vivo; cerrada → aviso «Abrir caja» y no se cobra; abierta → botón 🔒 Cerrar en la cabecera; hojas de abrir y de cerrar; reporte por WhatsApp.
- [x] 4 · Cuentas: historial de cierres (quién, cuándo, descuadres, entregas).
- [x] 5 · Compra para varios productos: «Repartir entre varios» en la línea, con los de la receta marcados; rentabilidad por consumo.
- [x] 6 · Probado, reglas (`caja`, `turnos`) desplegadas y subido a `main`. Prenderla: Configuración › Cuentas y pagos › Abrir y cerrar caja.

---

## 8. Bitácora

- **1-dic-2026** — Audio de Camilo transcrito; investigación y ronda 1.
- **1-dic-2026** — Construido. `src/utils/cajaDiaria.js` (abrir, cerrar, ajuste, entrega, reporte) + `api/caja.js` (una transacción: turno, estado, ajustes y entrega como movimientos con sus resúmenes) + `src/services/cajaDiaria.js` (Firestore y vista previa). Caja: con la caja cerrada sale «🔐 La caja está cerrada · Abrir caja» y cobrar avisa «Abre la caja para cobrar» (los pedidos siguen entrando, D7); abierta, 🔒 Cerrar en la cabecera. Cierre: lo vendido hoy por cuenta y lo fiado, efectivo contado y lo que dice cada app (Nequi), la entrega a quién (los socios sugeridos) y el reporte por WhatsApp. Cuentas › 🔐 Cierres de caja: historial con quién abrió/cerró, descuadre por cuenta y entrega. Config: «Abrir y cerrar caja» con la base. Compra para varios productos: «Para varios productos (según lo que gasta cada uno)» con los productos que llevan ese insumo en su receta ya marcados; la rentabilidad reparte con `consumoPorProducto` (vendido × receta) y, si nadie lo vendió, en partes iguales. 6 pruebas nuevas en `prueba-appetic.mjs`. Probado en la vista previa (abrir, cobrar bloqueado, cerrar con descuadre, historial, repartir).
- *Decidido sobre la marcha:* en el celular, los botones de la cabecera de la Caja (🔒 🔁 🤝 🧮) pasan a una segunda fila para que los saldos no se monten; el ajuste y la entrega son «Meter/Sacar» (no cambian la ganancia).
- **1-dic-2026** — Reglas desplegadas y subido a `main`. Cuestionario HTML borrado.
