# Guía para la Cafetería en Appetic

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.
> Si se cierra la sesión, se retoma leyendo este archivo.

- **Tarea:** Sacar la cafetería (Mirador el Monumento / «All In · Café Bar Mirador», antes La Catrina) de Registro-Infiniity y montarla en Appetic, autosuficiente, sin perder funciones y llevando el diseño de su caja sin romper lo genérico de Appetic.
- **Inicio:** 30 de noviembre de 2026
- **Estado:** 🟡 Ronda 2 entregada, esperando
- **Proyecto:** `appetic` (destino) · `Registro-Infiniity` (origen)

---

## 1. Objetivo

Que la cafetería viva sola en Appetic, separada de Infiniity Eventos. Conservar lo que hoy hace en
Infiniity y el look de su caja, sin que los demás locales de Appetic cambien.

---

## 2. Decisiones CERRADAS

### De la ronda 1

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | **Toda la plata vive en Appetic**: ventas, compras, fiados, nómina, préstamos, cierre y reparto. Infiniity deja de ver la cafetería y se desenreda todo (S1 de la ronda). | Quiere la cafetería autosuficiente. |
| D2 | **Se llevan**: fiado + abonos · cierre semanal automático · reparto entre socios · préstamos al local con devolución automática · «Mis cuentas» de socios · nómina diaria automática · compras con «para qué producto» + rentabilidad por producto · infografía de receta con presión larga · vender sin internet. | P2. |
| D3 | **Todo lo nuevo es genérico y apagado por defecto**: cualquier local de Appetic lo puede prender. Tiene que ser **súper óptimo, sin 10 paneles más**: se mete en lo que ya existe. | P2 obs + P3. |
| D4 | **El diseño de la caja entra como tema elegible («Caja oscura»)** que toma el color de cada local; la cafetería lo usa en espresso + dorado y queda igual a hoy. Los demás locales no cambian. | P4. |
| D5 | **Se migra TODA la historia** (ventas, compras, fiados, inventario, recetas, semanas cerradas). | P5. |
| D6 | **Infiniity queda de solo consulta un tiempo y luego se borra** la cafetería de ahí (código, cierre, nómina, cuentas). | P6. |
| D7 | **Local nuevo «All In · Café Bar Mirador»**. «El Monumento» de Appetic es otro negocio y no se toca. | P7. |
| D8 | **Fiados se parten**: lo que se le debe a la cafetería pasa a Appetic; lo de Perros/Infiniity se queda allá. | S2. |
| D9 | **La Caja vende sin señal** (offline real). | S3. |
| D10 | **Cada persona con su rol en Appetic** (reglas de verdad). | S4. |
| D11 | **Camilo registra las compras en Appetic a mano.** AS y /Registrar_Material dejan de registrar compras del Mirador. | S5. |
| D12 | **Una semana en paralelo** antes de apagar Infiniity. | S6. |

---

## 3. Suposiciones del agente

- **S1** — La Caja de Appetic ya copia el ORDEN del POS de La Catrina (fichas ⚡ Rápida/mesas, ticket a la derecha en PC, barra abajo en móvil); lo que falta es la PIEL espresso+dorado. *(de: `Guía para las Cuentas del negocio.md` D23/D29, `src/pages/Admin/Caja.css:1`)*
- **S2** — Appetic ya cubre: inventario por insumos con recetas y descuento por venta, gastos/compras de insumos, arqueo, cajero con permisos, nómina manual, cuentas día/mes, costo y margen por plato, impresora, mesas. No hay que rehacer eso. *(de: código de `src/pages/Admin/` y guías)*
- **S3** — El local irá en estado `cortesia` con todos los paquetes (como Chicken Zone). *(de: `src/dev/chickenZone.js`, commit `4dc05a9`)*
- **S5** — Reparto genérico = un formulario: socios con su %, quién «nunca queda en negativo», préstamos en orden de pago, reserva para surtir ($500.000) y bloque de devolución ($100.000). Los valores de hoy quedan como los de la cafetería. *(deducida de `functions/lib/cierre/*` en Infiniity + D3)*
- **S6** — Cierre semanal: el día se configura (la cafetería: miércoles, corte 3 a.m.), corre con un cron de Vercel en `api/` (Appetic no usa Cloud Functions). *(de `vercel.json`)*
- **S7** — Fiado: los clientes que deben son nombres sueltos del local (autocompletar), no usuarios de la app. *(como en Infiniity)*
- **S8** — Vender sin internet sale para TODOS los locales (no es un interruptor): mejora la Caja de todos. Exige cambiar las transacciones de venta por escrituras que funcionen sin señal. *(D9; `src/services/cuentas.js` usa transacciones, que no corren offline)*
- **S9** — El switch Cafetería / 🍖 Asado pasa a categorías normales del local. *(Appetic ya tiene categorías en pestañas)*
- **S10** — La infografía de receta se sube desde el editor de producto del catálogo (una imagen más), no desde un panel nuevo. *(D3)*
- **S4** — Los IDs técnicos en Infiniity siguen siendo `catrina_*`; el nombre visible es «Mirador el Monumento» y el POS «All In · Café Bar Mirador». *(de: `app/src/config/catrina.js` en Registro-Infiniity)*

---

