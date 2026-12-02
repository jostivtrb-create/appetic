// 🧾 COMANDAS — lo que el mesero manda a la cocina (locales/{id}/comandas).
//
// Una comanda = un envío del mesero. Si la mesa 4 pide otra ronda, es OTRA comanda que entra al
// final de la fila (no se pega a la anterior: es otro pedido a la mitad).
//
//   destino:   { tipo: 'mesa' | 'llevar' | 'domicilio' | 'recoger', mesa: '4' | null, nombre: 'Barra' | null }
//   origen:    'mesero' | 'app' (pedido de la app confirmado: misma id que el pedido + pedidoId)
//              | 'qr' (el cliente pidió desde el QR de su mesa: entra directo, sin correo de quien la creó)
//   items:     [{ uid, productoId, nombre, cantidad, opciones (texto), seleccion, comentario,
//                 descripcion (¿qué lleva?), precio (total de la línea), hecho: bool }]
//   estado:    'activa' | 'entregada' | 'cancelada'
//   creadaEn · entregadaEn · canceladaEn   (Timestamp)
//   creadaPor: { email, nombre }
//   total · cantidadItems · origen: 'mesero'
//   porCobrar: true al nacer → false cuando la caja la marca cobrada (cobradaEn · cobradaPor · ventaId,
//              la venta de services/cuentas.js) o se cancela. Guía «Cuenta por mesa»: la Caja lista las porCobrar y su historial son las cobradas.
//   envio:     (pedidos de la app a domicilio) costo del envío, para cobrar el total completo.
//   turno:     número del día (1, 2, 3…) de los para llevar y los del QR cuando el local prendió
//              «Pedidos listos» en el TV (utils/turnos.js). Al entregarse, sale en el TV.
//
// Tachar es por LÍNEA (las 4 hamburguesas son una línea): la cocina tacha la pizza que ya salió
// y deja las hamburguesas. «Entregada» = la cocina confirmó todo (un solo paso, D5 de la guía).
//
// Hay DOS motores con la misma interfaz:
//   • Firestore en TIEMPO REAL (producción).
//   • DEMO en el navegador (vista previa ?preview=1): localStorage + BroadcastChannel, así el
//     mesero en una pestaña y la cocina en otra se ven en vivo sin tocar Firestore.
import {
  collection, doc, setDoc, updateDoc, onSnapshot, query, where, orderBy, limit, startAfter,
  getDocs, getDoc, serverTimestamp, runTransaction, deleteField,
} from 'firebase/firestore'
import { db } from '../config/firebase'
import { siguienteTurno, agregarListo, quitarListo, nombreCorto } from '../utils/turnos'
import { fechaBogota } from '../utils/menuDelDia'
import { tiene } from '../utils/plan'

export const POR_COBRAR_MAX = 200
export const POR_PAGINA = 20

// ¿El local usa pantalla de cocina? (guía «Cuentas del negocio» D13/S12). Sin dato = sí.
// Sin cocina, las comandas nacen entregadas y todo lo que esté por cobrar se puede cobrar ya.
// Sin pantalla de cocina en su plan (Emprendedor y Comerciante) es como si la hubiera apagado.
export const usaCocina = local => local?.usaCocina !== false && tiene(local, 'cocina')

// Convierte los ítems del carrito del mesero al formato de la comanda (vive en utils, sin Firebase,
// para que el servidor la use igual al reiniciar la demo).
export { itemsDeComanda } from '../utils/comandaItems.js'

