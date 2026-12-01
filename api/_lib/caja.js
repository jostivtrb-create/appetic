// 🔐 POST /api/caja — abrir y cerrar la caja del día (guía «Abrir y cerrar caja» D1–D8, S9).
//
// Va por el servidor, como /api/arqueo: lee los saldos (que el cajero puede no ver), guarda el turno,
// ajusta la caja a lo contado (D4) y anota la entrega del cierre (D2), todo en UNA transacción.
//
//   { accion: 'abrir',  localId, id, contado }                          → abre el turno `id`
//   { accion: 'cerrar', localId, id, contados: {cuenta: monto}, entregadoA } → cierra el turno abierto
//
// Seguridad: sesión de Firebase; dueño (admins), superadmin, demo o cajero ACTIVO; local con la
// opción prendida y el Paquete Contabilidad. Con `id` fijo, un reintento no abre ni cierra dos veces.
// Al cajero que cuenta a ciegas (sin «El cajero ve cuánto hay en caja») no se le devuelve el esperado.
import { conAdmin, sesionDe, cuerpo, SUPERADMINS } from './admin.js'
import { estadoPago } from '../../src/utils/plan.js'
import { usaCajaDiaria, armarApertura, armarCierre } from '../../src/utils/cajaDiaria.js'
import { armarMovimiento, deltaMovimiento, saldosMovimiento, docsResumen, esPrivado } from '../../src/utils/cuentasCalculo.js'
import { jornadaDe } from '../../src/utils/jornada.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Solo POST' })
  const f = await conAdmin(res)
  if (!f) return
  const { getFirestore, FieldValue } = f
  try {
    const quien = await sesionDe(f, req)
    if (!quien) return res.status(401).json({ error: 'Sesión inválida' })
    const email = String(quien.email || '').toLowerCase()
    const { accion, localId, id, contado, contados, entregadoA } = cuerpo(req)
    if (!['abrir', 'cerrar'].includes(accion) || !localId || !/^[\w-]{6,40}$/.test(String(id || ''))) return res.status(400).json({ error: 'Faltan datos' })

    const db = getFirestore()
    const localRef = db.collection('locales').doc(String(localId))
    const [localSnap, cajeroSnap] = await Promise.all([
      localRef.get(),
      email ? localRef.collection('equipo').doc(`cajero:${email}`).get() : null,
    ])
    if (!localSnap.exists) return res.status(404).json({ error: 'No existe' })
    const local = { id: localSnap.id, ...localSnap.data() }
    const esSuper = SUPERADMINS.includes(email)
    if (estadoPago(local).estado === 'cortado' && !esSuper) return res.status(403).json({ error: 'Local fuera de servicio' })
    const admins = (local.admins || []).map(e => String(e).toLowerCase())
    const esDueno = esSuper || local.esDemo === true || (email && admins.includes(email))
    const esCajero = !!cajeroSnap?.exists && cajeroSnap.data().activo === true
    if (!esDueno && !esCajero) return res.status(403).json({ error: 'No autorizado' })
    if (!usaCajaDiaria(local)) return res.status(403).json({ error: 'Este local no usa abrir y cerrar caja' })
    const veTodo = esDueno || local.cajeroVeSaldos === true

    const por = { email, nombre: String(quien.name || '').slice(0, 60) }
    const estadoRef = localRef.collection('caja').doc('estado')
    const saldosRef = localRef.collection('resumen').doc('saldos')
    const inc = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v).map(([k, v]) => [k, FieldValue.increment(v)]))

    const r = await db.runTransaction(async tx => {
      const [estadoSnap, saldosSnap] = await Promise.all([tx.get(estadoRef), tx.get(saldosRef)])
      const estado = estadoSnap.exists ? estadoSnap.data() : { abierta: false }
      const saldos = saldosSnap.exists ? saldosSnap.data() : {}
      const ahora = Date.now()
      const jornada = jornadaDe(ahora, local.horario)

      let movs = [], resultado
      if (accion === 'abrir') {
        if (estado.abierta) return { ya: true, turnoId: estado.turnoId }
        const ap = armarApertura({ local, saldos, contado })
        movs = ap.movimientos
        tx.set(localRef.collection('turnos').doc(String(id)), { jornada, abierta: { en: ahora, por, contado: ap.contado, esperado: ap.esperado, diferencia: ap.diferencia }, cerrada: null })
        tx.set(estadoRef, { abierta: true, turnoId: String(id), desde: ahora, por })
        resultado = { contado: ap.contado, ...(veTodo ? { esperado: ap.esperado, diferencia: ap.diferencia } : {}) }
      } else {
        if (!estado.abierta) return { ya: true }
        const ci = armarCierre({ local, saldos, contados, entregadoA })
        movs = ci.movimientos
        const cerrada = { en: ahora, por, cuentas: ci.cuentas, entregado: ci.entregado, entregadoA: ci.entregadoA, quedaEnCaja: ci.quedaEnCaja, descuadre: ci.descuadre, base: ci.base }
        tx.set(localRef.collection('turnos').doc(estado.turnoId), { cerrada, cerradaJornada: jornada }, { merge: true })
        tx.set(estadoRef, { abierta: false, turnoId: estado.turnoId, hasta: ahora, por })
        resultado = { turnoId: estado.turnoId, entregado: ci.entregado, quedaEnCaja: ci.quedaEnCaja, ...(veTodo ? { cuentas: ci.cuentas, descuadre: ci.descuadre } : { cuentas: ci.cuentas.map(c => ({ id: c.id, nombre: c.nombre, contado: c.contado })) }) }
      }
      // Los ajustes y la entrega, como cualquier movimiento: suman en el día, el mes y los saldos.
      movs.forEach((d, k) => {
        const m = armarMovimiento(d, por, local)
        tx.set(localRef.collection('movimientos').doc(`caja-${id}-${accion}-${k}`), { ...m, en: FieldValue.serverTimestamp(), caja: accion })
        for (const docId of docsResumen(m.jornada, esPrivado(m))) tx.set(localRef.collection('resumen').doc(docId), inc(deltaMovimiento(m, 1)), { merge: true })
        tx.set(saldosRef, inc(saldosMovimiento(m, 1)), { merge: true })
      })
      return resultado
    })
    return res.status(200).json(r)
  } catch (e) {
    console.error('api/caja', e)
    return res.status(500).json({ error: 'No se pudo guardar' })
  }
}