## 4. Descartado (no volver a proponer)

- «Appetic opera, Infiniity reparte» y «solo la caja en Appetic» → se prefirió todo en Appetic (D1).
- Piel exclusiva solo para la cafetería, o cambiar la caja de todos → tema elegible (D4).
- Pasar solo lo vivo / arrancar de cero → se pasa todo (D5).
- No marcados en P2 (salvo que la ronda 2 diga lo contrario): **aprobaciones de Stiven** y **«A Compras»**.

---

## 5. Estado de las rondas

- **Ronda 1 — Visión general** ✅ respondida · `Cuestionario-1-Cafeteria.html`
- **Ronda 2 — Cómo funciona por dentro** 🟡 entregada, esperando · `Cuestionario-2-Cafeteria.html`

---

## 6. Incógnitas abiertas

1. Cómo se prenden las funciones nuevas (paquete nuevo, dentro de los existentes, o solo superadmin). *(ronda 2)*
2. Personas → roles en Appetic. *(ronda 2)*
3. Qué ve un socio. *(ronda 2)*
4. Al cierre, la parte del socio: ¿sale la plata o queda como saldo a favor? *(ronda 2)*
5. Con qué plata compra Camilo. *(ronda 2)*
6. Cómo se calcula la nómina automática. *(ronda 2)*
7. Costo para la rentabilidad: compras asignadas vs receta. *(ronda 2)*
8. Semana en paralelo: dónde se vende. *(ronda 2)*

---

## 7. Inventario de lo que hay hoy (referencia para no perder nada)

### En Infiniity (origen) — `Registro-Infiniity/app/src/components/catrina/`

- **POS** `PosCatrina.jsx` + `catrina.css` (bloque «POS ALL IN», prefijos `.pos-ai`/`.pai-*`): Vender (⚡ Rápida, mesas con color pastel `COLORES_MESA`, renombrar/borrar con presión larga, Frecuentes, switch Cafetería/🍖 Asado, infografía con presión larga), Cobro (Efectivo / Nequi / Deuda / Mixto, cobro optimista), Ventas (por día, anular solo hoy), Inventario (solo lectura, alertas), Caja (debe haber, Abono, Traspaso, A Compras).
  - Piel: `--ai-bg #16120e`, `--ai-panel #241d17`, `--ai-gold #e8c47c`, gradiente dorado, Inter, `tabular-nums`, `--sel` por mesa con `color-mix`, animaciones `pai-pop/sube/recien/alerta`, presión 0,96.
- **Panel de socios** `CatrinaPanel.jsx`: Resumen por semana (`ResumenCatrina.jsx`), Rentabilidad, Mis cuentas (Gabriel/Jonathan), Menú (`MenuCatrina.jsx`, historial de precios, costo manual, receta), Insumos (`InsumosCatrina.jsx`, contar, aprobar/unir los creados por Camilo).
- **Compras de Camilo** `CompraCatrina.jsx` en `CoordinadorPanel.jsx`, todo `pending_approval`.
- **Datos propios:** `catrina_platos`, `catrina_insumos`, `catrina_inventario_mov`, `catrina_cuentas`, `catrina_config/ajustes` (Nequi, nómina diaria, préstamos), `catrina_anuladas`.
- **Datos compartidos:** `accounts_transactions` (ventas `catrina_venta`, abonos, traspasos, compras, nómina, préstamos), `account_period_closes`, cuenta `Registro de Compras`, cuentas de coordinador, fiados por persona global.
- **Functions:** `cierreSemanalAutomatico` (miércoles 3–23 h), `causarNominaMirador` (2 a.m.), `functions/lib/cierre/*` (reparto 4×12,5 %, `protegerCoordinadores`, `retenerSocios`, `abonoDeuda`).
- **Herramientas:** `asistente-camilo/compra.mjs` (`armarMirador`), `plata.mjs`, skill `Registrar_Material`.
- **Personas:** POS → Gabriel; compras → Camilo; aprueba → Stiven; socios → Camilo, Stiven, Gabriel, Jonathan.

### En Appetic (destino)

- Caja: `src/pages/Admin/AdminCaja.jsx`, `CajaVender.jsx`, `Cobro.jsx`, `CajaVentas.jsx`, `CajaGastos.jsx`, `ContarCaja.jsx`, `Caja.css` (`pv-`).
- Inventario: `AdminInventario.jsx` (Insumos · Recetas · Contar · Proveedores).
- Cuentas: `AdminCuentas.jsx` (Día · Mes · Saldos · Nómina · Horario).
- Piel por local: `tema.skin` → `.local-skin-<id>` (hoy solo en el menú).
- Sin: fiado, cierre semanal, reparto de socios, préstamos, nómina automática, aprobaciones, offline.

---

## 8. Plan de implementación

*(se escribe al cerrar las rondas)*

---

## 9. Bitácora

- **30-nov-2026** — Investigación de las dos apps y ronda 1 entregada.
- **30-nov-2026** — Ronda 1 rehecha con la plantilla nueva (publicada como artefacto, respuestas concretas en las ideas): la copia de la skill en Appetic estaba vieja; se igualó a la de Infiniity.
- **30-nov-2026** — Ronda 1 respondida → D1–D12. Ronda 2 entregada.