// ─────────────────────────────── Correcciones (paso 2) ───────────────────────────────
//
// El mesero corrige una comanda ya enviada (D21–D27 de la guía). La corrección se aplica SIEMPRE
// sobre la comanda recién leída (transacción): si mientras editaba la cocina tachó ese plato, no se
// pisa — sale el CUIDADO.
//
//   correccion = {
//     items: { [uid]: { quitar?: true, seleccion?, opciones?, precio?, comentario? } },
//     destino?: { tipo, mesa, nombre },
//     confirmados?: [uid, …],      // ítems tachados para los que el mesero dijo «Ya voy a cocina»
//     confirmaDestino?: bool,      // ídem para cambiar la mesa con algo ya tachado
//   }
//
// Qué deja en la comanda:
//   ítem cambiado → sus campos nuevos + cambio: { antes: {opciones, comentario}, en, por },
//                   y si estaba tachado (con «Ya voy a cocina») vuelve a la fila (hecho: false).
//   ítem quitado  → quitado: true + cambio (la cocina lo ve «QUITADO» en gris).
//   comanda       → destinoAntes (si cambió la mesa) · cambios[] (rastro: en, por, resumen) ·
//                   cambioPendiente: true (hasta que la cocina toca «Visto») · cambiadaEn ·
//                   total y cantidadItems sin lo quitado.
export class CuidadoError extends Error {
  constructor(uids, destino) { super('cuidado'); this.uids = uids; this.destino = destino }
}

export const itemsVivos = c => (c?.items || []).filter(it => !it.quitado)

export function aplicarCorreccion(comanda, correccion, por, en = Date.now()) {
  if (comanda.estado !== 'activa') throw new Error('cerrada')
  const cambiosItems = correccion.items || {}
  const confirmados = new Set(correccion.confirmados || [])
  const resumen = []

  // 1) ¿Toca algo ya tachado sin haber confirmado «Ya voy a cocina»?
  const sinConfirmar = comanda.items
    .filter(it => cambiosItems[it.uid] && it.hecho && !it.quitado && !confirmados.has(it.uid))
    .map(it => it.uid)
  const cambiaDestino = !!correccion.destino && etiquetaDestino(correccion.destino) !== etiquetaDestino(comanda.destino)
  const destinoSinConfirmar = cambiaDestino && itemsVivos(comanda).some(it => it.hecho) && !correccion.confirmaDestino
  if (sinConfirmar.length || destinoSinConfirmar) throw new CuidadoError(sinConfirmar, destinoSinConfirmar)

  // 2) Aplicar.
  const items = comanda.items.map(it => {
    const c = cambiosItems[it.uid]
    if (!c || it.quitado) return it
    const antes = { opciones: it.opciones || '', comentario: it.comentario || '' }
    if (c.quitar) {
      resumen.push(`quitó ${it.cantidad}× ${it.nombre}`)
      return { ...it, quitado: true, cambio: { antes, en, por } }
    }
    const nuevo = { ...it }
    if ('seleccion' in c) { nuevo.seleccion = c.seleccion; nuevo.opciones = c.opciones || ''; if (typeof c.precio === 'number') nuevo.precio = c.precio }
    if ('comentario' in c) nuevo.comentario = String(c.comentario || '').trim()
    const cambio = nuevo.opciones !== antes.opciones || nuevo.comentario !== antes.comentario
    if (!cambio) return it
    resumen.push(`cambió ${it.nombre}`)
    return { ...nuevo, hecho: false, cambio: { antes, en, por } }
  })

  const vivos = items.filter(it => !it.quitado)
  if (!vivos.length) throw new Error('ultimo')
  if (cambiaDestino) resumen.push(`${etiquetaDestino(comanda.destino)} → ${etiquetaDestino(correccion.destino)}`)
  if (!resumen.length) return null // nada cambió de verdad

  const upd = {
    items,
    total: vivos.reduce((s, it) => s + (it.precio || 0), 0),
    cantidadItems: vivos.reduce((s, it) => s + (it.cantidad || 0), 0),
    cambios: [...(comanda.cambios || []), { en, por, resumen: resumen.join(' · ') }],
    cambioPendiente: true,
    cambiadaEn: en,
  }
  if (cambiaDestino) { upd.destino = correccion.destino; upd.destinoAntes = comanda.destino }
  return upd
}

