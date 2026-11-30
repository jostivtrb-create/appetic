# Guía para la Cafetería en Appetic

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.
> Si se cierra la sesión, se retoma leyendo este archivo.

- **Tarea:** Sacar la cafetería (Mirador el Monumento / «All In · Café Bar Mirador», antes La Catrina) de Registro-Infiniity y montarla en Appetic, autosuficiente, sin perder funciones y llevando el diseño de su caja sin romper lo genérico de Appetic.
- **Inicio:** 30 de noviembre de 2026
- **Estado:** 🟡 Ronda 1 entregada, esperando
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

---

## 3. Suposiciones del agente

- **S1** — La Caja de Appetic ya copia el ORDEN del POS de La Catrina (fichas ⚡ Rápida/mesas, ticket a la derecha en PC, barra abajo en móvil); lo que falta es la PIEL espresso+dorado. *(de: `Guía para las Cuentas del negocio.md` D23/D29, `src/pages/Admin/Caja.css:1`)*
- **S2** — Appetic ya cubre: inventario por insumos con recetas y descuento por venta, gastos/compras de insumos, arqueo, cajero con permisos, nómina manual, cuentas día/mes, costo y margen por plato, impresora, mesas. No hay que rehacer eso. *(de: código de `src/pages/Admin/` y guías)*
- **S3** — El local irá en estado `cortesia` con todos los paquetes (como Chicken Zone). *(de: `src/dev/chickenZone.js`, commit `4dc05a9`)*
- **S4** — Los IDs técnicos en Infiniity siguen siendo `catrina_*`; el nombre visible es «Mirador el Monumento» y el POS «All In · Café Bar Mirador». *(de: `app/src/config/catrina.js` en Registro-Infiniity)*

---

## 4. Descartado (no volver a proponer)

-

---

## 5. Estado de las rondas

- **Ronda 1 — Visión general** 🟡 entregada, esperando · `Cuestionario-1-Cafeteria.html`

---

## 6. Incógnitas abiertas

1. Qué tan separada queda la plata (todo en Appetic / Appetic opera e Infiniity reparte / solo caja). *(ronda 1)*
2. Qué funciones exclusivas de la cafetería se llevan (fiado, cierre semanal, reparto socios, préstamos, Mis cuentas, nómina automática, aprobaciones, compras por producto + rentabilidad, infografía, offline, A Compras). *(ronda 1)*
3. Genérico vs exclusivo para lo que se lleve. *(ronda 1)*
4. Cómo se lleva la piel de la caja. *(ronda 1)*
5. Migración: qué datos pasan. *(ronda 1)*
6. Qué queda en Infiniity. *(ronda 1)*
7. Local nuevo o el «El Monumento» existente. *(ronda 1)*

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
