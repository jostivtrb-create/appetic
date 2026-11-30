// 🚚 MIGRACIÓN de la cafetería (Mirador el Monumento / «All In · Café Bar Mirador») de Registro
// Infiniity a Appetic — guía «Cafetería en Appetic», F9 (D5: se pasa TODO).
//
// Lee de Infiniity (proyecto registro-infiniity) y escribe en Appetic (locales/all-in-mirador).
// POR DEFECTO NO ESCRIBE NADA: arma todo, imprime el informe y lo guarda en
// scripts/migracion-cafeteria/<fecha>.json para revisarlo. Solo con --aplicar escribe.
//
// Uso (en el PC, con las dos llaves de servicio, que NO van a git):
//   node scripts/migrar-cafeteria.mjs \
//     --infiniity ../Registro-Infiniity/app/service-account.json \
//     --appetic   scripts/serviceAccount.json
//   … revisar el informe … y luego lo mismo con --aplicar
//
// Qué pasa y cómo:
//   • catrina_platos        → productos (mismo id) + recetas/{id} + infografía (misma URL)
//   • catrina_insumos       → insumos con la existencia de HOY (la misma cuenta de Infiniity: stockInsumos)
//                             y el costo por unidad (promedio de compras o precio manual)
//   • ventas (catrina_venta, las partes del Mixto juntas) → ventas, con Efectivo / Nequi / Fiado (+ cliente)
//   • compras de insumos    → gastos, uno por línea, con «para qué producto» (destino / varios / repartido)
//   • compras de cosas del negocio (Movimientos Mirador) → gastos sin asignar
//   • abonos de fiado       → traslado de 'fiado' a Efectivo/Nequi con su cliente
//   • traspasos Nequi↔Efectivo → traslados
//   • nómina diaria         → nómina causada a «Nómina All In» (cuenta nominaPorPagar)
//   • resúmenes d_/dp_/m_   → rehechos con las mismas cuentas de la app (deltaVenta / deltaMovimiento)
//   • SALDOS                → los de Infiniity HOY (no la suma de la historia): Efectivo, Nequi, lo que
//                             deben los clientes, la nómina por pagar. Así cuadra el primer día.
//   • fiados por persona    → solo lo de la cafetería (D8), + lo que la gente le debe al local por préstamos
//   • préstamos AL local    → local.socios.prestamos con lo que falta por pagar (monto − abonado)
//   • semanas cerradas      → cierres (ventas, costos y lo que le tocó a cada socio, si el cierre lo guardó)
// Lo que NO pasa (queda en Infiniity de consulta, D6): «A Compras» (entregas a Registro de Compras;
// en Appetic la compra sale directo de la caja, D17), ventas anuladas (no suman), aprobaciones.
//
// Es repetible: usa ids fijos (`inf-<id de Infiniity>`), así que correrla otra vez reemplaza, no duplica.
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { initializeApp, cert } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { deltaVenta, deltaMovimiento, docsResumen, sumarEn, esPrivado } from '../src/utils/cuentasCalculo.js'
import { clienteDe } from '../src/utils/fiado.js'
import { CUENTA_NOMINA } from '../src/utils/nominaAuto.js'
import { SLUG, MIRADOR_LOCAL } from '../src/dev/allInMirador.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const arg = (n, def) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : def }
const APLICAR = process.argv.includes('--aplicar')
const FORZAR = process.argv.includes('--forzar')
const REPO_INF = resolve(arg('--repo-infiniity', join(__dirname, '../../Registro-Infiniity')))
const LLAVE_INF = resolve(arg('--infiniity', join(REPO_INF, 'app/service-account.json')))
const LLAVE_APP = resolve(arg('--appetic', join(__dirname, 'serviceAccount.json')))
for (const [n, f] of [['Infiniity', LLAVE_INF], ['Appetic', LLAVE_APP]]) if (!existsSync(f)) { console.error(`✗ Falta la llave de ${n}: ${f}`); process.exit(1) }

// La lógica de Infiniity, tal cual (stock, costos, préstamos): se importa de su repo.
const inf = p => import(pathToFileURL(join(REPO_INF, 'app/src', p)).href)
const C = await inf('config/catrina.js')
const U = await inf('utils/catrina.js')
const A = await inf('utils/abonoDeudaMirador.js')

