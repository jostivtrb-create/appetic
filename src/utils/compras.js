// 🧾 REGISTRAR UNA COMPRA (guía «Registrar gasto»), sin React ni Firebase (se prueba en node).
//
//   Insumos → con factura: la foto va a Gemini con `promptFactura` y lo que responde se pega en
//             Appetic (`leerRespuestaGemini`) · sin factura: líneas a mano. Las dos terminan en la
//             misma REVISIÓN (D10) y se guardan como UN gasto con `lineas[]` (S8).
//   Material → concepto y valor (un gasto normal).
//
// Cada insumo tiene su unidad base (g, ml o unidad) y sus PRESENTACIONES (S7):
//   insumo.presentaciones = [{ id, nombre: 'Caja', cantidad: 24 }]   ← cantidad en la unidad base
import { UNIDADES } from './inventario.js'

const num = n => Number(String(n ?? '').replace(',', '.')) || 0
export const normal = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

// Las formas de contar un insumo al comprarlo: la base (g/ml/und), la grande (kg/L) y las suyas.
export function presentacionesDe(insumo) {
  const u = UNIDADES[insumo?.unidad] || UNIDADES.unidad
  const l = [{ id: 'base', nombre: u.corta, cantidad: 1 }]
  if (u.grande) l.push({ id: 'grande', nombre: u.grande, cantidad: u.factor })
  for (const p of insumo?.presentaciones || []) if (p?.nombre && num(p.cantidad) > 0) l.push({ id: p.id, nombre: p.nombre, cantidad: num(p.cantidad) })
  return l
}
export const textoPresentacion = (p, unidad) => {
  const u = UNIDADES[unidad] || UNIDADES.unidad
  return p.id === 'base' || p.id === 'grande' ? p.nombre : `${p.nombre} de ${p.cantidad.toLocaleString('es-CO')} ${u.corta}`
}
// Cantidad en la unidad base: cuántas × lo que trae cada presentación.
export const cantidadBase = (cuantas, presentacion) => Math.round(num(cuantas) * (num(presentacion?.cantidad) || 1) * 1000) / 1000

// Lo que se guarda como presentación nueva al crear/actualizar un insumo desde una compra.
export function presentacionNueva(insumo, nombre, cantidad) {
  const n = String(nombre || '').trim()
  if (!n || !(num(cantidad) > 1)) return null
  const ya = (insumo?.presentaciones || []).find(p => normal(p.nombre) === normal(n) && num(p.cantidad) === num(cantidad))
  if (ya) return null
  return { id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, nombre: n.slice(0, 30), cantidad: num(cantidad) }
}

// ─────────────── El prompt para Gemini ───────────────
export const MARCA = 'APPETIC-FACTURA'
export function promptFactura({ local, insumos = [], proveedores = [] }) {
  const lista = insumos.filter(i => i.activo !== false).map(i => {
    const pres = (i.presentaciones || []).map(p => `${p.nombre}=${p.cantidad}`).join(', ')
    return `- ${i.nombre} | unidad: ${i.unidad}${pres ? ` | presentaciones: ${pres}` : ''}`
  }).join('\n') || '(todavía no hay insumos)'
  const provs = proveedores.map(p => `- ${p.nombre}${p.nit ? ` (NIT ${p.nit})` : ''}`).join('\n') || '(todavía no hay proveedores)'
  return `Eres el asistente de compras de «${local?.nombre || 'mi negocio'}». Te adjunto la FOTO DE UNA FACTURA de compra.
Léela completa y sácame TODO para registrarla en mi app de inventario.

MIS INSUMOS (usa EXACTAMENTE estos nombres cuando el producto de la factura sea uno de ellos):
${lista}

MIS PROVEEDORES:
${provs}

Reglas:
1. Una línea por cada producto de la factura.
2. "insumo": el nombre de MI lista que corresponde. Si no está en mi lista, ponle un nombre corto y claro (sin marcas ni tamaños) y "nuevo": true.
3. "unidad": la unidad del insumo: "g" (se pesa), "ml" (líquido medido) o "unidad" (se cuenta). Si ya está en mi lista, usa la de la lista.
4. "presentacion": cómo viene comprado: { "nombre": "Caja", "cantidad": 24 } significa una caja que trae 24 de la unidad. Para peso o volumen la cantidad va en g o ml (una bolsa de 500 g → { "nombre": "Bolsa", "cantidad": 500 }; 1 kg → { "nombre": "kg", "cantidad": 1000 }). Si se compró suelto por unidad: { "nombre": "und", "cantidad": 1 }.
5. "cuantas": cuántas de esa presentación se compraron.
6. "valor": lo que se pagó por toda esa línea, en pesos, sin puntos ni signos.
7. "total": el total que se pagó según la factura. "proveedor": quien vende, con su NIT y teléfono si aparecen (si no aparecen, déjalos en "").
8. Si algo no se lee bien, haz tu mejor estimación y explícalo en "notas".

RESPONDE SOLO con este bloque, sin nada antes ni después, para que yo lo copie y lo pegue en mi app:

${MARCA}
{
  "proveedor": { "nombre": "", "nit": "", "telefono": "" },
  "fecha": "AAAA-MM-DD",
  "total": 0,
  "lineas": [
    { "insumo": "", "nuevo": false, "unidad": "unidad", "presentacion": { "nombre": "und", "cantidad": 1 }, "cuantas": 1, "valor": 0 }
  ],
  "notas": ""
}`
}

