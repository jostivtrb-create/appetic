// 👥 NÓMINA AUTOMÁTICA (guía «Cafetería en Appetic» D18 · F6): cada trabajador tiene su pago por día
// y, si el horario de la semana dice que ese día trabajó, el sistema lo anota solo (cada madrugada,
// /api/tareas-diarias). Genérico, apagado por defecto, con el Paquete Contabilidad.
//
// Cómo cuadra (igual que «Nómina All In» en Infiniity):
//   • Causar = un movimiento `nomina` desde la cuenta 'nominaPorPagar': es COSTO del día trabajado
//     (resta de la ganancia ese día) y deja el saldo 'nominaPorPagar' en negativo = lo que se le debe
//     a la gente. No saca plata de ninguna caja.
//   • Pagarle a alguien = TRASLADO de Efectivo/Nequi a 'nominaPorPagar': sale la plata y baja la deuda,
//   sin volver a contar como costo.
import { tiene } from './plan.js'
import { sumarDias } from './jornada.js'
import { turnoValido } from './horarioSemana.js'

export const CUENTA_NOMINA = 'nominaPorPagar'
export const usaNominaAuto = local => local?.nominaAuto === true && tiene(local, 'cuentas')

const DOW = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab']
export const diaSemana = fecha => DOW[new Date(`${fecha}T12:00:00Z`).getUTCDay()]
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

// La fila del horario de este trabajador: la que eligió el dueño o, si no, la del mismo nombre.
export function personaDe(t, semana) {
  const ps = semana?.personas || []
  return ps.find(p => p.id === t.horarioId) || ps.find(p => norm(p.nombre) === norm(t.nombre)) || null
}

// Lo que se causa un día: un movimiento por trabajador activo, con pago por día, que trabajó ese día.
export function causacionesDe(fecha, trabajadores, semana) {
  const dia = diaSemana(fecha)
  const out = []
  for (const t of trabajadores || []) {
    const pago = Math.round(Number(t.pagoDia) || 0)
    if (t.activo === false || !(pago > 0)) continue
    const p = personaDe(t, semana)
    if (!p || !turnoValido(p.dias?.[dia])) continue
    out.push({ id: `nom-${t.id}-${fecha}`, trabajadorId: t.id, trabajador: t.nombre, monto: pago, dias: [fecha] })
  }
  return out
}

// Los días por causar: desde que se prendió (o 7 días atrás, lo que sea más reciente) hasta ayer.
export function diasPorCausar(local, hoy) {
  const ayer = sumarDias(hoy, -1)
  let desde = sumarDias(hoy, -7)
  if (local?.nominaAutoDesde && local.nominaAutoDesde > desde) desde = local.nominaAutoDesde
  const l = []
  for (let d = desde; d <= ayer; d = sumarDias(d, 1)) l.push(d)
  return l
}

// Lo que se le debe a cada trabajador: lo causado menos lo pagado (traslados a 'nominaPorPagar').
// `saldoNomina` (opcional) es el saldo de 'nominaPorPagar' (negativo = se debe). Lo MIGRADO de otro
// sistema (guía «Cafetería en Appetic» F9) trae los días causados pero no los pagos, que se hicieron
// allá: esos días cuentan como saldados, y lo que de verdad quedó debiéndose al migrar sale del saldo
// (saldo inicial = lo que el saldo no explica con los movimientos de Appetic) y va a quien tenía lo migrado.
export function deudaNomina(movs, saldoNomina = null) {
  const d = {}, migrado = {}
  let suma = 0
  for (const m of movs || []) {
    if (m.estado && m.estado !== 'ok') continue
    if (!m.trabajadorId) continue
    const causa = m.tipo === 'nomina' && m.cuenta === CUENTA_NOMINA
    const paga = m.tipo === 'traslado' && m.cuentaDestino === CUENTA_NOMINA
    if (!causa && !paga) continue
    if (m.migradoDe) { if (causa) migrado[m.trabajadorId] = (migrado[m.trabajadorId] || 0) + m.monto; continue }
    const v = causa ? m.monto : -m.monto
    d[m.trabajadorId] = (d[m.trabajadorId] || 0) + v
    suma += v
  }
  const totMig = Object.values(migrado).reduce((a, x) => a + x, 0)
  if (saldoNomina != null && totMig > 0) {
    const inicial = Math.max(0, -Number(saldoNomina || 0) - suma)
    let resto = inicial
    const ids = Object.keys(migrado)
    ids.forEach((tid, i) => {
      const parte = i === ids.length - 1 ? resto : Math.round(inicial * migrado[tid] / totMig)
      resto -= parte
      d[tid] = (d[tid] || 0) + parte
    })
  }
  return d
}