const appInf = initializeApp({ credential: cert(JSON.parse(readFileSync(LLAVE_INF, 'utf8'))) }, 'infiniity')
const appApp = initializeApp({ credential: cert(JSON.parse(readFileSync(LLAVE_APP, 'utf8'))) }, 'appetic')
const dbInf = getFirestore(appInf)
const dbApp = getFirestore(appApp)
const num = v => parseFloat(v) || 0
const nombreDe = n => C.NOMBRES_ANTERIORES?.[n] || n

// ─────────────── 1. Leer Infiniity ───────────────
console.log(`📥 Leyendo Infiniity (${REPO_INF})…`)
const lista = s => s.docs.map(d => ({ id: d.id, ...d.data() }))
const CUENTAS = [C.CATRINA_GANANCIA, C.CATRINA_INSUMOS, C.CATRINA_MOVIMIENTOS, C.CATRINA_NEGOCIO, C.CATRINA_EFECTIVO, C.CATRINA_NEQUI, C.CATRINA_NOMINA]
const CONSULTA = [...new Set([...CUENTAS, ...Object.keys(C.NOMBRES_ANTERIORES || {}).filter(k => CUENTAS.includes(C.NOMBRES_ANTERIORES[k]))])]
const txsMap = {}
for (const lado of ['sideA.name', 'sideB.name']) {
  for (let i = 0; i < CONSULTA.length; i += 30) {
    const s = await dbInf.collection('accounts_transactions').where(lado, 'in', CONSULTA.slice(i, i + 30)).get()
    for (const t of lista(s)) txsMap[t.id] = t
  }
}
// Préstamos del local y abonos a préstamos (vienen por `type`, no siempre por cuenta).
for (const tipo of [A.TIPO_ABONO_DEUDA, A.TIPO_PRESTAMO_DEL_LOCAL, A.TIPO_PAGO_AL_LOCAL]) {
  for (const t of lista(await dbInf.collection('accounts_transactions').where('type', '==', tipo).get())) txsMap[t.id] = t
}
const txs = Object.values(txsMap).filter(t => t.status !== 'rejected')
const [platos, insumos, invMovs, ajustesSnap, cierresInf] = await Promise.all([
  dbInf.collection(C.COL_PLATOS).get().then(lista),
  dbInf.collection(C.COL_INSUMOS).get().then(lista),
  dbInf.collection(C.COL_INVENTARIO).get().then(lista),
  dbInf.collection(C.COL_CONFIG).doc(C.DOC_AJUSTES).get(),
  dbInf.collection('account_period_closes').orderBy('createdAt', 'asc').get().then(lista),
])
const ajustes = ajustesSnap.exists ? ajustesSnap.data() : {}
console.log(`   ${txs.length} movimientos · ${platos.length} platos · ${insumos.length} insumos · ${cierresInf.length} cierres`)

// ─────────────── 2. Saldos de HOY en Infiniity (misma regla que useCatrina) ───────────────
const ultimo = [...cierresInf].reverse().find(c => c.snapshotBalances)
const bal = {}
if (ultimo) for (const [k, v] of Object.entries(ultimo.snapshotBalances)) bal[nombreDe(k)] = (bal[nombreDe(k)] || 0) + num(v)
for (const t of txs) {
  if (ultimo && t.closedBy) continue
  if (t.status === 'pending_approval') continue
  for (const s of [t.sideA, t.sideB]) if (s?.name) bal[nombreDe(s.name)] = (bal[nombreDe(s.name)] || 0) + (s.type === 'Entra' ? 1 : -1) * num(t.amount)
}
// Las cajas van en NEGATIVO en Infiniity (deuda del vendedor): la plata que hay es el opuesto.
const enCaja = -(bal[C.CATRINA_EFECTIVO] || 0)
const enNequi = -(bal[C.CATRINA_NEQUI] || 0)
// «Nómina All In» suma lo causado (Entra) y resta lo pagado: su saldo es lo que se le debe a la gente.
const nominaPorPagar = bal[C.CATRINA_NOMINA] || 0

