# Guía Modo Perfecto — toda la app

Pasada completa de `/Modo_Perfecto` por Appetic, **panel por panel, en orden**. Cada panel se
analiza de cero (mirar, medir en 360/390/768/1280/1440, recorrer cada tarjeta) — no se aplican
cambios en serie. Al terminar un panel se anota aquí qué se decidió y se marca ✅.

Estados: ⬜ pendiente · 🔄 en curso · ✅ terminado

## Orden

### Panel del local (admin)
1. ✅ **Caja** — Vender, Ventas, Gastos, Inventario, Cobro, Contar, Mover, Fiados, Abrir/Cerrar caja
2. ✅ **Cuentas** — saldos, cierres, nómina, socios
3. 🔄 **Inventario** — insumos, enlazar productos, contar, proveedores
4. ⬜ **Mesero**
5. ⬜ **Cocina** (comandas)
6. ⬜ **Domicilios**
7. ⬜ **Difundir**
8. ⬜ **Configuración** — catálogo, menú del día, negocio, apariencia, pagos, equipo, impresora, pantalla, horario, plan

### Lo que ve el cliente
9. ⬜ **Inicio** (lista de locales)
10. ⬜ **Menú del local** — portada, categorías, producto, carrito
11. ⬜ **Checkout**
12. ⬜ **Mi pedido / Pedidos / Favoritos / Cuenta / Datos**

### Pantallas especiales
13. ⬜ **TV y Cocina TV**
14. ⬜ **Superadmin**

---

## Bitácora por panel

### 1. Caja ✅ (2026-12-03)

**Decidido y hecho**
- Cabecera: se quitó el bloque «logo + nombre + CAJA · JUEVES» (repetía la cabecera del panel). La franja de plata ocupa todo el ancho; en el celular los botones dicen Mover / Fiados / Contar (antes solo ícono).
- Pestañas Vender · Ventas · Gastos · Inventario en el PC: tipo carpeta, repartidas a lo ancho. En el celular siguen como barra de abajo.
- Vender: ~~categorías en desplegable~~ → **revertido** (Camilo: «no es orgánico» para el cajero). Las categorías vuelven a pestañas de barra a la vista; quedó como excepción en `gustos-aprendidos.md`. Las cuentas (Rápida / Mesa) quedaron dentro de la columna del menú, así el ticket del PC arranca a la misma altura. Botones − + i más grandes (40 px en el celular).
- Cobrar: Efectivo / Nequi en columnas iguales; Descuento y Propina con opciones del mismo ancho (en el celular el rótulo va encima para que no se corten); billetes del mismo ancho y «Otro» debajo a lo ancho.
- Ventas: «Válidas / Eliminadas» pasó a desplegable «Mostrar ▾»; sin título repetido; lista a todo el ancho en el PC.
- Gastos: sin título repetido; las dos opciones (Insumos / Material) lado a lado y compactas; papelera de 40 px cuadrada; casillas de «repartir compra» y nombres sugeridos de fiados en rejilla, sin pastillas.
- Contar la caja: − / + / cantidad de 40 px; la columna de subtotal muestra «—» cuando está en cero (antes quedaba un hueco); el botón Guardar queda fijo abajo y a lo ancho.
- Mover plata: cuentas en columnas iguales.
- «La caja está cerrada»: de un bloque gigante a una fila (candado · texto corto · Abrir caja).
- Revisado también en la caja oscura (All In · Mirador).

**Componentes compartidos tocados** (se verán en otros paneles): `cb-cuentas` (cuentas en columnas iguales: Cobro, Gastos, Mover, Contar, Fiados, Cuentas, Nómina, Socios), `cb-fila` (Cobro), `pv-hoja-x` (✕ de las hojas, 40 px), y `CajaVender` también es la pantalla del **Mesero**.

**Se deja a propósito**
- La rejilla de productos no se estira cuando una categoría tiene pocos productos (las fichas deben medir siempre lo mismo).
- La barra de abajo del celular (Vender · Ventas · Gastos · Inventario) es navegación, no pestañas de burbuja.

**Para después**
- `cb-mini` (control segmentado) sigue en Inventario («Qué productos ver») y en «abrir cuenta» de Vender: revisarlos en sus paneles.

### 2. Cuentas ✅ (2026-12-03)

**Decidido y hecho**
- Se quitó el encabezado grande (migas + ícono + «Cuentas» + subtítulo + franja de saldos): «Cuentas» ya salía en la cabecera del panel y en la pestaña, y los saldos viven en Saldos. También se quitó el título «📊 Cuentas» de la lista de la izquierda (nueva opción `sinCab` de `PanelLado`).
- ‹ › de día y mes: botones cuadrados de 40 px.
- Mes: las tres cifras (ticket, ventas, por la app) alineadas arriba; «Lo más vendido» y «Horas pico» uno debajo del otro (lado a lado dejaban un hueco); las tres descargas (Excel, PDF, Para facturar) en una sola tarjeta con botones del mismo ancho y una línea de explicación.
- Saldos: las cuentas llenan el ancho (antes quedaba una columna vacía en el PC); el desglose del saldo del negocio solo aparece si tiene más de una parte (si no, repetía el total).
- Movimientos (también en Caja › Ventas/Gastos e Inventario): en el celular la hora pasa debajo del concepto, que ya no se corta en «Gasto…».
- Nómina: la gente en una sola columna de filas; texto del campo más corto («Nombre de la persona»).
- Horario: «Nadie tiene turno hoy» en una línea, sin caja grande.
- Socios: Reparto y Por entregar uno debajo del otro (sin hueco); el botón de ajustes alineado a la izquierda.

**Patrón que se repite en otros paneles** (decidir igual en cada uno): el encabezado grande `PanelHero` repite el nombre del panel. Se quita en los paneles de arriba (Cuentas, Inventario, Difundir); en las partes de Configuración se mira en su turno.