// ─────────────── Leer lo que respondió Gemini ───────────────
// Acepta el bloque con o sin la marca, con ```json``` alrededor, comas de más o comillas curvas.
export function leerRespuestaGemini(texto) {
  let t = String(texto || '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  const i = t.indexOf('{'), j = t.lastIndexOf('}')
  if (i < 0 || j <= i) throw new Error('No encontré el bloque de la factura. Copia TODO lo que respondió Gemini y pégalo aquí.')
  t = t.slice(i, j + 1).replace(/,\s*([}\]])/g, '$1')
  let d
  try { d = JSON.parse(t) } catch { throw new Error('Lo que pegaste está incompleto o dañado. Vuelve a copiar la respuesta de Gemini completa.') }
  const lineas = (Array.isArray(d.lineas) ? d.lineas : []).map(l => ({
    nombre: String(l.insumo || l.nombre || '').trim().slice(0, 60),
    nuevo: l.nuevo === true,
    unidad: UNIDADES[l.unidad] ? l.unidad : (/^(kg|kilo|gr|gramo)/i.test(String(l.unidad)) ? 'g' : /^(l|lt|litro|ml)/i.test(String(l.unidad)) ? 'ml' : 'unidad'),
    presentacion: { nombre: String(l.presentacion?.nombre || 'und').trim().slice(0, 30), cantidad: num(l.presentacion?.cantidad) || 1 },
    cuantas: num(l.cuantas) || 1,
    valor: Math.round(num(String(l.valor).replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.'))),
  })).filter(l => l.nombre && l.valor >= 0)
  if (!lineas.length) throw new Error('La respuesta no trae productos. Revisa que la foto se vea completa y vuelve a preguntarle a Gemini.')
  return {
    proveedor: { nombre: String(d.proveedor?.nombre || '').trim().slice(0, 60), nit: String(d.proveedor?.nit || '').replace(/[^\d-]/g, '').slice(0, 20), telefono: String(d.proveedor?.telefono || '').replace(/[^\d+]/g, '').slice(0, 15) },
    fecha: /^\d{4}-\d{2}-\d{2}$/.test(d.fecha) ? d.fecha : '',
    total: Math.round(num(String(d.total).replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.'))),
    notas: String(d.notas || '').slice(0, 300),
    lineas,
  }
}

// Empareja las líneas leídas con los insumos del local (mismo nombre sin tildes, o que uno contenga al otro).
export function emparejar(lineas, insumos) {
  const activos = (insumos || []).filter(i => i.activo !== false)
  return lineas.map(l => {
    const n = normal(l.nombre)
    const exacto = activos.find(i => normal(i.nombre) === n)
    const parecido = exacto || (n.length >= 4 ? activos.find(i => { const m = normal(i.nombre); return m.length >= 4 && (m.includes(n) || n.includes(m)) }) : null)
    const ins = parecido
    if (!ins) return { ...l, insumoId: '', nuevo: true }
    // La presentación: una de las suyas si coincide la cantidad; si no, queda como nueva para guardarla.
    const pres = presentacionesDe(ins).find(p => num(p.cantidad) === num(l.presentacion.cantidad))
    return { ...l, insumoId: ins.id, nombre: ins.nombre, unidad: ins.unidad, nuevo: false, presentacionId: pres?.id || '' }
  })
}

// Los proveedores: por NIT o por nombre.
export function proveedorDe(prov, proveedores) {
  if (!prov?.nombre) return null
  const nit = String(prov.nit || '').replace(/\D/g, '')
  return (proveedores || []).find(p => (nit && String(p.nit || '').replace(/\D/g, '') === nit) || normal(p.nombre) === normal(prov.nombre)) || null
}

// ¿Cuadra? suma de las líneas contra el total de la factura (D12: se avisa y la persona decide).
export function cuadre(lineas, total) {
  const suma = lineas.reduce((a, l) => a + (Math.round(num(l.valor)) || 0), 0)
  return { suma, total: Math.round(num(total)) || suma, diferencia: (Math.round(num(total)) || suma) - suma }
}
// Si la persona elige repartir la diferencia: proporcional al valor de cada línea (el redondeo, a la mayor).
export function repartirDiferencia(lineas, diferencia) {
  const suma = lineas.reduce((a, l) => a + num(l.valor), 0)
  if (!diferencia || !suma) return lineas
  let resto = diferencia
  const out = lineas.map(l => { const d = Math.round(diferencia * num(l.valor) / suma); resto -= d; return { ...l, valor: num(l.valor) + d } })
  const mayor = out.reduce((m, l, k) => (num(l.valor) > num(out[m].valor) ? k : m), 0)
  out[mayor] = { ...out[mayor], valor: out[mayor].valor + resto }
  return out
}

// Lo que se guarda en el gasto (S8): limpio y con la cantidad base de cada línea.
export function lineasParaGuardar(lineas) {
  return lineas.map(l => ({
    insumoId: l.insumoId, nombre: l.nombre, unidad: l.unidad,
    presentacion: { nombre: l.presentacion.nombre, cantidad: num(l.presentacion.cantidad) || 1 },
    cuantas: num(l.cuantas), cantidad: cantidadBase(l.cuantas, l.presentacion), valor: Math.round(num(l.valor)),
    ...(l.destino ? { destino: l.destino, ...(l.destinoNombre ? { destinoNombre: l.destinoNombre } : {}) } : {}),
    // Para varios productos (guía «Abrir y cerrar caja» D5): se reparte según lo que gasta cada uno.
    ...(Array.isArray(l.destinos) && l.destinos.length ? { destinos: l.destinos.map(d => ({ id: d.id, nombre: d.nombre })), reparto: 'consumo' } : {}),
  }))
}