// ─────────────── 3. Productos, recetas e insumos ───────────────
const CATS = new Set(MIRADOR_LOCAL.categorias.map(c => c.id))
const EMOJI = Object.fromEntries(MIRADOR_LOCAL.categorias.map(c => [c.id, c.emoji]))
const productos = platos.map((p, i) => ({
  id: p.id,
  data: {
    nombre: p.nombre || 'Producto', categoria: CATS.has(p.categoria) ? p.categoria : 'otro',
    precio: Math.round(num(p.precio)), orden: Number.isFinite(p.orden) ? p.orden : i + 1,
    disponible: p.activo !== false && !p.borrador, descripcion: p.descripcion || '',
    emoji: EMOJI[p.categoria] || '☕', foto: '', ...(p.recetaImg ? { recetaImg: p.recetaImg } : {}),
    ...(p.borrador ? { borrador: true } : {}), migradoDe: `infiniity/${C.COL_PLATOS}/${p.id}`,
  },
}))
const recetas = platos.filter(p => p.receta?.length).map(p => ({ id: p.id, data: { items: p.receta.map(r => ({ insumoId: r.insumoId, cantidad: num(r.cantidad) })) } }))

const ventasInf = txs.filter(t => t.type === C.TIPO_VENTA)
const comprasInf = txs.filter(t => nombreDe(t.sideA?.name) === C.CATRINA_INSUMOS && t.sideA.type === 'Sale' && t.source === 'coordinador')
const stock = U.stockInsumos({ insumos, comprasInsumos: comprasInf, ventas: ventasInf, platos, invMovs })
const costos = U.costosPorInsumo(U.lineasDeCompra(comprasInf))
const UNIDAD = { g: 'g', ml: 'ml', und: 'unidad' }
const insumosApp = insumos.map(i => ({
  id: i.id,
  data: {
    nombre: i.nombre, unidad: UNIDAD[i.unidad] || 'unidad', minimo: 0, proveedorId: '', activo: true,
    stock: i.contable ? Math.round(stock[i.id]?.existencia || 0) : 0,
    costoUnit: num(costos[i.id]?.unitario ?? i.precioManual),
    migradoDe: `infiniity/${C.COL_INSUMOS}/${i.id}`,
  },
}))

// ─────────────── 4. Ventas ───────────────
const ms = v => (typeof v === 'number' ? v : v?.toMillis?.() || 0)
const jornadaInf = t => U.claveDia(new Date(U.inicioDiaNegocio(ms(t.saleDate) || ms(t.createdAt))))
const horaBogota = t => new Date((ms(t.saleDate) || ms(t.createdAt)) - 5 * 3600000).getUTCHours()
const pagoDe = t => {
  if (t.metodo === C.METODO_DEUDA || (!C.METODOS_PAGO[t.metodo] && t.sideB?.name && ![C.CATRINA_EFECTIVO, C.CATRINA_NEQUI].includes(nombreDe(t.sideB.name)))) {
    const cliente = clienteDe(t.sideB?.name)
    return { cuenta: 'fiado', nombre: 'Fiado', monto: Math.round(num(t.amount)), ...(cliente ? { cliente } : {}) }
  }
  const cuenta = nombreDe(t.sideB?.name) === C.CATRINA_NEQUI ? 'nequi' : 'efectivo'
  return { cuenta, nombre: cuenta === 'nequi' ? 'Nequi' : 'Efectivo', monto: Math.round(num(t.amount)) }
}
const grupos = {}
for (const t of ventasInf) (grupos[t.saleId || t.id] ||= []).push(t)
const ventas = Object.entries(grupos).map(([gid, partes]) => {
  partes.sort((a, b) => ms(a.createdAt) - ms(b.createdAt))
  const t = partes[0]
  const items = (partes.find(p => p.catrinaItems?.length)?.catrinaItems || []).map(it => ({
    productoId: it.platoId || '', nombre: it.nombre || 'Producto', cantidad: num(it.cantidad) || 1, precio: Math.round(num(it.precio) * (num(it.cantidad) || 1)),
  }))
  const pagos = partes.map(pagoDe).filter(p => p.monto > 0)
  const total = pagos.reduce((a, p) => a + p.monto, 0)
  const subtotal = items.reduce((a, it) => a + it.precio, 0)
  return {
    id: `inf-${gid}`,
    data: {
      jornada: jornadaInf(t), hora: horaBogota(t), por: { email: t.createdBy?.email || '', nombre: t.createdBy?.name || '' },
      origen: 'caja', comandaIds: [], mesa: t.mesa || null, destino: null, items,
      subtotal: subtotal || total, descuento: subtotal > total ? { valor: subtotal - total, cortesia: false, motivo: 'Diferencia al migrar' } : null,
      total, pagos, propina: null, recibido: null, estado: 'ok', migradoDe: `infiniity/accounts_transactions/${t.id}`,
      en: Timestamp.fromMillis(ms(t.createdAt) || ms(t.saleDate)),
    },
  }
})

