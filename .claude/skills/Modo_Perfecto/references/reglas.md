# El manual de estilo del usuario

Estas reglas **mandan sobre el estilo que traiga la app**. Si algo de la app las rompe y está al lado
de lo que estás tocando, se arregla también para que todo quede parejo.

Los colores, la tipografía y los tokens (`var(--…)`) **sí son los de cada app**: las reglas dicen la
**forma**, la app pone el **color**.

---

## 1. Prohibido: las burbujas

| Prohibido | Va en su lugar |
|---|---|
| Pestañas en forma de pastilla redondeada | Pestañas **tipo carpeta** (§2) |
| Filtros o etiquetas tipo chip (`Todos · Falta · Sin costo` en óvalos) | **Desplegable** (§4) |
| Estados en pastilla de color (`Pagado` dentro de un óvalo) | **Texto + punto de color al final** (§5) |

**Permitido** (no lo cuentes como burbuja): el contador redondo de no leídos (`3`), las esquinas
suaves en tarjetas y botones (4–10 px), los avatares redondos.

Cómo reconocer una burbuja en el código: un elemento pequeño con `border-radius` ≥ la mitad de su
alto (o `999px`, `9999px`, `50rem`, `rounded-full`) **y** fondo o borde de color, usado como
pestaña, filtro, etiqueta o estado. `scripts/medir.js` las caza.

## 2. Pestañas: tipo carpeta

- Como pestañas de archivador: la activa tiene el **mismo fondo que el contenido** y se une con él
  (sin borde abajo); las inactivas, fondo un poco más apagado y borde abajo.
- **Ancho repartido por igual** (`flex: 1`) cuando caben; el texto centrado.
- Esquinas redondeadas solo arriba (6 px). Abajo, rectas.
- **En celular, si no caben, se deslizan de lado**: fila con scroll horizontal, sin barra visible, y
  la última pestaña queda **cortada** para que se note que hay más. Al cambiar de pestaña, la activa
  se desliza a la vista (`scrollIntoView({inline:'nearest'})`). Ancho mínimo por pestaña para que el
  texto no se parta (`white-space: nowrap`).
- Una sola fila de pestañas por pantalla. Si hace falta un segundo nivel, el segundo nivel es un
  desplegable o secciones, no otra fila de pestañas.

```css
.pestanas{display:flex;gap:0;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--borde)}
.pestanas::-webkit-scrollbar{display:none}
.pestana{flex:1 0 auto;min-width:96px;white-space:nowrap;text-align:center;padding:10px 14px;
  border:1px solid var(--borde);border-bottom:none;border-radius:6px 6px 0 0;margin-right:-1px;
  background:var(--fondo-apagado);color:var(--texto-suave);position:relative;top:1px;cursor:pointer}
.pestana[aria-selected="true"]{background:var(--fondo-contenido);color:var(--texto);font-weight:600;
  border-bottom:1px solid var(--fondo-contenido)}
.pestanas + .contenido{border:1px solid var(--borde);border-top:none;border-radius:0 0 6px 6px}
```

Accesibilidad mínima: `role="tablist"`, `role="tab"`, `aria-selected`.

## 3. Simetría (la regla que más se nota)

- **Lo que va en la misma fila, mide lo mismo**: tarjetas de cifras del mismo alto y ancho
  (`grid-template-columns: repeat(N, 1fr)` + `align-items: stretch`), botones de una misma barra del
  mismo ancho.
- **Rejillas parejas**: si hay 5 tarjetas, no 3 + 2 descuadradas; mejor 5 en fila en PC y en celular
  2 + 2 + 1 con la última a lo ancho, o cambiar a lista.
- **Márgenes iguales a los dos lados**; mismo espacio entre todos los bloques hermanos (usa la escala
  de la app, nunca valores sueltos).
- **Alineación por columnas**: números a la derecha y con `font-variant-numeric: tabular-nums`;
  textos a la izquierda; acciones de fila siempre en la misma columna.
