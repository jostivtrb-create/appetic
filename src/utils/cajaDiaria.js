// 🔐 ABRIR Y CERRAR CAJA (guía «Abrir y cerrar caja»), sin React ni Firebase: lo usan la pantalla,
// el servidor (/api/arqueo, accion abrir/cerrar) y las pruebas. Opción por local, apagada por defecto (D1).
//
//   local.cajaDiaria = { activa, base }
//   locales/{id}/caja/estado = { abierta, turnoId, desde, por }                       (solo el servidor)
//   locales/{id}/turnos/{id} = { jornada, abierta {en, por, contado, esperado, diferencia},
//                                cerrada {en, por, cuentas [{id, nombre, esperado, contado, diferencia}],
//                                         entregado, entregadoA, quedaEnCaja, descuadre} }
//
// Los saldos de Appetic son continuos: lo que «debería haber» en cada cuenta es su saldo en ese
// instante (ya trae la base, las ventas, los gastos, los abonos y lo movido). El cierre compara,
// ajusta la caja a lo contado (D4), deja la base para mañana y anota la entrega del resto (D2).
import { tiene } from './plan.js'
import { cuentasDe } from './cuentasDinero.js'

export const BASE_POR_DEFECTO = 100000
export const usaCajaDiaria = local => local?.cajaDiaria?.activa === true && tiene(local, 'cuentas')
export const baseDe = local => Math.max(0, Math.round(Number(local?.cajaDiaria?.base ?? BASE_POR_DEFECTO) || 0))
const num = v => Math.round(Number(v) || 0)

// La cuenta de efectivo del local (la primera de tipo efectivo).
export const efectivoDe = local => cuentasDe(local).find(c => c.tipo === 'efectivo') || cuentasDe(local)[0]

// El movimiento que deja un saldo igual a lo contado: sobra → «Meter», falta → «Sacar».
export function ajusteDe(cuenta, diferencia, concepto) {
  const d = num(diferencia)
  if (!d) return null
  return { tipo: d > 0 ? 'ingreso' : 'retiro', cuenta, monto: Math.abs(d), concepto }
}

// Abrir: se cuenta el efectivo con que arranca el día.
export function armarApertura({ local, saldos, contado }) {
  const ef = efectivoDe(local)
  const esperado = num(saldos?.[ef.id])
  const c = num(contado)
  const diferencia = c - esperado
  return {
    cuenta: ef.id, esperado, contado: c, diferencia,
    movimientos: [ajusteDe(ef.id, diferencia, 'Diferencia al abrir la caja')].filter(Boolean),
  }
}

// Cerrar: `contados` = { [cuentaId]: lo que hay (efectivo contado, o lo que dice la app de Nequi…) }.
export function armarCierre({ local, saldos, contados, entregadoA = '' }) {
  const ef = efectivoDe(local)
  const base = baseDe(local)
  const cuentas = cuentasDe(local).filter(c => contados?.[c.id] != null && contados[c.id] !== '').map(c => {
    const esperado = num(saldos?.[c.id]), contado = num(contados[c.id])
    return { id: c.id, nombre: c.nombre, tipo: c.tipo, esperado, contado, diferencia: contado - esperado }
  })
  const movimientos = cuentas.map(c => ajusteDe(c.id, c.diferencia, 'Diferencia al cerrar la caja')).filter(Boolean)
  const efectivo = cuentas.find(c => c.id === ef.id)
  const entregado = efectivo ? Math.max(0, efectivo.contado - base) : 0
  const quien = String(entregadoA || '').trim()
  if (entregado > 0) movimientos.push({ tipo: 'retiro', cuenta: ef.id, monto: entregado, concepto: `Entrega del cierre${quien ? ` · a ${quien}` : ''}`.slice(0, 60) })
  const descuadre = cuentas.reduce((a, c) => a + c.diferencia, 0)
  return { base, cuentas, movimientos, entregado, entregadoA: quien, descuadre, quedaEnCaja: efectivo ? Math.min(base, efectivo.contado) : 0 }
}

const cop = n => `${n < 0 ? '-' : ''}$${Math.abs(num(n)).toLocaleString('es-CO')}`
const dif = d => (!d ? 'cuadra ✅' : d > 0 ? `sobran ${cop(d)}` : `faltan ${cop(-d)}`)

// El reporte del cierre para mandarlo por WhatsApp (D8).
export function reporteCierre({ local, turno, dia }) {
  const c = turno?.cerrada || {}
  const porCuenta = dia?.porCuenta || {}
  const lineas = [
    `🔐 *Cierre de caja · ${local?.nombre || ''}*`,
    `📅 ${turno?.jornada || ''} · cerró ${c.por?.nombre || c.por?.email || ''}`,
    '',
    `🧾 Vendido hoy: *${cop(dia?.ventas || 0)}* (${dia?.nVentas || 0} ventas)`,
    ...cuentasDe(local).filter(x => porCuenta[x.id]).map(x => `   • ${x.nombre}: ${cop(porCuenta[x.id])}`),
    ...(porCuenta.fiado ? [`   • 🤝 Fiado: ${cop(porCuenta.fiado)}`] : []),
    ...(dia?.gastos ? [`💸 Gastos: ${cop(dia.gastos)}`] : []),
    '',
    ...(c.cuentas || []).map(x => `${x.tipo === 'efectivo' ? '💵' : '📱'} ${x.nombre}: contado ${cop(x.contado)} · ${dif(x.diferencia)}`),
    ...(c.entregado ? [`📤 Entregado${c.entregadoA ? ` a ${c.entregadoA}` : ''}: *${cop(c.entregado)}*`] : []),
    `💰 Queda de base para mañana: ${cop(c.quedaEnCaja ?? 0)}`,
  ]
  return lineas.join('\n')
}