// ─────────────── 5. Movimientos ───────────────
const porDe = t => ({ email: t.createdBy?.email || '', nombre: t.createdBy?.name || '' })
const movBase = (t, extra) => ({
  jornada: jornadaInf(t), por: porDe(t), estado: 'ok', en: Timestamp.fromMillis(ms(t.createdAt)),
  migradoDe: `infiniity/accounts_transactions/${t.id}`, ...extra,
})
const nombrePlato = Object.fromEntries(platos.map(p => [p.id, p.nombre]))
const movimientos = []
for (const t of comprasInf) {
  if (t.status === 'pending_approval') continue
  const lineas = t.catrinaCompra?.length ? t.catrinaCompra : [{ monto: t.amount, destino: 'varios' }]
  lineas.forEach((l, i) => {
    const destino = Array.isArray(l.destinos) && l.destinos.length
      ? { destinos: l.destinos.map(d => ({ id: d.id, nombre: d.nombre || nombrePlato[d.id] || '' })) }
      : l.destino === 'varios' || !l.destino ? { destino: 'varios' } : { destino: l.destino, destinoNombre: l.destinoNombre || nombrePlato[l.destino] || '' }
    movimientos.push({ id: `inf-${t.id}-${i}`, data: movBase(t, { tipo: 'gasto', cuenta: 'efectivo', monto: Math.round(num(l.monto)), concepto: `Compra: ${l.nombre || t.description || 'insumos'}`.slice(0, 60), ...destino }) })
  })
}
for (const t of txs.filter(t => nombreDe(t.sideA?.name) === C.CATRINA_MOVIMIENTOS && t.sideA.type === 'Sale' && t.source === 'coordinador' && t.status !== 'pending_approval')) {
  movimientos.push({ id: `inf-${t.id}`, data: movBase(t, { tipo: 'gasto', cuenta: 'efectivo', monto: Math.round(num(t.amount)), concepto: (t.description || 'Compra para el negocio').slice(0, 60) }) })
}
for (const t of txs.filter(t => t.type === C.TIPO_COBRO_DEUDA && t.status !== 'pending_approval')) {
  const cliente = clienteDe(t.sideA?.name)
  if (!cliente) continue
  const destino = nombreDe(t.sideB?.name) === C.CATRINA_NEQUI ? 'nequi' : 'efectivo'
  movimientos.push({ id: `inf-${t.id}`, data: movBase(t, { tipo: 'traslado', cuenta: 'fiado', cuentaDestino: destino, monto: Math.round(num(t.amount)), concepto: `Abono de ${cliente.nombre}`, cliente }) })
}
for (const t of txs.filter(t => t.type === C.TIPO_TRASPASO && t.status !== 'pending_approval')) {
  const id = n => (nombreDe(n) === C.CATRINA_NEQUI ? 'nequi' : 'efectivo')
  movimientos.push({ id: `inf-${t.id}`, data: movBase(t, { tipo: 'traslado', cuenta: id(t.sideB?.name), cuentaDestino: id(t.sideA?.name), monto: Math.round(num(t.amount)), concepto: 'Traspaso' }) })
}
for (const t of txs.filter(t => t.type === C.TIPO_NOMINA_DIARIA && t.status !== 'pending_approval')) {
  const fecha = String(t.id).match(/\d{4}-\d{2}-\d{2}$/)?.[0] || jornadaInf(t)
  movimientos.push({ id: `inf-${t.id}`, data: movBase(t, { tipo: 'nomina', jornada: fecha, enPrivado: true, cuenta: CUENTA_NOMINA, monto: Math.round(num(t.amount)), concepto: 'Nómina diaria (Infiniity)', trabajadorId: 'nomina-all-in', trabajador: 'Nómina All In', dias: [fecha] }) })
}

