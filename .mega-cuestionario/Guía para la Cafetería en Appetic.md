# Guía para la Cafetería en Appetic

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.
> Si se cierra la sesión, se retoma leyendo este archivo.

- **Tarea:** Sacar la cafetería (Mirador el Monumento / «All In · Café Bar Mirador», antes La Catrina) de Registro-Infiniity y montarla en Appetic, autosuficiente, sin perder funciones y llevando el diseño de su caja sin romper lo genérico de Appetic.
- **Inicio:** 30 de noviembre de 2026
- **Estado:** 🟢 En producción (`main`, 30-nov) con los datos migrados · falta: la semana en paralelo (comparar el primer cierre)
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

### De la ronda 2

| # | Decisión | Por qué |
|---|----------|---------|
| D13 | **Las funciones nuevas van dentro del paquete Contabilidad**, sin precio nuevo: interruptores en Configuración. | P1. |
| D14 | **Los 4 son dueños** (Stiven, Camilo, Gabriel, Jonathan). No hace falta rol «socio». El tope de 2 dueños sube. | P2 + obs P3. |
| D15 | **«Mis cuentas» = cada dueño ve su parte** (lo que le toca, lo entregado, lo que el local le debe) dentro de Cuentas. Solo la cafetería; lo de Infiniity se queda allá. | P3 obs + S2. |
| D16 | **Al cierre la parte de cada socio queda como saldo a favor** hasta que se marca «entregado»; ahí sale de la caja. | P4. |
| D17 | **Camilo compra con plata de la caja de la cafetería**: gasto de insumos pagado con Efectivo o Nequi del local. Desaparecen «Registro de Compras» y «A Compras». | P5. |
| D18 | **Nómina automática por trabajador según el horario**: cada trabajador con su pago por día, se causa solo los días que el horario dice. | P6. |
| D19 | **Rentabilidad por producto = ventas − compras asignadas** (como hoy). Las recetas siguen solo para descontar inventario. | P7. |
| D20 | **Semana en paralelo: se vende solo en Appetic**; al final se compara contra Infiniity. | P8. |
| D21 | **Sin aprobaciones**: lo que registre cualquier dueño cuenta de una. | S1. |
| D22 | **Vender sin señal: se acepta** que saldos e inventario se vean atrasados mientras no haya señal. | S3. |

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
- **S11** — El tope de dueños sube de 2 a 4 para todos los locales (no solo la cafetería). *(D14)*
- **S12** — El cierre semanal deja el reparto como «saldo a favor» por dueño en un documento del local; «entregar» es un retiro de la caja que lo baja. *(D16)*
- **S13** — El 50 % que no va a socios se queda en el negocio, igual que hoy (`computeSplit`: 50 % negocio / 50 % socios, modo recuperación, nadie en negativo, retención mientras haya préstamos). Se porta tal cual. *(de `functions/lib/cierre/reparto.js`)*
- **S4** — Los IDs técnicos en Infiniity siguen siendo `catrina_*`; el nombre visible es «Mirador el Monumento» y el POS «All In · Café Bar Mirador». *(de: `app/src/config/catrina.js` en Registro-Infiniity)*

---

## 4. Descartado (no volver a proponer)

- «Appetic opera, Infiniity reparte» y «solo la caja en Appetic» → se prefirió todo en Appetic (D1).
- Piel exclusiva solo para la cafetería, o cambiar la caja de todos → tema elegible (D4).
- Pasar solo lo vivo / arrancar de cero → se pasa todo (D5).
- **Aprobaciones de Stiven** → confirmado que no (D21).
- **«A Compras» y «Registro de Compras»** → las compras salen directo de la caja (D17).
- Paquete nuevo «Socios» o solo-superadmin → dentro de Contabilidad (D13).
- Rol «socio» de solo ver → los 4 son dueños (D14).
- Nómina fija por día → por trabajador según horario (D18).
- Rentabilidad por receta → compras asignadas (D19).
- Vender en las dos apps a la vez → solo Appetic (D20).

---

## 5. Estado de las rondas

- **Ronda 1 — Visión general** ✅ respondida · `Cuestionario-1-Cafeteria.html`
- **Ronda 2 — Cómo funciona por dentro** ✅ respondida · `Cuestionario-2-Cafeteria.html`
- **Ronda 3** ❌ no se hace: ya no queda nada que adivinar.

---

## 6. Incógnitas abiertas

Ninguna de diseño. Bloqueos de **acceso** (no de decisión):

