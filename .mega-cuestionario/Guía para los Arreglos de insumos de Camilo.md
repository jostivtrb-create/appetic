# Guía para los Arreglos de insumos de Camilo

> Documento vivo. Aquí queda **todo lo decidido**, para no depender de la memoria del chat.
> Si se cierra la sesión, se retoma leyendo este archivo.

- **Tarea:** Camilo (audio 2-dic-2026) pide (1) poder BORRAR insumos que ya no usa y (2) que el agua panela, creada con su costo en ml, sume al costo del producto.
- **Inicio:** 3 de diciembre de 2026
- **Estado:** ✅ Terminada y publicada (3-dic-2026) · reglas desplegadas, app en `main` (Vercel OK) · falta solo que Camilo ponga los precios
- **Proyecto:** appetic · Inventario (`src/pages/Admin/AdminInventario.jsx`, `src/services/inventario.js`, `src/utils/inventario.js`, `firestore.rules`)

---

## 1. Objetivo

Que Camilo pueda **borrar** insumos de verdad (sin que sigan afectando), que lo **oculto deje de afectar**, y que el **costo** de cada insumo (agua panela incluida) se pueda escribir bien —por L/kg/und— y corregir cuando quiera, para que «Le cuesta» en Enlazar productos sea real.

---

## 2. Decisiones CERRADAS

### De la ronda 1

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | Borrar un insumo enlazado: se avisa qué productos lo gastan y, al confirmar, se quita de ellos y se borra | Un paso para él, sin insumos fantasma |
| D2 | Quedan las dos opciones: ocultar (pausa) y borrar (para siempre) | Ocultar se puede deshacer |
| D3 | El costo se escribe como **precio de 1 L / 1 kg / 1 und** | Lo natural para algo preparado en casa como el agua panela |
| D4 | El costo de un insumo existente se puede corregir a mano; las compras lo siguen promediando | Hoy no había forma de arreglar el agua panela |
| D5 | Sin «preparaciones» por ahora | Resuelve ya; se puede hacer después |
| D6 | El costo que Camilo mira es Inventario → Enlazar productos | Es el que sale de los insumos |
| D7 | (S1) Al ocultar, el insumo se quita también de los productos | Si no, cada venta lo seguía descontando |
| D8 | (S2) Aviso arriba con los insumos sin precio, tocables | El fallo dejó varios en $0 |
| D9 | (S3) No se muestra el costo por línea al enlazar | Con el total basta |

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

- **Ronda 1 — Visión general** ✅ respondida · `Cuestionario-1-Insumos-Camilo.html`
- **Ronda 2** ❌ no se hace: no queda nada que adivinar.

---

## 6. Incógnitas abiertas

_(ninguna)_

---

## 7. Plan de implementación

- [x] 1 · Campo de costo: «¿Cuánto vale 1 L/kg/und?» (nuevo y edición), guardado bien por ml/g/und · arregla el $0 (S1)
- [x] 2 · `guardarInsumo` acepta `costoUnit` al editar (Firestore y demo)
- [x] 3 · `quitarDeRecetas` y `borrarInsumo` (lote: recetas + borrado) en los dos motores
- [x] 4 · Hoja del insumo: «❌ Borrar insumo» con confirmación que lista los productos; al ocultar, aviso «se quita de…» y se quita al guardar
- [x] 5 · Aviso «💲 N insumos no tienen precio» con los nombres tocables
- [x] 6 · `firestore.rules`: el dueño puede borrar insumos
- [x] 7 · Probado en la demo (`/sabor-del-dia/admin/inventario?preview=1`): precio $2.000/L → 250 ml = $500; editar a $3.000/L; borrar y ocultar quitan de la receta
- [x] 8 · Desplegar las reglas (/Actualizar_Reglas_Firebase)
- [x] 9 · Publicar la app (pasar a `main` → Vercel)
- [ ] 10 · Camilo: abrir el agua panela y ponerle su precio por litro (y a los demás del aviso 💲)

---

## 8. Bitácora

- **3-dic-2026** — Investigado el código; encontrada la causa del agua panela (S1). Ronda 1 entregada.
- **3-dic-2026** — Ronda 1 respondida (todo lo recomendado). Construido los pasos 1-7 y probado en la demo sin errores.
  - Sobre la marcha: el costo solo se reescribe si cambió el número mostrado, para no pisar con redondeo el promedio de las compras.
  - Riesgo conocido y aceptado: si se elimina una venta VIEJA que gastó un insumo ya borrado, la devolución de stock (`set merge increment`) crea un documento sin nombre; no aparece en la lista (`orderBy('nombre')` lo excluye) ni en recetas, así que no afecta nada visible.
  - Para probar en local hace falta un `.env.local` con claves de mentira (Firebase revienta sin API key); no se sube.
- **3-dic-2026** — Publicado: `main` (Vercel ✅). Reglas desplegadas con la service-account por la API de Firebase Rules (la CLI daba 403 de serviceusage). Mensaje para Camilo enviado al usuario.