// ─────────────── 6. Resúmenes (con las mismas cuentas de la app) ───────────────
const resumen = {}
const sumar = (jornada, delta, privado) => { for (const id of docsResumen(jornada, privado)) resumen[id] = sumarEn(resumen[id], delta) }
for (const v of ventas) sumar(v.data.jornada, deltaVenta(v.data, 1), false)
for (const m of movimientos) sumar(m.data.jornada, deltaMovimiento(m.data, 1), esPrivado(m.data))

// ─────────────── 7. Fiados, préstamos y saldos ───────────────
const fiados = {}
const fiar = (nombre, monto) => { const c = clienteDe(nombre); if (!c) return; fiados[c.id] = { nombre: c.nombre, debe: (fiados[c.id]?.debe || 0) + monto } }
for (const v of ventas) for (const p of v.data.pagos) if (p.cuenta === 'fiado' && p.cliente) fiar(p.cliente.nombre, p.monto)
for (const m of movimientos) if (m.data.tipo === 'traslado' && m.data.cuenta === 'fiado') fiar(m.data.cliente.nombre, -m.data.monto)
for (const [quien, debe] of Object.entries(A.debenAlLocal(txs))) fiar(`${quien} (préstamo del local)`, Math.round(debe))
// En Infiniity cada persona tiene UNA cuenta para todo y pudo pagarle a la cafetería por otro lado
// (descuento de su nómina, una transferencia a su cuenta…). Regla (Stiven, 30-nov-2026): nadie le
// debe a la cafetería más de lo que debe EN TOTAL en Infiniity hoy. Lo de «préstamo del local» no se topa.
const globalDe = {}
const ultimoCierre = [...cierresInf].reverse().find(c => c.snapshotBalances)
for (const f of Object.values(fiados)) {
  if (f.nombre.includes('(préstamo del local)')) continue
  const mov = {}
  for (const lado of ['sideA.name', 'sideB.name']) for (const d of (await dbInf.collection('accounts_transactions').where(lado, '==', f.nombre).get()).docs) mov[d.id] = d.data()
  let b = num(ultimoCierre?.snapshotBalances?.[f.nombre])
  for (const t of Object.values(mov)) {
    if (t.status === 'rejected' || t.status === 'pending_approval' || (ultimoCierre && t.closedBy)) continue
    for (const sd of [t.sideA, t.sideB]) if (sd?.name === f.nombre) b += (sd.type === 'Entra' ? 1 : -1) * num(t.amount)
  }
  globalDe[f.nombre] = Math.max(0, Math.round(-b))
}
const fiadoSinTope = {}
for (const [k, f] of Object.entries(fiados)) {
  fiadoSinTope[f.nombre] = Math.round(f.debe)
  if (f.nombre in globalDe) f.debe = Math.min(f.debe, globalDe[f.nombre])
}
for (const k of Object.keys(fiados)) { fiados[k].debe = Math.round(fiados[k].debe); if (fiados[k].debe <= 0) delete fiados[k] }
const totalFiado = Object.values(fiados).reduce((a, f) => a + f.debe, 0)

