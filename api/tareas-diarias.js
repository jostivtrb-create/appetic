// ⏰ /api/tareas-diarias — lo que corre solo cada madrugada (tarea programada de Vercel, 3:15 a. m.
// de Bogotá). Una sola tarea para todo porque el plan de Vercel permite pocas.
//   • 👥 Nómina automática (guía «Cafetería en Appetic» F6): causa lo de ayer (y lo que haya faltado
//     de la última semana) en los locales con `nominaAuto`.
//   • 🤝 Cierre semanal de socios (F7): ver api/_lib/cierreSocios.js.
// Es idempotente: cada causación tiene id fijo (`nom-<trabajador>-<fecha>`), así que correrla dos
// veces no anota nada dos veces. Si Vercel tiene CRON_SECRET, solo responde a la tarea programada.
import { conAdmin } from './_lib/admin.js'
import { jornadaDe } from '../src/utils/jornada.js'
import { causacionesDe, diasPorCausar, usaNominaAuto, CUENTA_NOMINA } from '../src/utils/nominaAuto.js'
import { deltaMovimiento, saldosMovimiento, docsResumen } from '../src/utils/cuentasCalculo.js'
import { cerrarSemanas } from './_lib/cierreSocios.js'

const POR = { email: 'appetic', nombre: 'Automático' }

async function causarNomina(db, FieldValue, localDoc) {
  const local = { id: localDoc.id, ...localDoc.data() }
  if (!usaNominaAuto(local)) return 0
  const ref = db.collection('locales').doc(local.id)
  const [trab, sem] = await Promise.all([ref.collection('trabajadores').get(), ref.collection('horarios').doc('semana').get()])
  const trabajadores = trab.docs.map(d => ({ id: d.id, ...d.data() }))
  const semana = sem.exists ? sem.data() : { personas: [] }
  let n = 0
  for (const fecha of diasPorCausar(local, jornadaDe(Date.now(), local.horario))) {
    for (const c of causacionesDe(fecha, trabajadores, semana)) {
      const mRef = ref.collection('movimientos').doc(c.id)
      const hecho = await db.runTransaction(async tx => {
        if ((await tx.get(mRef)).exists) return false
        const m = {
          tipo: 'nomina', jornada: fecha, por: POR, enPrivado: true, cuenta: CUENTA_NOMINA, monto: c.monto,
          concepto: 'Causado según el horario', trabajadorId: c.trabajadorId, trabajador: c.trabajador,
          dias: c.dias, estado: 'ok', auto: true, en: FieldValue.serverTimestamp(),
        }
        tx.set(mRef, m)
        const inc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, FieldValue.increment(v)]))
        for (const id of docsResumen(fecha, true)) tx.set(ref.collection('resumen').doc(id), inc(deltaMovimiento(m, 1)), { merge: true })
        tx.set(ref.collection('resumen').doc('saldos'), inc(saldosMovimiento(m, 1)), { merge: true })
        return true
      })
      if (hecho) n++
    }
  }
  return n
}

export default async function handler(req, res) {
  const secreto = process.env.CRON_SECRET
  if (secreto && req.headers.authorization !== `Bearer ${secreto}`) return res.status(401).json({ error: 'No autorizado' })
  const f = await conAdmin(res)
  if (!f) return
  const db = f.getFirestore()
  const informe = { nomina: {}, cierres: {} }
  try {
    const conNomina = await db.collection('locales').where('nominaAuto', '==', true).get()
    for (const d of conNomina.docs) {
      try { informe.nomina[d.id] = await causarNomina(db, f.FieldValue, d) } catch (e) { informe.nomina[d.id] = `error: ${String(e?.message || e).slice(0, 120)}` }
    }
    informe.cierres = await cerrarSemanas(db, f.FieldValue)
    return res.status(200).json(informe)
  } catch (e) {
    console.error('api/tareas-diarias', e)
    return res.status(500).json({ error: 'Falló la tarea', detalle: String(e?.message || e).slice(0, 200), informe })
  }
}
