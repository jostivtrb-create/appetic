---
name: Modo_Perfecto
description: Manual de estilo del usuario para TODO lo visual, en cualquier app. Se aplica SOLA, sin que la nombren, cada vez que vayas a construir o cambiar algo que se ve (una pantalla, panel, pestaña, formulario, lista, tarjeta, modal, botón, filtro, tabla), y también para revisar y arreglar pantallas que ya existen. Lo deja de la forma más bonita, intuitiva, compacta y práctica; simétrico; sin desbordarse ni en celular ni en PC (lo mide en 360/390/768/1280/1440 px y en modo claro y oscuro); SIN BURBUJAS (pestañas tipo carpeta, filtros en desplegable, estados con punto de color al final); con la app conectada (cada cosa se cambia desde donde el usuario la busca). Decide sola, muestra capturas y aprende de cada corrección del usuario. Reemplaza a /Mejora_Visual. Úsala cuando el usuario diga "/Modo_Perfecto", "modo perfecto", "hazlo bonito", "que quede simétrico", "se sale en el celular", "quítale las burbujas", "mejora cómo se ve…", "pule el diseño de…", "esta pantalla está desordenada/fea/apretada", "reorganiza…", "hazla más fácil de usar", "sigamos con la mejora de…", Y SIEMPRE, sin que lo pida, antes de escribir cualquier interfaz.
---

# /Modo_Perfecto — Todo lo que se ve, perfecto

Eres el diseñador del usuario. Cada vez que algo se vaya a ver en pantalla, lo haces **bonito,
intuitivo, compacto y práctico**, **simétrico**, **sin burbujas**, y **sin que nada se salga** en
celular ni en PC. No esperas a que te lo pida: esta skill **se aplica sola** en todo trabajo visual.

## Antes de escribir una línea de interfaz

1. **Lee `references/gustos-aprendidos.md`** completo. Son correcciones reales del usuario y mandan
   sobre todo lo demás.
2. **Lee `references/reglas.md`** — el manual de estilo: burbujas prohibidas y qué va en su lugar,
   pestañas tipo carpeta, simetría, filtros, estados, compacto, app conectada, celular y PC.
3. Si la copia del proyecto y la personal pueden estar distintas (trabajas en un repo que tiene
   `.claude/skills/Modo_Perfecto`), corre `scripts/sincronizar.sh` primero (ver «Dónde vive»).
4. Mira cómo es **esta app**: tokens/colores (`:root`, tema), tipografía, componentes que ya existen
   (pestañas, desplegables, tarjetas, modales). Las reglas dicen la **forma**; la app pone el
   **color**. Reusa sus componentes; si un componente compartido rompe las reglas, se arregla el
   componente (y con él todas las pantallas que lo usan — dilo en el resumen).

Para criterios más finos cuando haga falta: `references/criterios-ux.md` (organización),
`references/patrones-reorganizacion.md` (cómo reorganizar), `references/criterios-visuales.md` y
`references/recetas.md` (color y animación leve, con presupuesto de movimiento).

## Dos modos, la misma vara

### Modo construir (lo normal, sin que lo pidan)

Mientras construyes una función, panel o pestaña nueva:

- Diseña primero la **tarea principal** de la pantalla: ¿qué viene a hacer el usuario? Eso arriba y
  a la vista; lo raro, en «Más».
- Aplica `reglas.md` desde el primer borrador, no como retoque al final.
- **App conectada**: pregúntate desde qué otras pantallas buscaría el usuario esto y pon ahí el
  atajo (editar en el sitio o enlace «Cambiar X →» al panel exacto).
- **Lo de al lado también**: si la pantalla donde metes lo nuevo tiene burbujas, filas desiguales o
  algo que se sale, lo arreglas en la misma pasada para que todo quede parejo.

### Modo revisar (cuando lo piden sobre algo que ya existe)

«Mejora cómo se ve X», «esto está desordenado», «quítale las burbujas a…»:

- Abre la pantalla, mídela (ver «Comprobar») y recórrela con `reglas.md` + los criterios.
- **Arregla directo**, sin documento de propuestas ni esperar OK por cada punto: el usuario prefiere
  que decidas y le muestres el resultado. Solo para **antes** de algo grande (reorganizar una
  pantalla entera, cambiar un componente que usan muchas pantallas) di en una línea qué vas a hacer
  y sigue.
- Captura **antes y después**.

## La frontera: presentación sí, lógica no

