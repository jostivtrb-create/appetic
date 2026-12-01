// 🤝 SOCIOS, CIERRE SEMANAL Y PRÉSTAMOS (guía «Cafetería en Appetic» D2, D15, D16 · F7).
// Copia de las reglas de la cafetería en Infiniity (functions/lib/cierre/reparto.js y abonoDeuda.js),
// genérica para cualquier local. Sin React ni Firebase: la usan el servidor (api/tareas-diarias) y
// la pantalla («si se cerrara hoy»).
//
//   local.socios = {
//     activo, desde: 'AAAA-MM-DD', diaCierre: 'mie',
//     personas:  [{ id, nombre, email, pct }],          ← % de la ganancia de cada socio (lo demás queda en el negocio)
//     prestamos: [{ id, aQuien, nombre, monto }],        ← en ORDEN de pago; aQuien = id de persona o 'pr_<id>'
//     reserva: 500000, bloque: 100000,                   ← lo que siempre queda para surtir · tamaño de cada abono
//   }
//   locales/{id}/cierres/{hasta} = { desde, hasta, ventas, costos, saldoPrevio, reparto, abonos, ... } (solo el servidor)
//
// La plata no se mueve sola a las 3 a. m. (D16): lo que le toca a cada uno queda «por entregar» en el
// saldo `entregar_<id>` (negativo = se le debe). «Entregar» es un traslado de una caja a ese saldo.
import { tiene } from './plan.js'
import { sumarDias } from './jornada.js'
import { cuentasDe } from './cuentasDinero.js'
import { diaSemana } from './nominaAuto.js'

export const RESERVA = 500000
export const BLOQUE = 100000
export const usaSocios = local => local?.socios?.activo === true && tiene(local, 'cuentas')
export const cuentaEntregar = id => `entregar_${id}`
const fl = (v, p) => Math.floor(v * p)
const num = v => Number(v) || 0

// ── Reparto: 50 % negocio / 50 % socios (o lo que sumen los %) con modo recuperación ──
// Copia fiel de computeSplit. Invariante: socios + negocio === ganancia − costos.
export function computeSplit(shares, { ganancia = 0, insumos = 0, saldoNegocio = 0, recuperacionActiva = true, protegerCoordinadores = false, retenerSocios = false } = {}) {
  const NOMBRES = Object.keys(shares)
  const G = Math.abs(ganancia) || 0, I = Math.abs(insumos) || 0
  const base = {}
  let sG = 0, sI = 0
  for (const n of NOMBRES) { const g = fl(G, shares[n]), i = fl(I, shares[n]); sG += g; sI += i; base[n] = g - i }
  let negocio = (G - sG) - (I - sI)
  const deficit = Math.max(0, -saldoNegocio)
  const bolsa = NOMBRES.reduce((a, n) => a + base[n], 0)
  const faltaTrasCasa = Math.max(0, deficit - negocio)
  const recortes = Object.fromEntries(NOMBRES.map(n => [n, 0]))
  let desviado = 0
  const debeRecuperar = recuperacionActiva && deficit > 0 && bolsa > 0 && faltaTrasCasa > 0
  if (retenerSocios && bolsa > 0) {
    for (const n of NOMBRES) { const c = base[n] > 0 ? base[n] : 0; recortes[n] = c; desviado += c }
    negocio += desviado
  } else if (debeRecuperar) {
    const factor = Math.min(bolsa, faltaTrasCasa) / bolsa
    for (const n of NOMBRES) { const c = base[n] > 0 ? Math.floor(base[n] * factor) : 0; recortes[n] = c; desviado += c }
    negocio += desviado
  }
  const socios = Object.fromEntries(NOMBRES.map(n => [n, base[n] - recortes[n]]))
  let absorbido = 0
  if (protegerCoordinadores) for (const n of NOMBRES) if (socios[n] < 0) { absorbido += -socios[n]; socios[n] = 0 }
  negocio -= absorbido
  return { socios, base, recortes, negocio, deficit, desviado, absorbido, modoRecuperacion: desviado > 0, retenidoPorDeuda: retenerSocios && desviado > 0 }
}

// ── Préstamos: lo que pase de la reserva se abona en bloques, al primero de la lista primero ──
export function abonadoPorPrestamo(cierres) {
  const a = {}
  for (const c of cierres || []) for (const x of c.abonos || []) a[x.prestamoId] = (a[x.prestamoId] || 0) + num(x.abona)
  return a
}
export function deudaPrestamos(prestamos, abonado) {
  return (prestamos || []).map(p => ({ ...p, debe: Math.max(0, num(p.monto) - num(abonado[p.id])) }))
}
export function calcularAbonos({ saldoNegocio = 0, pendientes = [], reserva = RESERVA, bloque = BLOQUE }) {
  const deuda = pendientes.reduce((a, p) => a + p.debe, 0)
  const disponible = Math.floor(Math.max(0, saldoNegocio - reserva) / bloque) * bloque
  let resto = Math.min(disponible, deuda)
  const abonos = []
  for (const p of pendientes) {
    if (resto <= 0 || p.debe <= 0) continue
    const abona = Math.min(resto, p.debe)
    resto -= abona
    abonos.push({ prestamoId: p.id, aQuien: p.aQuien, nombre: p.nombre, abona, queda: p.debe - abona })
  }
  return { disponible, total: abonos.reduce((a, x) => a + x.abona, 0), deuda, abonos }
}