// Préstamos AL local → local.socios.prestamos con lo que falta (el «monto» nuevo ya descuenta lo abonado).
const PERSONA_DE_CUENTA = { 'Coordinador Camilo Moreno': 'camilo', 'Coordinador Stiven Patiño': 'stiven', [C.SOCIO_GABRIEL]: 'gabriel', [C.SOCIO_JONATHAN]: 'jonathan' }
const abonado = A.abonadoPorAcreedor(txs)
const prestamos = (ajustes.prestamos || []).map((p, i) => {
  // La cuenta del préstamo puede ser la de socio o la personal («Jonathan Miranda»): se busca por nombre.
  const porNombre = MIRADOR_LOCAL.socios.personas.find(x => String(p.cuenta || '').toLowerCase().includes(x.nombre.toLowerCase()))
  const aQuien = PERSONA_DE_CUENTA[p.cuenta] || porNombre?.id || `pr_${i + 1}`
  const persona = MIRADOR_LOCAL.socios.personas.find(x => x.id === aQuien)
  return { id: `inf${i + 1}`, aQuien, nombre: persona?.nombre || p.cuenta, monto: Math.max(0, Math.round(num(p.monto) - num(abonado[p.cuenta]))), prestadoOriginal: Math.round(num(p.monto)) }
}).filter(p => p.monto > 0)

const saldos = { efectivo: Math.round(enCaja), nequi: Math.round(enNequi), fiado: totalFiado, ...(nominaPorPagar ? { [CUENTA_NOMINA]: -Math.round(nominaPorPagar) } : {}) }

// ─────────────── 8. Semanas cerradas ───────────────
const SOCIO_ID = { 'Coordinador Camilo Moreno': 'camilo', 'Coordinador Stiven Patiño': 'stiven', [C.SOCIO_GABRIEL]: 'gabriel', [C.SOCIO_JONATHAN]: 'jonathan' }
const cierres = cierresInf.filter(c => c.snapshotBalances).map(c => {
  const snap = Object.fromEntries(Object.entries(c.snapshotBalances).map(([k, v]) => [nombreDe(k), num(v)]))
  const hasta = U.claveDia(new Date(ms(c.createdAt) - 86400000))
  const rec = c.recuperacionCatrina || {}
  const reparto = Object.entries(rec.coordinadores || rec.socios || {}).map(([n, parte]) => ({ id: SOCIO_ID[n] || n, nombre: n, pct: 12.5, parte: Math.round(num(parte)), recorte: 0 }))
  const ventasS = Math.round(Math.abs(snap[C.CATRINA_GANANCIA] || 0)), costosS = Math.round(Math.abs(snap[C.CATRINA_INSUMOS] || 0))
  return { id: hasta, data: { hasta, desde: '', ventas: ventasS, costos: costosS, resultado: ventasS - costosS, reparto, abonos: [], migradoDe: `infiniity/account_period_closes/${c.id}`, en: Timestamp.fromMillis(ms(c.createdAt)) } }
})

// ─────────────── 9. El local ───────────────
const hoy = U.claveDia(new Date(U.inicioDiaNegocio(Date.now())))
const cambiosLocal = {
  'socios.prestamos': prestamos,
  'socios.desde': hoy,
  nominaAutoDesde: hoy,
  pagos: MIRADOR_LOCAL.pagos.map(p => p.id === 'nequi' && ajustes.nequiNumero ? { ...p, llave: String(ajustes.nequiNumero), titular: ajustes.nequiTitular || '' } : p),
}
const pagoDia = Math.round(num(ajustes.nominaDiaria?.monto)) || 0
const trabajadores = ajustes.nominaDiaria?.activa ? [{ id: 'nomina-all-in', data: { nombre: 'Nómina All In', activo: true, pagoDia, horarioId: 'nomina-all-in' } }] : []
const semana = ajustes.nominaDiaria?.activa ? { personas: [{ id: 'nomina-all-in', nombre: 'Nómina All In', dias: Object.fromEntries(['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'].map(d => [d, { de: '08:00', a: '20:00' }])) }] } : null