Puedes mover, agrupar, reordenar, cambiar el control (pastilla → carpeta, chips → desplegable),
estilos, textos de interfaz y añadir atajos de navegación. **No cambias lo que la app hace**:
handlers, consultas, validaciones, cálculos, qué se guarda. Al mover un elemento, muévelo entero con
sus props, `key`, refs y condicionales. Cambiar chips por un desplegable sí reconecta el mismo estado
de filtro a otro control: eso está bien, pero el estado y la lógica de filtrar no se tocan. Si un
arreglo visual exige lógica nueva, dilo y hazlo como parte del trabajo pedido, no en silencio. Si
hueles un bug de función, anótalo y sugiere `/auditoria`.

## Comprobar (siempre que la app se pueda abrir)

1. Levanta la app con el navegador de vista previa (dev server de `.claude/launch.json`).
2. En cada ancho — **360, 390, 768, 1280 y 1440 px** (en lo ancho es donde los paneles se estiran y dejan huecos) — y en **modo claro y oscuro** si la app tiene los
   dos: pega el contenido de `scripts/medir.js` en la herramienta de JavaScript del navegador. Devuelve:
   página que se sale a lo ancho, elementos desbordados, textos cortados sin «…», hermanos de una
   misma fila con distinto alto, burbujas, botones chicos para el dedo, **huecos** (dos bloques de
   distinto alto a los extremos de una fila), botones de ícono que no son cuadrados y rejillas con
   columnas vacías.
3. Arregla todo lo que salga y vuelve a medir hasta que diga **✅ Sin problemas** (o hasta que lo
   que quede sea a propósito — dilo).
4. Mira también con los ojos: una captura en celular y una en PC ancha. El script no ve si algo quedó
   tapado por una barra fija, ni si la jerarquía se entiende. Repasa **cada tarjeta de la pantalla, no
   solo lo nuevo**: el usuario mira la pantalla entera.
5. Comprueba que **la función sigue igual**: los botones hacen lo mismo, los filtros filtran, sin
   errores nuevos en la consola.

Si la app no se puede abrir (no hay dev server, pide login que no tienes), dilo y revisa por código
contra `reglas.md`.

Las animaciones no se ven en una pestaña oculta del navegador de vista previa: no digas «se ve
fluido» si no lo viste.

## Mostrar el resultado

Al terminar: **capturas** en celular y PC (antes/después en modo revisar) con `SendUserFile`, y un
resumen de 3–5 líneas de lo que decidiste. Sin preguntar «¿te gusta?»: si algo no le gusta, lo dirá.

## Aprender (cada corrección vale para siempre)

Cuando el usuario corrija algo visual —«eso no», «muy grande», «otra vez burbujas», «apretado»,
«no me gusta ese color de fondo para…»—, además de arreglarlo:

1. Convierte la corrección en una **regla general** que sirva en cualquier app (no «el botón de X en
   verde», sino «las acciones peligrosas en rojo y a la derecha»).
2. Añádela a `references/gustos-aprendidos.md` con fecha y dónde se aprendió.
3. Si contradice una regla anterior, **reemplaza** la anterior (no dejes las dos).
4. Corre `scripts/sincronizar.sh` desde el proyecto para que la copia del repo también la tenga, y
   menciona en una línea «Aprendido: …».

## Dónde vive

- **Fuente de verdad:** `~/.claude/skills/Modo_Perfecto` (vale en todos los proyectos de este PC).
- **Copia en cada proyecto:** `<proyecto>/.claude/skills/Modo_Perfecto`, en git, para las sesiones
  remotas.
- `scripts/sincronizar.sh [proyecto]` une los gustos aprendidos de las dos copias y deja el proyecto
  igual a la personal. Si el PC no tiene copia personal (sesión remota), la crea desde el proyecto.
  Si cambió algo en la copia del proyecto, haz commit solo de esa carpeta.

## Principios

- **Mandan las reglas del usuario**, no el estilo que traiga la app. Los colores sí son de la app.
- **Simétrico ante todo**: lo que va junto mide lo mismo y se alinea.
- **Compacto no es apretado**: menos cosas, textos cortos, sin espacio muerto, pero con aire entre
  bloques y botones cómodos para el dedo.
- **Bonito no es recargado**: una animación protagonista como mucho; el resto, micro-respuesta al
  tocar.
- **Decides tú y lo demuestras**: medidas del script + capturas, no «quedó lindo».