// ── La semana ──
// Ventas y costos (gastos + nómina) de los resúmenes diarios d_ y dp_ entre dos fechas.
export function totalesSemana(resumenes, desde, hasta) {
  let ventas = 0, costos = 0
  for (let d = desde; d <= hasta; d = sumarDias(d, 1)) {
    for (const r of [resumenes[`d_${d}`], resumenes[`dp_${d}`]]) {
      if (!r) continue
      ventas += num(r.ventas)
      costos += num(r.gastos) + num(r.nomina)
    }
  }
  return { ventas, costos }
}
// El SALDO DEL NEGOCIO (como «Saldo del negocio» de Infiniity) = lo que hay en las cajas
// + lo que le deben (fiados, préstamos del local, deudas anotadas) − lo que se le debe a socios
// y a la nómina. Los préstamos que el local recibió NO se restan (igual que en Infiniity).
export function desgloseNegocio(local, saldos) {
  const cajas = cuentasDe(local).reduce((a, c) => a + num(saldos?.[c.id]), 0)
  const leDeben = num(saldos?.fiado)
  const nomina = num(saldos?.nominaPorPagar)
  const socios = Object.entries(saldos || {}).filter(([k]) => k.startsWith('entregar_')).reduce((a, [, v]) => a + num(v), 0)
  return { cajas, leDeben, nomina, socios, total: cajas + leDeben + nomina + socios }
}
export const saldoNegocioDe = (local, saldos) => desgloseNegocio(local, saldos).total

// La fecha que cierra la semana más reciente: el día anterior al último `diaCierre` (hasta hoy).
export function hastaDelUltimoCierre(diaCierre, hoy) {
  let d = hoy
  for (let i = 0; i < 7 && diaSemana(d) !== diaCierre; i++) d = sumarDias(d, -1)
  return sumarDias(d, -1)
}

// Arma el cierre (o el «si se cerrara hoy»). `resumenes` trae los d_/dp_ del período; `saldos` los de ahora.
export function armarCierre({ local, desde, hasta, resumenes, saldos, cierresPrevios = [] }) {
  const cfg = local.socios || {}
  const personas = (cfg.personas || []).filter(p => p.id && num(p.pct) > 0)
  const shares = Object.fromEntries(personas.map(p => [p.id, num(p.pct) / 100]))
  const { ventas, costos } = totalesSemana(resumenes, desde, hasta)
  const resultado = ventas - costos
  // Saldo ANTES del resultado de la semana (como Infiniity: la cuenta del negocio sin la semana).
  const saldoPrevio = saldoNegocioDe(local, saldos) - resultado
  const pendientes = deudaPrestamos(cfg.prestamos, abonadoPorPrestamo(cierresPrevios)).filter(p => p.debe > 0)
  const split = computeSplit(shares, {
    ganancia: ventas, insumos: costos, saldoNegocio: saldoPrevio,
    recuperacionActiva: true, protegerCoordinadores: true, retenerSocios: pendientes.length > 0,
  })
  const saldoAlCierre = saldoPrevio + split.negocio
  const plan = calcularAbonos({ saldoNegocio: saldoAlCierre, pendientes, reserva: num(cfg.reserva ?? RESERVA), bloque: num(cfg.bloque ?? BLOQUE) || BLOQUE })
  const reparto = personas.map(p => ({ id: p.id, nombre: p.nombre, pct: num(p.pct), parte: split.socios[p.id] || 0, recorte: split.recortes[p.id] || 0 }))
  // Lo que el cierre le suma a cada «por entregar» (negativo = se le debe más).
  const saldosDelta = {}
  for (const r of reparto) if (r.parte) saldosDelta[cuentaEntregar(r.id)] = (saldosDelta[cuentaEntregar(r.id)] || 0) - r.parte
  for (const a of plan.abonos) saldosDelta[cuentaEntregar(a.aQuien)] = (saldosDelta[cuentaEntregar(a.aQuien)] || 0) - a.abona
  return {
    desde, hasta, ventas, costos, resultado, saldoPrevio, saldoAlCierre,
    negocio: split.negocio, modoRecuperacion: split.modoRecuperacion, retenidoPorDeuda: split.retenidoPorDeuda,
    desviado: split.desviado, absorbido: split.absorbido, reparto,
    abonos: plan.abonos, deudaAntes: plan.deuda, saldosDelta,
  }
}

// Desde cuándo va la semana abierta.
export function desdeSemana(local, cierres) {
  const ult = [...(cierres || [])].sort((a, b) => (a.hasta < b.hasta ? 1 : -1))[0]
  return ult ? sumarDias(ult.hasta, 1) : (local.socios?.desde || sumarDias(new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10), -6))
}

// Quién es quién en los «por entregar»: socios y prestamistas.
export function nombresEntregar(local) {
  const m = {}
  for (const p of local.socios?.personas || []) m[p.id] = p.nombre
  for (const p of local.socios?.prestamos || []) if (!m[p.aQuien]) m[p.aQuien] = p.nombre
  return m
}