1. **Migración y alta del local necesitan llaves de Firebase de los dos proyectos** (Infiniity y `appetic-17477`). En la nube no hay cuentas de servicio: el script se corre desde el PC de Stiven, o se dan las llaves a la sesión.
2. **Pasar a `main`** (producción de Appetic) y desplegar reglas/functions: con permiso explícito.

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

Cada fase se construye en la rama `claude/happy-mccarthy-7kkjsb`, con `npm run build` y prueba en vista previa. Nada a `main` sin permiso.

- [x] **F0 · El local** (creado en Firestore el 30-nov; menú real migrado) — `src/dev/allInMirador.js` (menú real desde `catrina_platos`, categorías, Efectivo + Nequi, 4 dueños, cortesía con todos los paquetes), registro en `?preview=1`, `scripts/seed-all-in-mirador.mjs`. Tope de dueños 2 → 4.
- [x] **F1 · Tema «Caja oscura»** (genérico) — interruptor en Configuración › Apariencia; clase en `.pv` que cambia solo las variables de `Caja.css`/`Cobro.css` (fondo espresso, paneles, color del local como acento; la cafetería: dorado). Colores pastel por mesa, animaciones `pop/sube/recien`, presión 0,96. Los locales que no lo prenden no cambian.
- [x] **F2 · Infografía de receta** — campo de imagen en el editor de producto; presión larga del producto en la Caja la abre a pantalla completa; borde dorado si tiene.
- [x] **F3 · Vender sin señal** (todos los locales) — caché local de Firestore y venta escrita sin transacción (lote con `increment`), aviso «sin señal · se sube al volver».
- [x] **F4 · Fiado + abonos** — método «Fiado» en Cobro (también dentro del pago dividido), deudores del local con autocompletar y «debe $X», «Abono» en la Caja (entra a Efectivo o Nequi). Interruptor en Contabilidad.
- [x] **F5 · Compras para qué producto + Rentabilidad** — en Caja › Gastos (compra de insumos): producto / Varios / repartir. Cuentas › Mes: rentabilidad por producto (ventas − compras asignadas).
- [x] **F6 · Nómina automática** — pago por día en cada trabajador; cron en `api/` que causa ayer según el horario. Interruptor en Contabilidad.
- [x] **F7 · Socios, cierre semanal y préstamos** — Config: socios con %, día del cierre, préstamos en orden, reserva y bloque. Cron semanal en `api/` con el motor `computeSplit` portado y sus pruebas. Cuentas › pestaña **Socios**: semana actual, «reparto si se cerrara hoy», semanas cerradas, préstamos, y **Mi parte** (saldo a favor + «Entregar»).
- [x] **F8 · Reglas de Firestore** (desplegadas el 30-nov) para todo lo nuevo + despliegue (con permiso).
- [x] **F9 · Migración completa** (aplicada el 30-nov) — script desde el PC (o con llaves): platos, insumos, recetas, infografías, existencias, ventas, compras, fiados partidos, préstamos, nómina y semanas cerradas. Verificación: saldos e inventario de Appetic = Infiniity el día del corte.
- [ ] **F10 · Semana en paralelo** — se vende solo en Appetic; al cierre se compara con Infiniity.
- [x] **F11 · Infiniity de solo consulta** (30-nov, a pedido de Stiven, antes de la semana en paralelo) — POS y compras del Mirador sin escribir; sacar Mirador de `cierreSemanalAutomatico` y `causarNominaMirador`; AS/Registrar_Material sin Mirador. Luego, borrar.

---

## 9. Bitácora