- **Paneles sin huecos**: dentro de una tarjeta no se reparten dos bloques a los extremos
  (`space-between`) cuando uno es mucho más alto que el otro: el bajo queda flotando en medio de un
  hueco y todo se carga a un lado. Patrón: **cabecera de lado a lado** (qué se mira + su estado, con
  una línea debajo) y **el contenido debajo, alineado a la izquierda**, en filas que crecen hacia
  abajo. Nada centrado verticalmente en un espacio vacío.
- **Controles de una misma fila con la misma altura exacta**: casillas, botón y enlaces de un
  formulario en línea comparten alto (p. ej. 40 px) y el mismo borde de abajo.
- **Botones de solo ícono (‹ ›, ✕, ⋯) cuadrados**: mismo ancho y alto, con un ícono de verdad (no
  un carácter suelto). Al agrandarlos para el dedo se agrandan en las dos medidas, nunca estirados.
- **Cabecera de una pantalla de detalle** (la ficha de alguien, un pedido, una quincena): arriba una
  fila fina de lado a lado (← volver a la izquierda, el contexto y su estado con punto a la derecha)
  con una línea debajo; luego el título (y su subtítulo) a la izquierda y sus acciones a la derecha.
  **Las acciones de un mismo grupo tienen el mismo estilo y tamaño** (p. ej. botones de ícono
  cuadrados con su `title`); nunca una pastilla al lado de un enlace suelto.
- **Rejillas de tarjetas con `auto-fit`, no `auto-fill`**: con pocas tarjetas, `auto-fill` deja
  columnas vacías en pantalla ancha; `auto-fit` las estira para ocupar el ancho.
- **Varias cosas del mismo tipo con datos (plataformas, cuentas, productos de un pedido): lista de
  filas parejas, no tarjetas.** Una fila por cosa con sus columnas alineadas (nombre · datos · estado ●
  · valor a la derecha · ⌄). Las tarjetas crecen distinto según lo que traigan y dejan huecos y filas
  desparejas (3 + 2). Lo que se hace sobre una fila (corregir, cambiar %, conectar) se abre **debajo
  de esa fila**, y solo se abre sola la que necesita que alguien haga algo.
- **Un aviso que se repite en varias filas va una sola vez arriba**, nombrando a quiénes aplica
  («Datos viejos: Chaturbate (hace 19 h), LiveJasmin (hace 20 h)»), con su botón una sola vez.
- **No repetir en el detalle lo que ya dice la fila** (el nick, de dónde salen los datos, el %).
- **Tres cifras, una fila**: 3 tarjetas van 3 en fila en PC y tableta y una por fila en celular;
  nunca 2 + 1 suelta.
- Textos largos se cortan con `…` (o 2 líneas con `-webkit-line-clamp`) para que no descuadren la
  fila; el texto completo en `title`.

## 4. Filtros: desplegable

- Un `<select>` (o el desplegable que ya use la app) con etiqueta corta: **«Mostrar: Todos ▾»**.
- Si hay varios filtros, van en **una fila de desplegables del mismo ancho**, más el buscador si lo
  hay. En celular se apilan a lo ancho, todos iguales.
- El filtro activo se nota en la propia etiqueta («Mostrar: Falta (4) ▾»). Si hay filtros puestos,
  un «Quitar filtros» en texto, no en chip.

## 5. Estados: texto + punto de color al final

```
Ana Gómez ................ Pagado ●
Laura Ruiz ............ Pendiente ●
```

- El estado va **alineado a la derecha** de su fila/columna y el **punto al final**, así los puntos
  quedan en una sola columna vertical (eso es lo simétrico).
- Punto de 8 px, el color del estado; el texto en el color normal del texto (o apenas teñido).
- Colores: verde = bien/pagado, amarillo = pendiente, rojo = vencido/error, gris = inactivo. Usa los
  tokens de la app si existen.

