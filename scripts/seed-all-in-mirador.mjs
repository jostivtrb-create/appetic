// 🌱 Alta del local "All In · Café Bar Mirador" en Firestore.
// Uso: node scripts/seed-all-in-mirador.mjs
// Requiere: scripts/serviceAccount.json (llave de servicio de Firebase, NO se sube a git).
//
// Los datos del local viven en src/dev/allInMirador.js (fuente única, compartida con ?preview=1).
// ⚠️ Este seed SOLO crea/actualiza el documento del local. NO toca productos: el menú real llega
// con la migración desde Infiniity (guía «Cafetería en Appetic», F9). El menú de src/dev es de
// vista previa y nunca debe pisar al real.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { initializeApp, cert } from 'firebase-admin/app'
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore'
import { guardSeed } from './_seed-guard.mjs'
import { SLUG, ADMINS, MIRADOR_LOCAL } from '../src/dev/allInMirador.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const serviceAccount = JSON.parse(readFileSync(join(__dirname, 'serviceAccount.json'), 'utf8'))

initializeApp({ credential: cert(serviceAccount) })
const db = getFirestore()

// Campos que el DUEÑO configura desde el panel: si el local ya existe con ellos,
// el seed NO los pisa (la ubicación, el WhatsApp y el horario son suyos).
// Ojo: se comprueba por VALOR, no por != null. Un campo VACÍO ("") no es "configurado por el
// dueño" — es que falta —, así que el seed sí debe poder rellenarlo.

// suscripcion y enBuscador: el plan, el pago y el buscador los manejan el superadmin y el dueño (guía «Planes en la app»).
const CAMPOS_DEL_DUENO = ['ubicacion', 'whatsapp', 'horario', 'suscripcion', 'enBuscador']

async function run() {
  const { id, ...localData } = MIRADOR_LOCAL
  const localRef = db.collection('locales').doc(SLUG)
  await guardSeed(db, SLUG)

  const prev = await localRef.get()
  if (prev.exists) {
    const data = prev.data() || {}
    for (const campo of CAMPOS_DEL_DUENO) {
      if (data[campo]) delete localData[campo]
    }
  }

  // 🆕 Fecha de alta: solo la primera vez (el badge 'Nuevo' del inicio dura 14 dias).
  if (!prev.exists) localData.creadoEn = FieldValue.serverTimestamp()
  // 🛠️ Alta nueva: arranca el reloj del montaje (7 días; si no se registra el pago se apaga solo).
  if (!prev.exists && localData.suscripcion?.estado === 'montaje') {
    const ahora = Date.now()
    localData.suscripcion = { ...localData.suscripcion, montajeDesde: Timestamp.fromMillis(ahora), corteEn: Timestamp.fromMillis(ahora + 7 * 86400000) }
  }

  await localRef.set(localData, { merge: true })
  console.log(`✓ Local ${prev.exists ? 'actualizado' : 'creado'}: locales/${SLUG} (All In · Café Bar Mirador)`)

  console.log(`\n🔗 Link del local: /${SLUG}`)
  console.log(`🔐 Dueños: ${ADMINS.join(', ')} → /${SLUG}/admin`)
  console.log('📲 El dueño pone su WhatsApp desde el panel (Configuración → Datos del negocio).')
  process.exit(0)
}

run().catch(err => { console.error('Error en el seed:', err); process.exit(1) })