// ─────────────── Informe ───────────────
const cop = n => '$' + Math.round(n).toLocaleString('es-CO')
const sumaVentas = ventas.reduce((a, v) => a + v.data.total, 0)
const informe = {
  cuando: new Date().toISOString(), aplicar: APLICAR,
  conteos: { productos: productos.length, recetas: recetas.length, insumos: insumosApp.length, ventas: ventas.length, movimientos: movimientos.length, resumenes: Object.keys(resumen).length, fiados: Object.keys(fiados).length, cierres: cierres.length },
  saldos, totalVentasHistoria: sumaVentas, prestamos, fiados, fiadoSinTope, deudaGlobalInfiniity: globalDe,
  avisos: [
    ...(!ultimo ? ['No hay cierres con snapshotBalances: los saldos salen solo de los movimientos.'] : []),
    ...ventas.filter(v => !v.data.items.length).slice(0, 5).map(v => `Venta sin productos: ${v.data.migradoDe}`),
    ...ventas.filter(v => v.data.pagos.some(p => p.cuenta === 'fiado' && !p.cliente)).slice(0, 5).map(v => `Fiado sin nombre: ${v.data.migradoDe}`),
    ...(txs.some(t => t.status === 'pending_approval') ? [`Hay ${txs.filter(t => t.status === 'pending_approval').length} movimientos PENDIENTES de aprobar en Infiniity: apruébalos o recházalos antes de migrar.`] : []),
  ],
}
console.log(`
📋 INFORME
   Productos ${productos.length} · recetas ${recetas.length} · insumos ${insumosApp.length}
   Ventas ${ventas.length} (${cop(sumaVentas)} en toda la historia) · movimientos ${movimientos.length} · semanas cerradas ${cierres.length}
   SALDOS de arranque → Efectivo ${cop(saldos.efectivo)} · Nequi ${cop(saldos.nequi)} · Fiado ${cop(saldos.fiado)} (${Object.keys(fiados).length} personas) · Nómina por pagar ${cop(nominaPorPagar)}
   Préstamos al local pendientes: ${prestamos.map(p => `${p.nombre} ${cop(p.monto)}`).join(' · ') || 'ninguno'}
${informe.avisos.map(a => `   ⚠️ ${a}`).join('\n')}`)
const carpeta = join(__dirname, 'migracion-cafeteria')
mkdirSync(carpeta, { recursive: true })
const archivo = join(carpeta, `${informe.cuando.replace(/[:.]/g, '-')}.json`)
writeFileSync(archivo, JSON.stringify(informe, null, 2))
console.log(`   Informe guardado en ${archivo}`)

if (!APLICAR) { console.log('\n🔎 Modo prueba: no se escribió nada. Revisa el informe y corre con --aplicar.'); process.exit(0) }

// ─────────────── Escribir en Appetic ───────────────
const ref = dbApp.collection('locales').doc(SLUG)
if (!(await ref.get()).exists) { console.error(`✗ El local ${SLUG} no existe: corre primero node scripts/seed-all-in-mirador.mjs`); process.exit(1) }
const yaVentas = (await ref.collection('ventas').where('estado', '==', 'ok').limit(400).get()).docs.filter(d => !d.id.startsWith('inf-'))
if (yaVentas.length && !FORZAR) { console.error(`✗ El local ya tiene ${yaVentas.length}+ ventas propias de Appetic. Los saldos se pisarían. Usa --forzar solo si sabes lo que haces.`); process.exit(1) }

async function escribir(col, docs, merge = false) {
  for (let i = 0; i < docs.length; i += 400) {
    const b = dbApp.batch()
    for (const d of docs.slice(i, i + 400)) b.set(ref.collection(col).doc(d.id), d.data, { merge })
    await b.commit()
  }
  console.log(`   ✓ ${col}: ${docs.length}`)
}
console.log('\n✍️  Escribiendo en Appetic…')
await escribir('productos', productos)
await escribir('recetas', recetas)
await escribir('insumos', insumosApp)
await escribir('ventas', ventas)
await escribir('movimientos', movimientos)
await escribir('cierres', cierres)
await escribir('fiados', Object.entries(fiados).map(([id, f]) => ({ id, data: { ...f, ultimo: Date.now() } })))
await escribir('trabajadores', trabajadores, true)
if (semana) await ref.collection('horarios').doc('semana').set({ ...semana, actualizado: Timestamp.now(), por: { email: 'migracion', nombre: 'Migración' } })
await escribir('resumen', [...Object.entries(resumen).map(([id, data]) => ({ id, data })), { id: 'saldos', data: saldos }])
await ref.update(cambiosLocal)
console.log('\n✅ Migración aplicada. Revisa en el panel: Caja (saldos), Inventario (existencias), Cuentas › Socios (préstamos) y 🤝 Fiados.')
process.exit(0)
