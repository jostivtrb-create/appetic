// 🎨 Colores del local a partir de UNO (guía «Combos, orden y apariencia» D7-D8): el dueño elige su
// color principal (o se saca de su logo) y aquí se arman los demás tonos del `tema`, con la letra
// de los botones en blanco o en oscuro según lo que se lea mejor.

const hexA = h => { const m = String(h || '').replace('#', ''); const n = m.length === 3 ? m.split('').map(c => c + c).join('') : m; return [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16)) }
const aHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()
const mezcla = (a, b, t) => aHex(hexA(a).map((v, i) => v + (hexA(b)[i] - v) * t))
export const esHex = h => /^#?[0-9a-f]{6}$/i.test(String(h || '').trim())

// Luminancia relativa y contraste (WCAG).
const lum = h => { const [r, g, b] = hexA(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
// La letra que mejor se lee encima del color (S2).
export const letraSobre = h => (contraste(h, '#FFFFFF') >= contraste(h, '#2A211C') ? '#FFFFFF' : '#2A211C')

// El tema completo desde un color. Respeta lo que no es color (p. ej. `hero`) y si el mundo del local
// es oscuro, lo deja oscuro (solo teñido con el color nuevo).
export function temaDesdeColor(hex, temaActual = {}) {
  const p = '#' + String(hex).replace('#', '').toUpperCase()
  const oscuro = (() => { const bg = temaActual.bg; return bg && esHex(bg) && lum(bg) < 0.18 })()
  return {
    ...temaActual,
    primary: p,
    primaryStrong: mezcla(p, '#000000', 0.22),
    primarySoft: mezcla(p, '#FFFFFF', 0.35),
    onPrimary: letraSobre(p),
    accent: mezcla(p, '#000000', 0.38),
    bg: oscuro ? mezcla('#14100D', p, 0.08) : mezcla('#FFFBF5', p, 0.07),
  }
}

// Sugerencias de un toque.
export const COLORES_SUGERIDOS = ['#C6472B', '#E0662B', '#E8A21C', '#2F8F4E', '#1F7A8C', '#2C5DA9', '#7A3FA0', '#B0305A', '#5B3A29', '#222222']

// 🖼️ El color más vivo y frecuente de una imagen (el logo). Ignora transparente, blanco, negro y grises.
// Con un archivo recién elegido siempre funciona; con una URL de otro dominio puede fallar (CORS) → null.
export async function colorDeImagen(src) {
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src })
    const c = document.createElement('canvas'), n = 64
    c.width = n; c.height = n
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, n, n)
    const d = ctx.getImageData(0, 0, n, n).data
    const cubos = new Map()
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]]
      if (a < 200) continue
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      if (max < 40 || min > 225 || max - min < 40) continue // negro, blanco o gris
      const k = `${r >> 5},${g >> 5},${b >> 5}`
      const x = cubos.get(k) || { n: 0, r: 0, g: 0, b: 0, sat: 0 }
      x.n++; x.r += r; x.g += g; x.b += b; x.sat += max - min
      cubos.set(k, x)
    }
    let mejor = null
    for (const x of cubos.values()) { const puntos = x.n * (x.sat / x.n); if (!mejor || puntos > mejor.p) mejor = { p: puntos, x } }
    return mejor ? aHex([mejor.x.r / mejor.x.n, mejor.x.g / mejor.x.n, mejor.x.b / mejor.x.n]) : null
  } catch { return null }
}