```html
<span class="estado">Pagado<i class="punto" style="--c:var(--ok)"></i></span>
```
```css
.estado{display:inline-flex;align-items:center;gap:6px;justify-content:flex-end}
.punto{width:8px;height:8px;border-radius:50%;background:var(--c)}
```

## 6. Compacta y práctica

- Una pantalla = **una tarea principal**. Lo principal arriba y a la vista; lo de uso raro en «Más».
- **Textos cortos**: títulos de 1–3 palabras, botones con verbo («Guardar», «Registrar pago»), sin
  párrafos explicativos en pantalla (si hace falta, una línea gris).
- Sin espacio muerto ni tarjetas gigantes para poco contenido. Sin repetir el mismo dato en dos
  lugares de la misma pantalla.
- Listas largas: de a 40 con «Ver más», o paginadas.
- Botones táctiles de al menos 40 px de alto en celular.

## 7. App conectada

Cada cosa se tiene que poder cambiar **desde donde el usuario la va a buscar**, no por una ruta larga
(Administración › Apps › Chaturbate › buscar a la modelo › editar).

- Si el dato pertenece a algo (una persona, un producto), **se edita desde la ficha de ese algo**.
- Si el panel completo es muy grande para meterlo ahí, la ficha muestra un resumen y un enlace
  directo **«Cambiar X →»** que abre el panel exacto, ya filtrado en ese elemento, y con «← Volver» a
  donde estaba.
- Todo nombre de algo (persona, producto, cuenta) que aparece en una lista **abre su ficha**.
- Al construir algo nuevo, pregúntate: *¿desde qué otras pantallas lo buscaría el usuario?* y pon
  ahí el atajo.

Los atajos son **navegación**: no duplican lógica. Si para editar en el sitio hay que reusar un
formulario, se reusa el componente que ya existe, no se copia.

## 7b. Semi-automático: la app trabaja, la persona solo confirma

Cada pantalla tiene que ser **íntegra y útil**: que ahorre trabajo, no que lo añada. Si algo lo puede
hacer la app sola, lo hace; a la persona le queda decidir y confirmar.

- **Lo pendiente llega solo.** Nadie debería recorrer elemento por elemento para descubrir qué falta
  o qué cambió: la app lo avisa por donde la persona ya mira (notificación, mensaje, aviso arriba),
  con un enlace directo al lugar exacto donde se resuelve.
- **Resolver es un toque.** Aprobar, marcar como hecho o responder sin formularios largos; lo que
  haya que avisarle a otra persona se lo avisa la app.
- **Sin franjas de resumen ni contadores de adorno.** «Abierta · 3 por resolver · 40 de 48 la vieron»
  ensucia la pantalla y nadie lo usa. Lo pendiente se avisa (notificación, mensaje) y se marca en el
  propio elemento (punto de color al final, §5), no en un tablero aparte.
- **Rellenar, calcular y recordar es tarea de la app.** Valores por defecto sensatos, datos que ya
  existen precargados, recordatorios en el momento justo.
- **Todo conectado.** Lo que se hace en una pantalla se refleja solo en las demás (§7); nada de
  copiar a mano un dato de un lugar a otro.

## 8. Celular y PC

- **Nada se sale a lo ancho** en ningún tamaño: 360, 390, 768, 1024, 1280 px. Sin scroll horizontal
  de la página (las pestañas de §2 sí se deslizan, dentro de su fila).
- En PC se aprovecha el ancho (rejillas, dos columnas) sin estirar textos a 1.500 px: contenido con
  ancho máximo y centrado.
- Tablas anchas: en celular pasan a tarjetas/filas apiladas, no a una tabla diminuta.
- Nada tapado por barras fijas (barra inferior, botón flotante, chat).
- **Modo claro y oscuro**: si la app tiene los dos, se revisan los dos.
