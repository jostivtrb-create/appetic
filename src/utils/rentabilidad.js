// 💹 RENTABILIDAD POR PRODUCTO (guía «Cafetería en Appetic» D19 · F5), como la de la cafetería en
// Infiniity: ganancia = lo vendido de cada producto − las compras ASIGNADAS a ese producto.
// Las recetas siguen solo para descontar inventario; aquí manda lo que de verdad se compró.
//
//   • Al anotar un gasto se dice para qué es: un producto, «Varios» (gas, hielo, aseo…) o
//     repartido entre varios productos (partes iguales; el redondeo va al primero).
//   • «Varios» se muestra aparte y NO se reparte. Los gastos sin asignar no entran.
//   • Las ventas y gastos eliminados no cuentan. Los descuentos no se reparten (igual que antes).
import { tiene } from './plan.js'

export const usaRentabilidad = local => local?.rentabilidad === true && tiene(local, 'cuentas')

// Cuánto de un insumo gastó cada producto en las ventas del período (unidades vendidas × receta).
export function consumoPorProducto(ventas = [], recetas = {}, insumoId) {
  const c = {}
  for (const v of ventas) {
    if (v.estado && v.estado !== 'ok') continue
    for (const it of v.items || []) {
      const r = (recetas[it.productoId]?.items || []).find(x => x.insumoId === insumoId)
      if (r) c[it.productoId] = (c[it.productoId] || 0) + (Number(it.cantidad) || 1) * (Number(r.cantidad) || 0)
    }
  }
  return c
}
// Reparte `monto` entre `destinos` según `pesos` (o en partes iguales si nadie tiene peso). Cuadra exacto.
export function repartirPor(monto, destinos, pesos = {}) {
  const total = destinos.reduce((a, d) => a + (pesos[d.id] || 0), 0)
  const partes = destinos.map(d => ({ d, v: total > 0 ? Math.floor(monto * (pesos[d.id] || 0) / total) : Math.floor(monto / destinos.length) }))
  const resto = monto - partes.reduce((a, x) => a + x.v, 0)
  if (partes.length) { const k = partes.reduce((m, x, i) => (x.v > partes[m].v ? i : m), 0); partes[k].v += resto }
  return partes
}

export function rentabilidadPorProducto(ventas = [], movimientos = [], recetas = {}) {
  const prod = {}
  const asegura = (id, nombre) => (prod[id] = prod[id] || { id, nombre: nombre || id, vendido: 0, n: 0, costo: 0 })
  for (const v of ventas) {
    if (v.estado && v.estado !== 'ok') continue
    for (const it of v.items || []) {
      if (it.productoId === '_envio') continue
      const p = asegura(it.productoId || it.nombre, it.nombre)
      p.vendido += Number(it.precio) || 0   // en la venta, `precio` es el total de la línea
      p.n += Number(it.cantidad) || 1
    }
  }
  let varios = 0
  for (const m of movimientos) {
    if (m.tipo !== 'gasto' || (m.estado && m.estado !== 'ok')) continue
    const monto = Number(m.monto) || 0
    // Compra con líneas (guía «Registrar gasto» S6): cada línea dice su producto.
    if (Array.isArray(m.lineas) && m.lineas.length) {
      for (const l of m.lineas) {
        const valor = Number(l.valor) || 0
        if (Array.isArray(l.destinos) && l.destinos.length) {
          // Para varios productos: según lo que cada uno gastó de ese insumo en el período (D5).
          const pesos = l.reparto === 'consumo' && l.insumoId ? consumoPorProducto(ventas, recetas, l.insumoId) : {}
          for (const { d, v } of repartirPor(valor, l.destinos, pesos)) asegura(d.id, d.nombre).costo += v
        } else if (l.destino === 'varios') varios += valor
        else if (l.destino) asegura(l.destino, l.destinoNombre).costo += valor
      }
      continue
    }
    if (Array.isArray(m.destinos) && m.destinos.length) {
      const n = m.destinos.length, base = Math.floor(monto / n)
      m.destinos.forEach((d, i) => { asegura(d.id, d.nombre).costo += base + (i === 0 ? monto - base * n : 0) })
    } else if (m.destino === 'varios') varios += monto
    else if (m.destino) asegura(m.destino, m.destinoNombre).costo += monto
  }
  const productos = Object.values(prod)
    .map(p => ({ ...p, vendido: Math.round(p.vendido), costo: Math.round(p.costo), ganancia: Math.round(p.vendido - p.costo) }))
    .filter(p => p.vendido || p.costo)
    .sort((a, b) => b.ganancia - a.ganancia)
  const vendido = productos.reduce((s, p) => s + p.vendido, 0)
  const costo = productos.reduce((s, p) => s + p.costo, 0)
  return { productos, varios: Math.round(varios), vendido, costo, ganancia: vendido - costo - Math.round(varios) }
}

// Lo que se guarda en el gasto según lo elegido en la pantalla.
export function destinoGasto(eleccion, repartir, productos) {
  const nombre = id => productos.find(p => p.id === id)?.nombre || ''
  if (!eleccion) return {}
  if (eleccion === 'varios') return { destino: 'varios' }
  if (eleccion === '__repartir') {
    const ds = (repartir || []).filter(id => nombre(id)).map(id => ({ id, nombre: nombre(id) }))
    return ds.length ? { destinos: ds } : {}
  }
  return nombre(eleccion) ? { destino: eleccion, destinoNombre: nombre(eleccion) } : {}
}
