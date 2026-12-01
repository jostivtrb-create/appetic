// 🔐 Abrir y cerrar caja — datos (lógica en utils/cajaDiaria.js). Firestore (el servidor /api/arqueo
// abre y cierra) o DEMO (vista previa: localStorage, con el motor de cuentas de la demo).
import { collection, doc, onSnapshot, query, orderBy, limit } from 'firebase/firestore'
import { db, auth } from '../config/firebase'
import { armarApertura, armarCierre } from '../utils/cajaDiaria.js'
import { jornadaDe } from '../utils/jornada.js'

function firestoreApi(localId) {
  const llamar = async body => {
    const idToken = await auth.currentUser?.getIdToken()
    if (!idToken) throw new Error('sin-sesion')
    let r
    try {
      r = await fetch('/api/arqueo', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` }, body: JSON.stringify({ localId, ...body }) })
    } catch { throw new Error('sin-red') }
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw Object.assign(new Error('caja'), { detalle: j.error || '' })
    return j
  }
  return {
    escucharEstado(cb, onError) { return onSnapshot(doc(db, 'locales', localId, 'caja', 'estado'), s => cb(s.exists() ? s.data() : { abierta: false }), onError) },
    escucharTurnos(cb, onError, n = 30) { return onSnapshot(query(collection(db, 'locales', localId, 'turnos'), orderBy('abierta.en', 'desc'), limit(n)), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), onError) },
    abrir: ({ id, contado }) => llamar({ accion: 'abrir', id, contado }),
    cerrar: ({ id, contados, entregadoA }) => llamar({ accion: 'cerrar', id, contados, entregadoA }),
  }
}

function demoApi(localId, cuentasApi, local) {
  const KEY = `appetic_demo_caja_${localId}`
  const oyentes = new Set()
  const leer = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { estado: { abierta: false }, turnos: [] } } catch { return { estado: { abierta: false }, turnos: [] } } }
  const escribir = st => { try { localStorage.setItem(KEY, JSON.stringify(st)) } catch { /* nada */ } oyentes.forEach(f => f()) }
  const saldosAhora = () => new Promise(res => { let u = null; u = cuentasApi.escucharSaldos(s => { res(s); setTimeout(() => u?.(), 0) }) })
  const por = { email: 'demo', nombre: 'Demo' }
  return {
    escucharEstado(cb) { const f = () => cb(leer().estado); oyentes.add(f); f(); return () => oyentes.delete(f) },
    escucharTurnos(cb) { const f = () => cb([...leer().turnos].sort((a, b) => b.abierta.en - a.abierta.en)); oyentes.add(f); f(); return () => oyentes.delete(f) },
    async abrir({ id, contado }) {
      const st = leer(); if (st.estado.abierta) return {}
      const ap = armarApertura({ local, saldos: await saldosAhora(), contado })
      for (const [k, m] of ap.movimientos.entries()) await cuentasApi.registrarMovimiento({ id: `caja-${id}-a-${k}`, ...m }, por, local)
      st.turnos.push({ id, jornada: jornadaDe(Date.now(), local.horario), abierta: { en: Date.now(), por, contado: ap.contado, esperado: ap.esperado, diferencia: ap.diferencia }, cerrada: null })
      st.estado = { abierta: true, turnoId: id, desde: Date.now(), por }
      escribir(st)
      return { contado: ap.contado, esperado: ap.esperado, diferencia: ap.diferencia }
    },
    async cerrar({ contados, entregadoA }) {
      const st = leer(); if (!st.estado.abierta) return {}
      const ci = armarCierre({ local, saldos: await saldosAhora(), contados, entregadoA })
      for (const [k, m] of ci.movimientos.entries()) await cuentasApi.registrarMovimiento({ id: `caja-${st.estado.turnoId}-c-${k}`, ...m }, por, local)
      const t = st.turnos.find(x => x.id === st.estado.turnoId)
      if (t) t.cerrada = { en: Date.now(), por, cuentas: ci.cuentas, entregado: ci.entregado, entregadoA: ci.entregadoA, quedaEnCaja: ci.quedaEnCaja, descuadre: ci.descuadre, base: ci.base }
      const turnoId = st.estado.turnoId
      st.estado = { abierta: false, turnoId, hasta: Date.now(), por }
      escribir(st)
      return { turnoId, entregado: ci.entregado, quedaEnCaja: ci.quedaEnCaja, cuentas: ci.cuentas, descuadre: ci.descuadre }
    },
  }
}

const cache = new Map()
export function cajaDiariaDe(local, cuentasApi, { demo = false } = {}) {
  const k = `${demo ? 'demo' : 'fs'}:${local.id}`
  if (!cache.has(k)) cache.set(k, demo ? demoApi(local.id, cuentasApi, local) : firestoreApi(local.id))
  return cache.get(k)
}

export function motivoErrorCaja(e) {
  if (e?.message === 'sin-red') return 'Sin internet: abrir y cerrar la caja necesita señal.'
  if (e?.message === 'sin-sesion') return 'Vuelve a iniciar sesión.'
  return e?.detalle || 'No se pudo guardar. Intenta de nuevo.'
}