// ¿Es una comanda viva (la cocina todavía la tiene en la fila)?
export const estaActiva = c => c?.estado === 'activa'

// Texto corto del destino: «MESA 4» · «BARRA» · «PARA LLEVAR · Carlos».
export function etiquetaDestino(destino) {
  if (!destino) return ''
  if (destino.tipo === 'llevar') return destino.nombre ? `Para llevar · ${destino.nombre}` : 'Para llevar'
  if (destino.tipo === 'domicilio') return destino.nombre ? `Domicilio · ${destino.nombre}` : 'Domicilio'
  if (destino.tipo === 'recoger') return destino.nombre ? `Recoger · ${destino.nombre}` : 'Recoger'
  if (destino.mesa) return `Mesa ${destino.mesa}`
  return destino.nombre || 'Mesa'
}

// Clave para saber si dos comandas van a la MISMA mesa (aviso de «mesa en proceso»).
export function claveMesa(destino) {
  if (!destino || destino.tipo !== 'mesa') return null
  if (destino.mesa) return `n:${String(destino.mesa).trim()}`
  if (destino.nombre) return `t:${destino.nombre.trim().toLowerCase()}`
  return null
}

// Milisegundos de un Timestamp de Firestore, un Date o un número.
export function ms(t) {
  if (!t) return null
  if (typeof t === 'number') return t
  if (typeof t.toMillis === 'function') return t.toMillis()
  if (t instanceof Date) return t.getTime()
  if (typeof t.seconds === 'number') return t.seconds * 1000
  return null
}

// ─────────────────────────────── Motor Firestore ───────────────────────────────

// Escucha en vivo que SE RECONECTA sola: si Firestore corta la escucha (internet que se va, índice
// que todavía se está construyendo), avisa con onError y reintenta a los 3 s, 6 s, 12 s… (tope 30 s).
// Cuando vuelve a llegar algo, avisa con cb y el error se borra solo en la pantalla.
export function escucharConReintento(q, cb, onError) {
  let unsub = () => {}
  let espera = 3000
  let timer = null
  let vivo = true
  const abrir = () => {
    unsub = onSnapshot(q, snap => { espera = 3000; cb(snap) }, err => {
      console.warn('Escucha de comandas cortada:', err?.code, err?.message)
      onError?.(err)
      if (!vivo) return
      timer = setTimeout(() => { if (vivo) abrir() }, espera)
      espera = Math.min(espera * 2, 30000)
    })
  }
  abrir()
  return () => { vivo = false; clearTimeout(timer); unsub() }
}

// 🛡️ Otro celular pudo cambiar la comanda mientras esta pantalla la tenía abierta (el mesero la
// canceló, la cocina la entregó, la caja la cobró, llegó una corrección). Cada paso revisa la comanda
// RECIÉN LEÍDA y, si ya no está como la vio la pantalla, no escribe y avisa con un `ComandaCambio`.
export class ComandaCambio extends Error {
  constructor(motivo) { super(motivo); this.motivo = motivo }
}
export function textoCambioComanda(e) {
  return ({
    cancelada: 'Esta comanda ya la cancelaron en otro celular.',
    entregada: 'Esta comanda ya se entregó. Lo entregado solo lo anula la caja.',
    activa: 'Esta comanda volvió a la cocina.',
    cobrada: 'Esta comanda ya se cobró.',
    cambio: 'Acaban de corregir esta comanda: revísala antes de seguir.',
    'no-existe': 'Esta comanda ya no existe.',
  })[e?.motivo] || null
}
const mismoCambio = (c, vista) => (c.cambiadaEn ?? null) === (vista.cambiadaEn ?? null)
const REVISAR = {
  // Entregar: sigue en cocina y sin una corrección que la pantalla no alcanzó a mostrar.
  entregar: (c, vista) => c.estado !== 'activa' ? c.estado : !mismoCambio(c, vista) ? 'cambio' : null,
  // Deshacer un entregado: solo si sigue entregada y nadie la cobró.
  deshacer: c => c.cobradaEn ? 'cobrada' : c.estado !== 'entregada' ? c.estado : null,
  // Cancelar: lo que está en cocina. Lo ya entregado solo lo anula la caja (conEntregadas).
  cancelar: (c, _vista, conEntregadas) => c.cobradaEn ? 'cobrada' : c.estado === 'cancelada' ? 'cancelada'
    : c.estado === 'entregada' && !conEntregadas ? 'entregada' : null,
  // «Visto» apaga solo el cambio que la cocina tenía en pantalla.
  visto: (c, vista) => !mismoCambio(c, vista) ? 'cambio' : null,
}

