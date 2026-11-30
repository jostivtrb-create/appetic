// 🤝 Cierre semanal de socios (guía «Cafetería en Appetic» F7), lo llama /api/tareas-diarias.
// Para cada local con socios: si ya pasó su día de cierre y esa semana no está cerrada, la cierra.
// Idempotente: el cierre se guarda con id = su último día (`hasta`) dentro de una transacción.
// Si la tarea falló un día, al siguiente igual cierra la semana que quedó pendiente.
import { usaSocios, armarCierre, hastaDelUltimoCierre, desdeSemana } from '../../src/utils/socios.js'
import { sumarDias } from '../../src/utils/jornada.js'

const hoyBogota = () => new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10)

async function cerrarLocal(db, FieldValue, localDoc) {
  const local = { id: localDoc.id, ...localDoc.data() }
  if (!usaSocios(local)) return 'apagado'
  const ref = db.collection('locales').doc(local.id)
  const cierresSnap = await ref.collection('cierres').get()
  const cierres = cierresSnap.docs.map(d => ({ id: d.id, ...d.data() }))
  const hasta = hastaDelUltimoCierre(local.socios.diaCierre || 'mie', hoyBogota())
  const desde = desdeSemana(local, cierres)
  if (hasta < desde) return 'nada que cerrar'
  const cRef = ref.collection('cierres').doc(hasta)
  return db.runTransaction(async tx => {
    if ((await tx.get(cRef)).exists) return 'ya estaba'
    const ids = []
    for (let d = desde; d <= hasta; d = sumarDias(d, 1)) ids.push(`d_${d}`, `dp_${d}`)
    const snaps = await Promise.all([...ids.map(id => tx.get(ref.collection('resumen').doc(id))), tx.get(ref.collection('resumen').doc('saldos'))])
    const resumenes = {}
    snaps.slice(0, -1).forEach((s, i) => { if (s.exists) resumenes[ids[i]] = s.data() })
    const saldos = snaps.at(-1).exists ? snaps.at(-1).data() : {}
    const c = armarCierre({ local, desde, hasta, resumenes, saldos, cierresPrevios: cierres })
    const { saldosDelta, ...doc } = c
    tx.set(cRef, { ...doc, en: FieldValue.serverTimestamp(), auto: true })
    const inc = Object.fromEntries(Object.entries(saldosDelta).filter(([, v]) => v).map(([k, v]) => [k, FieldValue.increment(v)]))
    if (Object.keys(inc).length) tx.set(ref.collection('resumen').doc('saldos'), inc, { merge: true })
    return `cerrada ${desde} → ${hasta}`
  })
}

export async function cerrarSemanas(db, FieldValue) {
  const out = {}
  const snap = await db.collection('locales').where('socios.activo', '==', true).get()
  for (const d of snap.docs) {
    try { out[d.id] = await cerrarLocal(db, FieldValue, d) } catch (e) { out[d.id] = `error: ${String(e?.message || e).slice(0, 120)}` }
  }
  return out
}
