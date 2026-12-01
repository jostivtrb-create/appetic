// 🤝 FIADO (guía «Cafetería en Appetic» D2 · F4): vender a crédito a un cliente y que abone después.
// Genérico y apagado por defecto: el dueño lo prende en Cuentas y pagos (local.fiado), y solo con el
// Paquete Contabilidad.
//
// Cómo cuadra, sin cuentas nuevas en la lógica:
//   • «Fiado» es una cuenta más del cobro (id 'fiado'): la venta cuenta como venta y su parte fiada
//     suma al saldo 'fiado' (= lo que le deben al local en total). Cada pago fiado lleva su cliente.
//   • Un ABONO es un traslado de 'fiado' a Efectivo o Nequi: baja lo que deben y sube la caja. No es venta.
//   • Lo que debe cada persona vive en locales/{id}/fiados/{clienteId} = { nombre, debe }.
import { tiene } from './plan.js'

export const CUENTA_FIADO = { id: 'fiado', nombre: 'Fiado', tipo: 'fiado', alCliente: false }
export const esFiado = id => id === 'fiado'
export const usaFiado = local => local?.fiado === true && tiene(local, 'cuentas')

// El mismo nombre (sin importar tildes, mayúsculas ni espacios) es la misma persona.
export function idCliente(nombre) {
  const base = String(nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
  return base ? `c_${base}` : ''
}
export const clienteDe = nombre => {
  const n = String(nombre || '').trim().replace(/\s+/g, ' ').slice(0, 60)
  const id = idCliente(n)
  return id ? { id, nombre: n } : null
}

// Lo que una venta le suma (s = 1) o le resta (s = -1) a lo que debe cada cliente.
export function fiadosVenta(v, s) {
  const d = {}
  for (const p of v?.pagos || []) {
    if (!esFiado(p.cuenta) || !p.cliente?.id) continue
    const prev = d[p.cliente.id] || { nombre: p.cliente.nombre, debe: 0 }
    d[p.cliente.id] = { nombre: p.cliente.nombre, debe: prev.debe + s * (Number(p.monto) || 0) }
  }
  return d
}
// Cómo mueve un movimiento lo que debe su cliente (si se elimina, vuelve):
//   • ABONO    = traslado DESDE 'fiado' a una caja → baja la deuda y sube la caja.
//   • PRÉSTAMO = traslado de una caja HACIA 'fiado' → sale plata de la caja y sube la deuda.
//   • DEUDA ANOTADA = ingreso a 'fiado' (no sale plata: alguien ya debía, p. ej. lo que quedó en
//     Infiniity al mudarse) → sube la deuda. No es venta: no toca lo vendido del día.
export function fiadosMovimiento(m, s) {
  if (!m?.cliente?.id) return {}
  const monto = Number(m.monto) || 0
  let signo = 0
  if (m.tipo === 'traslado' && esFiado(m.cuenta)) signo = -1
  else if (m.tipo === 'traslado' && esFiado(m.cuentaDestino)) signo = 1
  else if (m.tipo === 'ingreso' && esFiado(m.cuenta)) signo = 1
  return signo ? { [m.cliente.id]: { nombre: m.cliente.nombre, debe: signo * s * monto } } : {}
}
// Qué clase de movimiento de fiado es (para la lista de movimientos).
export function claseFiado(m) {
  if (m?.tipo === 'traslado' && esFiado(m.cuenta)) return 'abono'
  if (m?.tipo === 'traslado' && esFiado(m.cuentaDestino)) return 'prestamo'
  if (m?.tipo === 'ingreso' && esFiado(m.cuenta)) return 'deuda'
  return ''
}
export function sumarFiados(a, b) {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = { nombre: v.nombre, debe: (out[k]?.debe || 0) + v.debe }
  return out
}