- **30-nov-2026** — Investigación de las dos apps y ronda 1 entregada.
- **30-nov-2026** — Ronda 1 rehecha con la plantilla nueva (publicada como artefacto, respuestas concretas en las ideas): la copia de la skill en Appetic estaba vieja; se igualó a la de Infiniity.
- **30-nov-2026** — Ronda 1 respondida → D1–D12. Ronda 2 entregada.
- **30-nov-2026** — Ronda 2 respondida → D13–D22. Cerradas las rondas; plan F0–F11 escrito.
- **30-nov-2026** — F1 hecho: `src/pages/Admin/CajaOscura.css` (todo bajo `.pv-oscura`; solo cambia colores) + interruptor «Colores de la Caja» en Configuración › Apariencia (`local.cajaTema`). Mientras se está en la Caja, `html.caja-oscura` oscurece también la cabecera del panel. Probado en vista previa (PC y celular); Sabor del Día sigue igual. Las reglas ya dejaban al dueño escribir `cajaTema` (no está en la lista prohibida).
- **30-nov-2026** — F0: `src/dev/allInMirador.js` (slug `all-in-mirador`, dorado #E8C47C sobre espresso, Efectivo + Nequi, 4 dueños, cortesía). El menú es PROVISIONAL de vista previa. `scripts/seed-all-in-mirador.mjs` crea solo el documento del local, **nunca toca productos** (el seed normal borra los que no están en el archivo y pisaría el menú migrado). `CUPOS_ADMIN` del superadmin 2 → 4.
- **Decidido sobre la marcha:** slug `all-in-mirador`; el menú del cliente también en espresso + dorado (es su marca).
- **30-nov-2026** — F2 hecho: «Cómo se prepara (opcional)» en el editor de producto (sube a `locales/{id}/recetas/`, queda en `producto.recetaImg`; se puede quitar). En la Caja (y en Mesero, que usa el mismo componente) el producto con infografía lleva un borde punteado del color del local; presión larga de 500 ms (o clic derecho en el PC) la abre a pantalla completa. Probado en vista previa. *Decidido sobre la marcha:* está para todos los locales sin interruptor — es un campo opcional del editor, no un panel.
- **30-nov-2026** — F3 hecho: en el panel (`/admin`) Firestore usa caché persistente de una pestaña (`src/config/firebase.js`); el menú de clientes sigue en memoria. Sin señal (`navigator.onLine === false`), `registrarVenta` y `registrarMovimiento` escriben en un lote que se sube solo al volver (marca `sinSenal: true`); con señal siguen en transacción (protege contra cobrar dos veces desde dos cajas). Aviso «Sin señal» del panel reescrito y el toast de la venta lo dice. **Pendiente probar con Firebase real** (aquí no hay llaves): apagar el wifi en el celular, vender, prender y revisar que suba. *Riesgos aceptados (D22):* si la venta sin señal se sube más de 1 día después, las reglas la rechazan (`jornadaCerca`); con cocina, crear la comanda sin señal no funciona (la cafetería no usa cocina).
- **30-nov-2026** — F4 hecho (`src/utils/fiado.js`): «Fiado» es una cuenta más del cobro (id `fiado`, también en «Dividir en dos» = el Mixto de antes); cada pago fiado lleva `cliente {id, nombre}` y el saldo `fiado` es el total que le deben al local. Lo de cada persona en `locales/{id}/fiados/{clienteId}` `{nombre, debe}`, movido en la misma transacción/lote de la venta. **Abono = traslado de `fiado` a Efectivo/Nequi** (botón 🤝 Fiados en la cabecera de la Caja): baja la deuda, sube la caja, no es venta. Eliminar la venta o el abono devuelve la deuda; cambiar el pago también la mueve. Interruptor en Cuentas y pagos › Ajustes › Fiado (solo con Contabilidad). Reglas: colección `fiados` (dueño y cajero) y el cajero puede crear traslados desde `fiado`. Probado en vista previa: fiar $7.000 a «Pedro Pérez» → abonó $3.000 → debe $4.000. *Decidido sobre la marcha:* la misma persona = mismo nombre sin tildes/mayúsculas (`idCliente`); sin propina en lo fiado.
- **30-nov-2026** — F5 hecho (`src/utils/rentabilidad.js`, copia de `margenPorProducto` de Infiniity con la forma de Appetic): interruptor «Rentabilidad por producto» en Cuentas y pagos › Ajustes (`local.rentabilidad`, Contabilidad). En Caja › Gastos aparece «💹 ¿Para qué producto?»: sin asignar · Varios · repartir entre varios (partes iguales, redondeo al primero) · un producto; el gasto guarda `destino`/`destinoNombre` o `destinos[]`. Cuentas › Mes: tabla «Cuánto deja cada producto» (vendido − compras asignadas; Varios aparte; ventas y gastos eliminados fuera). Probado en vista previa. *Decidido sobre la marcha:* el selector sale para todo gasto, con «sin asignar» por defecto, porque en Appetic los gastos incluyen arriendo y servicios (en Infiniity solo eran compras de insumos).
- **30-nov-2026** — F6 hecho (`src/utils/nominaAuto.js` + `api/tareas-diarias.js`, tarea de Vercel 3:15 a. m. Bogotá; una sola para nómina y cierres porque el plan de Vercel permite pocas). Igual que «Nómina All In»: **causar** = movimiento `nomina` desde la cuenta `nominaPorPagar` (costo del día trabajado; saldo negativo = lo que se debe); **pagar** = traslado de Efectivo/Nequi a `nominaPorPagar` (sale la plata, baja la deuda, no vuelve a contar como costo). En Cuentas › Nómina cada persona tiene «Gana por día» y «En el horario es» (o se empareja por nombre), y sale «Le debes $X». Interruptor en Cuentas y pagos › Ajustes (`nominaAuto`, guarda `nominaAutoDesde` = el día que se prende; nunca causa hacia atrás de esa fecha, y repone hasta 7 días si la tarea falló). Idempotente (id `nom-<trabajador>-<fecha>`). **Falta en Vercel:** opcional `CRON_SECRET`; la tarea usa la llave `FIREBASE_SERVICE_ACCOUNT` que ya existe. Para la cafetería: un trabajador «Nómina All In» a $40.000 con todos los días en el horario da lo mismo que hoy.
- **30-nov-2026** — F7 hecho (`src/utils/socios.js`): `computeSplit` copiado tal cual de Infiniity — **comparado contra el original en 128 combinaciones, 0 diferencias** — y `calcularAbonos` igual a `calcularAbonosDeuda` (reserva $500.000, bloques de $100.000, en orden). Config en `local.socios {activo, desde, diaCierre, personas[{id,nombre,email,pct}], prestamos[{id,aQuien,nombre,monto}], reserva, bloque}`; se edita en **Cuentas › Socios › ⚙️** (Infiniity no tenía pantalla para préstamos). Cierre automático en `api/_lib/cierreSocios.js` (misma tarea diaria): cierra la semana que termina el día anterior al `diaCierre`, en transacción, id = `hasta`; si un día falló, al siguiente cierra lo pendiente. Guarda `locales/{id}/cierres/{hasta}` (solo servidor) y deja lo de cada socio y cada abono de préstamo en el saldo `entregar_<id>` (D16). **Entregar** = traslado de una caja a `entregar_<id>`. Pantalla: tu parte por entregar (por correo), la semana con «reparto si se cerrara hoy», por entregar con botón, préstamos (debe / pagado), semanas cerradas. Probado en vista previa (botón «Cerrar la semana ahora» solo existe en la vista previa). *Decidido sobre la marcha:* saldo del negocio = plata en las cajas − lo que se debe a socios − nómina por pagar (los préstamos NO se restan, como en Infiniity: esa plata entró al negocio); costos de la semana = gastos + nómina; el % que no es de socios queda en el negocio.
- **30-nov-2026** — F9: `scripts/migrar-cafeteria.mjs`. **Por defecto no escribe**: arma todo, imprime un informe (saldos de arranque, préstamos, fiados, avisos) y lo guarda en `scripts/migracion-cafeteria/` (ignorado por git: trae nombres y plata). Con `--aplicar` escribe. Importa la lógica de Infiniity tal cual desde su repo (`stockInsumos`, `costosPorInsumo`, `abonadoPorAcreedor`, `debenAlLocal`) para que existencias, costos y deudas den lo mismo. Los **saldos de arranque son los de Infiniity hoy** (misma regla que `useCatrina`: último cierre + movimientos sin cerrar; las cajas van en negativo allá), no la suma de la historia. Préstamos → `socios.prestamos` con lo que falta (monto − abonado). Lo que la gente le debe al local por préstamos → fiado «(préstamo del local)». Nómina diaria → trabajador «Nómina All In» con su pago por día y todos los días en el horario. Ids fijos `inf-<id>`: se puede repetir. Se niega a escribir si el local ya tiene ventas propias (salvo `--forzar`). Probado con Firebase simulado (venta mixta efectivo+fiado, abono, compra repartida, nómina, préstamos): saldos y deudas correctos; se corrigió un signo de la nómina por pagar. *No pasa:* «A Compras», ventas anuladas, aprobaciones (D17, D21); las semanas cerradas pasan con ventas/costos y el reparto si el cierre lo guardó.

### Lo que falta y necesita a Stiven (llaves o permiso)

1. **Alta del local:** `node scripts/seed-all-in-mirador.mjs` (con `scripts/serviceAccount.json` de Appetic).
2. **Migración:** antes, aprobar o rechazar todo lo pendiente en Infiniity. Luego `node scripts/migrar-cafeteria.mjs --infiniity <llave de Infiniity> --appetic scripts/serviceAccount.json`, revisar el informe y repetir con `--aplicar`.
3. **Reglas de Firestore** de Appetic (`fiados`, `cierres`, abonos del cajero): desplegar con /Actualizar_Reglas_Firebase.
4. **Pasar la rama a `main`** (producción de Appetic en Vercel). Opcional en Vercel: `CRON_SECRET`.
5. **Semana en paralelo (D12/D20):** se vende solo en Appetic; al cierre del miércoles se compara contra Infiniity.
6. **F11 · Infiniity de solo consulta:** después de la semana en paralelo. Se hace en otra sesión sobre Registro-Infiniity (POS y compras del Mirador sin escribir, sacar Mirador del cierre y de `causarNominaMirador`, AS sin Mirador; functions con la otra cuenta).
7. **Probar sin señal en un celular real** (F3).
- **30-nov-2026** — Con las llaves de servicio de los dos proyectos: local creado, migración en prueba → revisada por Stiven → **aplicada** (30 productos, 25 recetas, 75 insumos, 856 ventas, 328 movimientos, 40 semanas cerradas) y verificada leyendo Firestore. Código subido a `main` con su permiso. El detalle de saldos, fiados y préstamos está en el informe local de la migración (no va al repo).
- **Problema y decisión (Stiven):** el fiado contado solo con ventas y abonos de la cafetería salía inflado: en Infiniity cada persona tiene una sola cuenta y varios pagaron por otro lado. Regla: **nadie le debe a la cafetería más de lo que debe en total en Infiniity** (el script lo hace solo).
- **Problema:** un préstamo de socio estaba en su cuenta personal, no en la de socio: ahora se empareja por nombre.
- **Bloqueo:** la llave de servicio de Appetic no puede desplegar reglas (403 en firebaserules). Falta darle el rol «Administrador de reglas de Firebase» en IAM, o desplegarlas desde el PC.
- **30-nov-2026** — Stiven le dio a la cuenta de servicio de Appetic el rol «Administrador de reglas de Firebase»; reglas desplegadas (`firestore.rules`). Llaves borradas de la sesión.
- **30-nov-2026** — F11 hecho en Registro-Infiniity (`c6fe1c3`, en `main` con permiso): bandera `MIRADOR_EN_APPETIC` en `app/src/config/catrina.js`; todas las escrituras de `catrinaAcciones`/`catrinaCuentas` llaman `soloConsulta()` y fallan con el aviso; el POS muestra «La caja se mudó a Appetic» con el link; el panel queda con Resumen, Rentabilidad y Mis cuentas (sin Menú ni Insumos); Compras ya no ofrece ni guarda Mirador; AS (`compra.mjs`) lo rechaza. Datos (`catrina_config/ajustes`): `nominaDiaria.activa = false` (la de `causarNominaMirador` ya no causa: así no queda doble con la de Appetic) y `prestamos = []` (el cierre de Infiniity ya no abona; copia en `prestamosEnAppetic`). No hizo falta desplegar functions. *Queda en los libros de Infiniity:* los saldos viejos de las cuentas de Mirador (Efectivo/Nequi Mirador, etc.); la plata real ya está contada en Appetic.
- **30-nov-2026 · Decisión de Stiven (cambia D8):** los fiados NO se parten: **todas las deudas de la cafetería se quedan en Infiniity** (en la cuenta de cada persona, se cobran allá por Cuentas) y **Appetic arranca sin fiados**. Se borraron los fiados migrados en Appetic (`fiados` vacío, saldo `fiado` = 0); efectivo y Nequi quedaron igual. En Infiniity se probaron y luego se **borraron** cuatro movimientos de traslado de deuda, así que allá quedó todo como estaba. El fiado sigue prendido en Appetic para lo que se fíe desde ahora.
- **30-nov-2026** — Socios rediseñado con las piezas del panel (franja de cifras, tarjetas con margen, días en botones, préstamos con barra de lo devuelto); en `main` y verificado en el sitio.
- **30-nov-2026 · Cierre de mudanza en Infiniity (con permiso):** los dos sistemas iban a cerrar la misma semana (25–30 nov) el miércoles 2-dic y Infiniity ya no retenía a los socios (préstamos vaciados). Decisión: **la semana 25 nov–1 dic la cierra Appetic** (allá están la caja y los préstamos) y en Infiniity cada cuenta de la cafetería (Ganancia, Insumos, Movimientos, la principal, Efectivo, Nequi y Nómina All In) quedó en $0 con un movimiento `catrina_mudanza_appetic` (ids `mudanza_appetic_*`) contra la cuenta de archivo «Mirador (en Appetic)». Verificado: todas en $0. «Registro de Compras» (compartida) y las deudas de las personas no se tocaron.