// Lo que el TV muestra de una comanda lista: su turno y el primer nombre, nada más (S10).
const entradaListo = c => ({ id: c.id, turno: c.turno, nombre: nombreCorto(c.destino?.nombre), en: Date.now() })

function firestoreApi(localId) {
  const col = () => collection(db, 'locales', localId, 'comandas')
  const refPantalla = id => doc(db, 'locales', localId, 'pantalla', id)
  // El turno ya tomado para cada comanda: si el envío se reintenta, conserva su número.
  const turnos = new Map()
  const cambiarListos = fn => runTransaction(db, async tx => {
    const snap = await tx.get(refPantalla('listos'))
    tx.set(refPantalla('listos'), fn(snap.exists() ? snap.data() : null))
  }).catch(e => console.warn('No se pudo avisar al TV del pedido listo', e?.code || e))
  // Lee la comanda fresca, le cambia los ítems y escribe — todo en una transacción.
  const cambiarItems = (id, fn, extra = {}) => runTransaction(db, async tx => {
    const ref = doc(col(), id)
    const snap = await tx.get(ref)
    if (!snap.exists()) return
    tx.update(ref, { items: fn(snap.data().items || []), ...extra })
  })

  // Como cambiarItems, pero solo si la comanda sigue como la vio la pantalla (REVISAR).
  const cambiarSi = (vista, revisar, cambios, ...extra) => runTransaction(db, async tx => {
    const ref = doc(col(), vista.id)
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new ComandaCambio('no-existe')
    const c = snap.data()
    const motivo = revisar(c, vista, ...extra)
    if (motivo) throw new ComandaCambio(motivo)
    tx.update(ref, typeof cambios === 'function' ? cambios(c) : cambios)
  })

  return {
    // Fila de la cocina y vista del mesero: activas + canceladas recientes (para que la cocina
    // vea «CANCELADA» antes de que se vaya). Orden de llegada.
    escucharActivas(cb, onError) {
      const q = query(col(), where('estado', '==', 'activa'), orderBy('creadaEn', 'asc'))
      return escucharConReintento(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))), onError)
    },
    // Las últimas entregadas/canceladas (para «Entregadas» con Deshacer y para el «listo» del mesero).
    escucharRecientes(cb, onError, n = POR_PAGINA) {
      const q = query(col(), where('estado', 'in', ['entregada', 'cancelada']), orderBy('cerradaEn', 'desc'), limit(n))
      return escucharConReintento(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() })), snap.docs.at(-1) || null), onError)
    },
    // Historial por partes: «ver más» pide las siguientes 20 a partir de la última que ya tiene.
    async historial(despuesDe) {
      const base = [where('estado', 'in', ['entregada', 'cancelada']), orderBy('cerradaEn', 'desc')]
      const q = despuesDe
        ? query(col(), ...base, startAfter(despuesDe), limit(POR_PAGINA))
        : query(col(), ...base, limit(POR_PAGINA))
      const snap = await getDocs(q)
      return { lista: snap.docs.map(d => ({ id: d.id, ...d.data() })), ultimo: snap.docs.at(-1) || null }
    },
    nuevoId: () => doc(col()).id,
    // Con id propio (setDoc): si el mesero reintenta un envío que en realidad sí había llegado,
    // escribe el MISMO documento y no aparece una comanda repetida en cocina.
    // entregada: el local no usa cocina (D13), la comanda nace terminada y lista para cobrar.
    // 🔔 Turno del día, en transacción para que dos cajas a la vez no saquen el mismo número.
    async tomarTurno(comandaId) {
      if (turnos.has(comandaId)) return turnos.get(comandaId)
      const fecha = fechaBogota()
      const n = await runTransaction(db, async tx => {
        const snap = await tx.get(refPantalla('turno'))
        const n = siguienteTurno(snap.exists() ? snap.data() : null, fecha)
        tx.set(refPantalla('turno'), { fecha, n })
        return n
      })
      turnos.set(comandaId, n)
      return n
    },
    // Lo que muestra el TV: un solo documento público.
    // Se reconecta sola si Firestore corta la escucha (antes el TV dejaba de llamar pedidos).
    escucharListos(cb) {
      return escucharConReintento(refPantalla('listos'), s => cb(s.exists() ? s.data() : null), e => console.warn('TV: listos', e?.code || e))
    },
    async crear({ id, destino, items, creadaPor, origen = 'mesero', entregada = false, turno = null }) {
      const data = {
        ...(turno ? { turno } : {}),
        destino,
        items,
        estado: entregada ? 'entregada' : 'activa',
        ...(entregada ? { entregadaEn: serverTimestamp(), items: items.map(it => ({ ...it, hecho: true })) } : {}),
        origen,
        creadaPor,
        total: items.reduce((s, it) => s + (it.precio || 0), 0),
        cantidadItems: items.reduce((s, it) => s + (it.cantidad || 0), 0),
        creadaEn: serverTimestamp(),
        cerradaEn: entregada ? serverTimestamp() : null,
        porCobrar: true,
      }
      await setDoc(doc(col(), id), data)
      turnos.delete(id)
      return id
    },
    // Tachar / destachar una línea. Se reescribe la lista entera (Firestore no edita un elemento
    // de un array por índice) a partir de la comanda que tiene la pantalla.
    // Tachar / destachar SIEMPRE sobre la comanda recién leída (transacción): si el mesero acaba de
    // guardar una corrección, el tachado de la cocina no la pisa con la lista vieja de su pantalla.
    async marcarItem(comanda, uid, hecho) {
      await cambiarItems(comanda.id, items => items.map(it => it.uid === uid && !it.quitado ? { ...it, hecho } : it))
    },
    async marcarTodo(comanda, hecho) {
      await cambiarItems(comanda.id, items => items.map(it => it.quitado ? it : { ...it, hecho }))
    },
    // Corrección del mesero, en transacción (ver aplicarCorreccion). Devuelve false si no cambió nada.
    async corregir(comandaId, correccion, por) {
      const ref = doc(col(), comandaId)
      return runTransaction(db, async tx => {
        const snap = await tx.get(ref)
        if (!snap.exists()) throw new Error('cerrada')
        const upd = aplicarCorreccion({ id: snap.id, ...snap.data() }, correccion, por, Date.now())
        if (!upd) return false
        tx.update(ref, upd)
        return true
      })
    },
    // La cocina vio el cambio: se quita la franja «CAMBIÓ».
    async marcarVisto(comanda) {
      await cambiarSi(comanda, REVISAR.visto, { cambioPendiente: false, vistoEn: Date.now() })
    },
    async obtener(id) {
      const s = await getDoc(doc(col(), id))
      return s.exists() ? { id: s.id, ...s.data() } : null
    },
    // ✏️ Cambiar el número o nombre de una mesa: todas sus comandas por cobrar pasan al destino nuevo.
    async cambiarDestino(ids, destino) {
      await Promise.all((ids || []).map(id => updateDoc(doc(col(), id), { destino })))
    },
    async entregar(comanda) {
      await cambiarSi(comanda, REVISAR.entregar, c => ({
        items: (c.items || []).map(it => it.quitado ? it : { ...it, hecho: true }),
        estado: 'entregada', entregadaEn: serverTimestamp(), cerradaEn: serverTimestamp(),
      }))
      if (comanda.turno) await cambiarListos(prev => agregarListo(prev, entradaListo(comanda), fechaBogota()))
    },
    // Deshacer un «entregado» por error de dedo: vuelve a la fila en su lugar (por creadaEn).
    async deshacer(comanda) {
      await cambiarSi(comanda, REVISAR.deshacer, { estado: 'activa', entregadaEn: null, cerradaEn: null })
      if (comanda.turno) await cambiarListos(prev => quitarListo(prev, comanda.id))
    },
    // `conEntregadas`: solo la caja/admin anula algo ya entregado (guía «Mesero y Comandas» · auditoría H1).
    async cancelar(comanda, porQuien, { conEntregadas = false } = {}) {
      await cambiarSi(comanda, REVISAR.cancelar, {
        estado: 'cancelada', canceladaEn: serverTimestamp(), cerradaEn: serverTimestamp(),
        canceladaPor: porQuien || null, porCobrar: false,
      }, conEntregadas)
    },
    // 💵 CAJA (guía «Cuenta por mesa»): lo que falta cobrar, en orden de llegada…
    // Con tope: un local que cobra fuera de la app acumula «por cobrar» día tras día y cada celular
    // las leía TODAS al abrir. Las 200 más viejas bastan para ver el problema (aviso de cuentas viejas).
    escucharPorCobrar(cb, onError) {
      const q = query(col(), where('porCobrar', '==', true), orderBy('creadaEn', 'asc'), limit(POR_COBRAR_MAX))
      return escucharConReintento(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))), onError)
    },
    // …y el historial: las cobradas, la más reciente primero.
    escucharCobradas(cb, onError, n = POR_PAGINA) {
      const q = query(col(), orderBy('cobradaEn', 'desc'), limit(n))
      return escucharConReintento(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))), onError)
    },
    // (El cobro con plata lo hace services/cuentas.js en el mismo lote que la venta: esto es para
    // la demo y para casos sueltos.)
    async cobrar(comanda, por, ventaId = null) {
      await updateDoc(doc(col(), comanda.id), { porCobrar: false, cobradaEn: serverTimestamp(), cobradaPor: por || null, ...(ventaId ? { ventaId } : {}) })
    },
    async descobrar(comanda) {
      await updateDoc(doc(col(), comanda.id), { porCobrar: true, cobradaEn: deleteField(), cobradaPor: deleteField(), ventaId: deleteField() })
    },
  }
}

