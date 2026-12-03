// /Modo_Perfecto · medir.js
// Se pega TAL CUAL en la pantalla abierta (herramienta javascript del navegador) y devuelve un
// informe de lo que rompe las reglas: desbordes, textos cortados, filas desiguales, burbujas,
// botones chicos. Repetirlo en cada ancho (360, 390, 768, 1280) y en claro/oscuro.
// No modifica nada de la página.
(() => {
  const W = document.documentElement.clientWidth;
  const visible = el => {
    const r = el.getBoundingClientRect();
    if (r.width < 3 || r.height < 3) return false; // fuera los «solo lector» de 1 px
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0;
  };
  const nombre = el => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const c = [...el.classList].slice(0, 2).join('.');
    if (c) s += '.' + c;
    const t = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return t ? `${s} «${t}»` : s;
  };
  // ¿El elemento vive dentro de un contenedor que se desliza o recorta a lo ancho a propósito?
  const dentroDeScroll = el => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return true;
    }
    return false;
  };
  const todos = [...document.body.querySelectorAll('*')].filter(el =>
    !['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'svg', 'path'].includes(el.tagName) && visible(el));

  const informe = {
    ancho: W,
    // El tema que de verdad se ve (por el fondo), no la preferencia del sistema
    tema: (() => {
      for (const e of [document.body, document.documentElement, document.querySelector('#root, #app, main')]) {
        const m = e && getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
        if (m && (m[3] === undefined || +m[3] > 0.5)) return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) < 128 ? 'oscuro' : 'claro';
      }
      return 'claro';
    })(),
    paginaSeSaleALoAncho: document.documentElement.scrollWidth > W + 1,
    desbordes: [], textosCortados: [], filasDesiguales: [], burbujas: [], botonesChicos: [], huecos: [], iconosNoCuadrados: [], columnasVacias: []
  };

  for (const el of todos) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);

    // 1. Se sale de la pantalla a lo ancho (y no está dentro de algo que se desliza)
    if ((r.right > W + 1 || r.left < -1) && cs.position !== 'fixed' && !dentroDeScroll(el))
      informe.desbordes.push(`${nombre(el)} · de ${Math.round(r.left)} a ${Math.round(r.right)} px (pantalla ${W})`);

    // 2. Texto cortado sin «…» (se recorta en seco o se monta encima)
    const tieneTexto = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (tieneTexto && el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis' && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll')
      informe.textosCortados.push(`${nombre(el)} · necesita ${el.scrollWidth}px, tiene ${el.clientWidth}px`);

    // 3. Burbuja: pequeño, radio >= medio alto, con fondo o borde de color, con texto de más de 3 letras
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const txt = (el.innerText || '').trim();
    // Un botón suelto redondeado (p. ej. «Entrar con Google») NO es burbuja: lo es cuando va en
    // grupo (pestañas, filtros) o cuando es una etiqueta/estado que no se toca.
    const esPastilla = x => {
      const xr = x.getBoundingClientRect(), xs = getComputedStyle(x);
      const xrad = parseFloat(xs.borderTopLeftRadius) || 0;
      const xf = xs.backgroundColor !== 'rgba(0, 0, 0, 0)' && xs.backgroundColor !== 'transparent';
      const xb = parseFloat(xs.borderTopWidth) > 0 && xs.borderTopStyle !== 'none';
      return xr.height > 0 && xr.height < 48 && xr.width < 280 && xr.width > xr.height * 1.3 &&
        xrad >= xr.height / 2 - 1 && (xf || xb);
    };
    if (txt.length > 3 && !el.querySelector('img') && esPastilla(el)) {
      const enGrupo = [...(el.parentElement?.children || [])].some(h => h !== el && visible(h) && esPastilla(h));
      const esEtiqueta = !el.matches('button, a[href], [role=button], input, select') && r.height < 30;
      if (enGrupo || esEtiqueta)
        informe.burbujas.push(`${nombre(el)} · ${Math.round(r.width)}×${Math.round(r.height)} radio ${rad}px${enGrupo ? ' · en grupo' : ' · etiqueta'}`);
    }

    // 4. Botón o enlace chico para el dedo (solo en celular)
    if (W < 768 && (el.matches('button, [role=button], a[href], select, input:not([type=hidden])')) && r.height < 36)
      informe.botonesChicos.push(`${nombre(el)} · ${Math.round(r.height)}px de alto`);

    // 6. Hueco: dos bloques en la misma fila, a los extremos, uno mucho más bajo que el otro (queda flotando)
    if (cs.display.includes('flex') && cs.flexDirection.startsWith('row') && r.width > 600) {
      const hs = [...el.children].filter(visible).map(h => h.getBoundingClientRect());
      if (hs.length >= 2 && hs[0].top < hs[1].bottom && hs[1].top < hs[0].bottom && Math.max(...hs.map(h => h.height)) > 2.2 * Math.min(...hs.map(h => h.height)) && Math.max(...hs.map(h => h.height)) > 90) {
        const libre = r.width - hs.reduce((s, h) => s + h.width, 0);
        if (libre > r.width * 0.15) informe.huecos.push(`${nombre(el)} · altos ${hs.map(h => Math.round(h.height)).join(' / ')} px y ${Math.round(libre)} px vacíos`);
      }
    }
    // 7. Botón de solo ícono que no es cuadrado
    if (el.matches('button, [role=button]') && (el.innerText || '').trim().length <= 1 && Math.abs(r.width - r.height) > 4)
      informe.iconosNoCuadrados.push(`${nombre(el) || 'botón'} · ${Math.round(r.width)}×${Math.round(r.height)} px`);

    // 8. Rejilla con columnas vacías (auto-fill con pocas tarjetas deja un tercio en blanco: usar auto-fit)
    if (cs.display.includes('grid') && r.width > 500) {
      const cols = cs.gridTemplateColumns.split(' ').filter(x => parseFloat(x) > 0).length;
      const n = [...el.children].filter(visible).length;
      if (n >= 1 && cols > n) informe.columnasVacias.push(`${nombre(el)} · ${n} de ${cols} columnas ocupadas`);
    }

    // 5. Hermanos en la misma fila con distinto alto (tarjetas descuadradas)
    const d = cs.display;
    if ((d.includes('flex') || d.includes('grid')) && el.children.length >= 2) {
      const hijos = [...el.children].filter(visible).map(h => ({ h, r: h.getBoundingClientRect() }));
      const filas = {};
      for (const x of hijos) (filas[Math.round(x.r.top)] ||= []).push(x);
      for (const fila of Object.values(filas)) {
        if (fila.length < 2) continue;
        // Solo hermanos "del mismo tipo" (misma etiqueta y clase): tarjetas, botones de una barra…
        const firma = x => x.h.tagName + '.' + [...x.h.classList].sort().join('.');
        const grupos = {};
        for (const x of fila) (grupos[firma(x)] ||= []).push(x);
        for (const g of Object.values(grupos)) {
          if (g.length < 2) continue;
          const altos = g.map(x => Math.round(x.r.height));
          if (Math.max(...altos) - Math.min(...altos) > 2)
            informe.filasDesiguales.push(`${nombre(el)} · altos ${altos.join(' / ')} px`);
        }
      }
    }
  }
  for (const k of ['desbordes', 'textosCortados', 'filasDesiguales', 'burbujas', 'botonesChicos', 'huecos', 'iconosNoCuadrados', 'columnasVacias'])
    informe[k] = [...new Set(informe[k])].slice(0, 25);
  informe.resumen = informe.paginaSeSaleALoAncho || ['desbordes', 'textosCortados', 'filasDesiguales', 'burbujas', 'botonesChicos', 'huecos', 'iconosNoCuadrados', 'columnasVacias'].some(k => informe[k].length)
    ? '⚠️ Hay cosas por revisar' : '✅ Sin problemas en este ancho';
  return informe;
})()