// ─────────────────────────────── Motor DEMO ───────────────────────────────
// Vive en localStorage y avisa a las otras pestañas con BroadcastChannel. Sin Firestore.

function demoApi(localId) {
  const KEY = `appetic_demo_comandas_${localId}`
  const KEY_TURNO = `appetic_demo_turno_${localId}`
  const KEY_LISTOS = `appetic_demo_listos_${localId}`
  const turnos = new Map()
  const leerJSON = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } }
  const escribirListos = fn => { try { localStorage.setItem(KEY_LISTOS, JSON.stringify(fn(leerJSON(KEY_LISTOS)))) } catch { /* nada */ } }
  const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(KEY) : null
  const oyentes = new Set()

  const leer = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
  }
  const avisar = () => { for (const fn of oyentes) fn() }
  const escribir = lista => {
    try { localStorage.setItem(KEY, JSON.stringify(lista)) } catch { /* nada */ }
    avisar()
    canal?.postMessage('cambio')
  }
  canal?.addEventListener('message', avisar)

  const ts = n => ({ seconds: Math.floor(n / 1000), nanoseconds: 0, toMillis: () => n })
  // Al leer de localStorage los Timestamp vuelven como objetos planos: se rehidratan.
  const hidratar = c => ({
    ...c,
    creadaEn: c.creadaEn ? ts(c.creadaEn) : null,
    entregadaEn: c.entregadaEn ? ts(c.entregadaEn) : null,
    canceladaEn: c.canceladaEn ? ts(c.canceladaEn) : null,
    cerradaEn: c.cerradaEn ? ts(c.cerradaEn) : null,
    cobradaEn: c.cobradaEn ? ts(c.cobradaEn) : null,
  })
  const cambiar = (id, fn) => escribir(leer().map(c => c.id === id ? fn(c) : c))
  const revisarDemo = (vista, revisar, ...extra) => {
    const c = leer().find(x => x.id === vista.id)
    if (!c) throw new ComandaCambio('no-existe')
    const motivo = revisar(c, vista, ...extra)
    if (motivo) throw new ComandaCambio(motivo)
  }
  const suscribir = (calcular, cb) => {
    const fn = () => cb(...calcular())
    oyentes.add(fn)
    fn()
    return () => oyentes.delete(fn)
  }
  const cerradas = () => leer()
    .filter(c => c.estado !== 'activa')
    .sort((a, b) => (b.cerradaEn || 0) - (a.cerradaEn || 0))

  return {
    escucharActivas(cb) {
      return suscribir(() => [leer()
        .filter(c => c.estado === 'activa')
        .sort((a, b) => a.creadaEn - b.creadaEn)
        .map(hidratar)], cb)
    },
    escucharRecientes(cb, _onError, n = POR_PAGINA) {
      return suscribir(() => {
        const l = cerradas().slice(0, n)
        return [l.map(hidratar), l.length ? l.length : null]
      }, cb)
    },
    async historial(despuesDe) {
      const desde = typeof despuesDe === 'number' ? despuesDe : 0
      const l = cerradas().slice(desde, desde + POR_PAGINA)
      return { lista: l.map(hidratar), ultimo: l.length ? desde + l.length : null }
    },
    nuevoId: () => 'demo-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    async tomarTurno(comandaId) {
      if (turnos.has(comandaId)) return turnos.get(comandaId)
      const fecha = fechaBogota()
      const n = siguienteTurno(leerJSON(KEY_TURNO), fecha)
      try { localStorage.setItem(KEY_TURNO, JSON.stringify({ fecha, n })) } catch { /* nada */ }
      turnos.set(comandaId, n)
      return n
    },
    escucharListos(cb) {
      return suscribir(() => [leerJSON(KEY_LISTOS)], cb)
    },
    async crear({ id, destino, items, creadaPor, origen = 'mesero', entregada = false, turno = null }) {
      const ahora = Date.now()
      turnos.delete(id)
      escribir([...leer().filter(c => c.id !== id), {
        ...(turno ? { turno } : {}),
        id, destino, items, estado: entregada ? 'entregada' : 'activa', origen, creadaPor,
        total: items.reduce((s, it) => s + (it.precio || 0), 0),
        cantidadItems: items.reduce((s, it) => s + (it.cantidad || 0), 0),
        creadaEn: ahora, cerradaEn: entregada ? ahora : null, porCobrar: true,
        ...(entregada ? { entregadaEn: ahora, items: items.map(it => ({ ...it, hecho: true })) } : {}),
      }])
      return id
    },
    async marcarItem(comanda, uid, hecho) {
      cambiar(comanda.id, c => ({ ...c, items: c.items.map(it => it.uid === uid ? { ...it, hecho } : it) }))
    },
    async marcarTodo(comanda, hecho) {
      cambiar(comanda.id, c => ({ ...c, items: c.items.map(it => it.quitado ? it : { ...it, hecho }) }))
    },
    async corregir(comandaId, correccion, por) {
      const c = leer().find(x => x.id === comandaId)
      if (!c) throw new Error('cerrada')
      const upd = aplicarCorreccion(c, correccion, por, Date.now())
      if (!upd) return false
      cambiar(comandaId, x => ({ ...x, ...upd }))
      return true
    },
    async marcarVisto(comanda) {
      revisarDemo(comanda, REVISAR.visto)
      cambiar(comanda.id, c => ({ ...c, cambioPendiente: false, vistoEn: Date.now() }))
    },
    async obtener(id) {
      const c = leer().find(x => x.id === id)
      return c ? hidratar(c) : null
    },
    async cambiarDestino(ids, destino) {
      const set = new Set(ids || [])
      escribir(leer().map(c => set.has(c.id) ? { ...c, destino } : c))
    },
    async entregar(comanda) {
      revisarDemo(comanda, REVISAR.entregar)
      const ahora = Date.now()
      if (comanda.turno) escribirListos(prev => agregarListo(prev, entradaListo(comanda), fechaBogota()))
      cambiar(comanda.id, c => ({
        ...c, items: c.items.map(it => it.quitado ? it : { ...it, hecho: true }),
        estado: 'entregada', entregadaEn: ahora, cerradaEn: ahora,
      }))
    },
    async deshacer(comanda) {
      revisarDemo(comanda, REVISAR.deshacer)
      if (comanda.turno) escribirListos(prev => quitarListo(prev, comanda.id))
      cambiar(comanda.id, c => ({ ...c, estado: 'activa', entregadaEn: null, cerradaEn: null }))
    },
    async cancelar(comanda, porQuien, { conEntregadas = false } = {}) {
      revisarDemo(comanda, REVISAR.cancelar, conEntregadas)
      const ahora = Date.now()
      cambiar(comanda.id, c => ({ ...c, estado: 'cancelada', canceladaEn: ahora, cerradaEn: ahora, canceladaPor: porQuien || null, porCobrar: false }))
    },
    escucharPorCobrar(cb) {
      return suscribir(() => [leer().filter(c => c.porCobrar).sort((a, b) => a.creadaEn - b.creadaEn).map(hidratar)], cb)
    },
    escucharCobradas(cb, _onError, n = POR_PAGINA) {
      return suscribir(() => [leer().filter(c => c.cobradaEn).sort((a, b) => b.cobradaEn - a.cobradaEn).slice(0, n).map(hidratar)], cb)
    },
    async cobrar(comanda, por, ventaId = null) {
      cambiar(comanda.id, c => ({ ...c, porCobrar: false, cobradaEn: Date.now(), cobradaPor: por || null, ...(ventaId ? { ventaId } : {}) }))
    },
    async descobrar(comanda) {
      cambiar(comanda.id, c => { const { cobradaEn, cobradaPor, ventaId, ...resto } = c; return { ...resto, porCobrar: true } }) // eslint-disable-line no-unused-vars
    },
  }
}

// Id nuevo para una comanda (se genera ANTES de enviar y se reusa en los reintentos).
export const nuevoIdComanda = api => api.nuevoId()

const cache = new Map()
// Devuelve el motor de comandas de un local. `demo` = vista previa (no toca Firestore).
export function comandasDe(localId, { demo = false } = {}) {
  const k = `${demo ? 'demo' : 'fs'}:${localId}`
  if (!cache.has(k)) cache.set(k, demo ? demoApi(localId) : firestoreApi(localId))
  return cache.get(k)
}

// Mensaje claro para la pantalla según por qué se cortó la escucha.
export function motivoError(err) {
  const c = err?.code || ''
  if (c === 'permission-denied') return 'Esta cuenta no tiene permiso para ver las comandas de este local.'
  if (c === 'failed-precondition') return 'La base de datos se está preparando. Reintentando…'
  return 'Sin conexión con la cocina. Reintentando…'
}
