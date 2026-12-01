import { useEffect, useMemo, useRef, useState } from 'react'
import { cop } from '../../utils/money'
import { motivoErrorCuentas } from '../../services/cuentas'
import { inventarioDe, motivoErrorInventario } from '../../services/inventario'
import { subirFactura } from '../../services/storage'
import { cuentaEfectivo, emojiCuenta, cuentasParaPagar } from '../../utils/cuentasDinero'
import { UNIDADES, cantidadTxt } from '../../utils/inventario'
import { conTope } from '../../utils/conTope'
import {
  presentacionesDe, textoPresentacion, cantidadBase, presentacionNueva, promptFactura, leerRespuestaGemini,
  emparejar, proveedorDe, cuadre, repartirDiferencia, lineasParaGuardar,
} from '../../utils/compras'

// 🧺 COMPRA DE INSUMOS (guía «Registrar gasto» D2, D3, D6–D12): ¿tienes factura?
//   Sí → la foto (se guarda, D7) → «Leer con Gemini»: se copia el prompt y se abre Gemini → se pega
//        lo que respondió → REVISIÓN.
//   No → REVISIÓN con una línea vacía, a mano.
// La REVISIÓN (D10) es la misma para los dos: proveedor, líneas (insumo, presentación, cuántas, valor,
// producto), el total contra la suma (D12) y de qué cuenta sale. Al registrar: crea los insumos y el
// proveedor nuevos (D8, S10), guarda la foto, anota UN gasto con sus líneas (S8) y sube el inventario.
const numero = t => Number(String(t).replace(/\D/g, '')) || 0
const decimal = t => Number(String(t).replace(',', '.').replace(/[^\d.]/g, '')) || 0
const lineaVacia = () => ({ k: Math.random().toString(36).slice(2), insumoId: '', nombre: '', unidad: 'unidad', nuevo: false, presentacionId: 'base', presentacion: { nombre: 'und', cantidad: 1 }, cuantas: '1', valor: '', destino: '' })
const GEMINI = 'https://gemini.google.com/app'

export default function CompraInsumos({ local, productos = [], cuentasApi, usuario, esAdmin, demo, conDestino, onListo, onVolver }) {
  const inv = useMemo(() => inventarioDe(local.id, { demo }), [local.id, demo])
  const [insumos, setInsumos] = useState([])
  const [proveedores, setProveedores] = useState([])
  useEffect(() => inv.escucharInsumos(l => setInsumos(l.filter(i => i.activo !== false)), () => {}), [inv])
  // Recetas: para marcar solos los productos que llevan ese insumo al repartir una compra.
  const [recetas, setRecetas] = useState({})
  useEffect(() => (conDestino ? inv.escucharRecetas(setRecetas, () => {}) : undefined), [inv, conDestino])
  const conInsumo = insumoId => productos.filter(p => (recetas[p.id]?.items || []).some(x => x.insumoId === insumoId)).map(p => p.id)
  useEffect(() => (esAdmin ? inv.escucharProveedores(setProveedores, () => {}) : undefined), [inv, esAdmin])
  const productosOrden = useMemo(() => [...productos].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '')), [productos])

  const [paso, setPaso] = useState('factura')   // factura · foto · revision
  const [foto, setFoto] = useState(null)        // { file, url }
  const [pegado, setPegado] = useState('')
  const [abrioGemini, setAbrioGemini] = useState(false)
  const [lineas, setLineas] = useState([])
  const [prov, setProv] = useState({ nombre: '', nit: '', telefono: '' })
  const [total, setTotal] = useState('')
  const [notas, setNotas] = useState('')
  const [cuenta, setCuenta] = useState(cuentaEfectivo(local).id)
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const idGasto = useRef(null)
  const por = { email: (usuario?.email || '').toLowerCase(), nombre: usuario?.displayName || '' }

  // ── Foto y Gemini ──
  function elegirFoto(e) {
    const f = e.target.files?.[0]; e.target.value = ''
    if (f) setFoto({ file: f, url: URL.createObjectURL(f) })
  }
  async function leerConGemini() {
    const prompt = promptFactura({ local, insumos, proveedores })
    try { await navigator.clipboard?.writeText(prompt) } catch { /* el respaldo de abajo */ }
    window.open(GEMINI, '_blank', 'noopener')
    setAbrioGemini(true)
  }
  function usarRespuesta() {
    setError('')
    try {
      const r = leerRespuestaGemini(pegado)
      setLineas(emparejar(r.lineas, insumos).map(l => {
        // La presentación: una de las que ya tiene (o kg/L/und) si coincide lo que trae; si no, «nueva».
        const pid = l.presentacionId || presentacionesDe(insumos.find(i => i.id === l.insumoId) || { unidad: l.unidad }).find(p => p.cantidad === l.presentacion.cantidad)?.id || 'nueva'
        return { ...lineaVacia(), ...l, k: Math.random().toString(36).slice(2), cuantas: String(l.cuantas), valor: String(l.valor), presentacionId: pid }
      }))
      const p = proveedorDe(r.proveedor, proveedores)
      setProv(p ? { id: p.id, nombre: p.nombre, nit: r.proveedor.nit || p.nit || '', telefono: r.proveedor.telefono || p.telefono || '' } : r.proveedor)
      setTotal(r.total ? String(r.total) : '')
      setNotas(r.notas)
      setPaso('revision')
    } catch (e) { setError(e.message) }
  }
  function aMano() { setLineas([lineaVacia()]); setPaso('revision') }

  // ── Revisión ──
  const cambiar = (k, c) => { idGasto.current = null; setLineas(l => l.map(x => (x.k === k ? { ...x, ...c } : x))) }
  function elegirInsumo(k, id) {
    if (id === '__nuevo') return cambiar(k, { insumoId: '', nuevo: true, nombre: '', presentacionId: 'base', presentacion: { nombre: 'und', cantidad: 1 } })
    const i = insumos.find(x => x.id === id)
    const p = presentacionesDe(i)[0]
    cambiar(k, { insumoId: id, nuevo: false, nombre: i?.nombre || '', unidad: i?.unidad || 'unidad', presentacionId: p.id, presentacion: { nombre: p.nombre, cantidad: p.cantidad } })
  }
  function elegirPresentacion(k, l, id) {
    if (id === 'nueva') return cambiar(k, { presentacionId: 'nueva', presentacion: { nombre: '', cantidad: '' } })
    const i = insumos.find(x => x.id === l.insumoId)
    const p = presentacionesDe(i || { unidad: l.unidad }).find(x => x.id === id)
    if (p) cambiar(k, { presentacionId: id, presentacion: { nombre: p.nombre, cantidad: p.cantidad } })
  }
  const listas = lineas.map(l => ({ ...l, valor: numero(l.valor), presentacion: { nombre: l.presentacion.nombre, cantidad: decimal(l.presentacion.cantidad) || 1 } }))
  const { suma, diferencia } = cuadre(listas, numero(total))
  const totalFinal = numero(total) || suma
  const faltan = lineas.some(l => (!l.insumoId && !String(l.nombre).trim()) || !(decimal(l.cuantas) > 0) || !(numero(l.valor) > 0)
    || (l.presentacionId === 'nueva' && (!String(l.presentacion.nombre).trim() || !(decimal(l.presentacion.cantidad) > 0))))
  const hayNuevos = lineas.some(l => !l.insumoId)
  const nuevosSinPermiso = hayNuevos && !esAdmin
  const descuadre = numero(total) > 0 && diferencia !== 0
  const listo = lineas.length > 0 && !faltan && !descuadre && !nuevosSinPermiso && estado !== 'guardando'

  async function registrar() {
    if (!listo) return
    setEstado('guardando'); setError('')
    if (!idGasto.current) idGasto.current = cuentasApi.nuevoIdMovimiento()
    const gastoId = idGasto.current
    try {
      // 1) Insumos nuevos (D8) y presentaciones nuevas de los que ya existen.
      const finales = []
      for (const l of listas) {
        let insumoId = l.insumoId
        const pres = l.presentacionId === 'nueva' || l.nuevo ? presentacionNueva(insumos.find(i => i.id === insumoId), l.presentacion.nombre, l.presentacion.cantidad) : null
        if (!insumoId) {
          insumoId = await conTope(inv.guardarInsumo({ idNuevo: inv.nuevoId('insumos'), nombre: l.nombre.trim(), unidad: l.unidad, minimo: 0, ...(pres ? { presentaciones: [pres] } : {}) }), 12000)
        } else if (pres) {
          const i = insumos.find(x => x.id === insumoId)
          await conTope(inv.agregarPresentaciones(insumoId, [...(i?.presentaciones || []), pres]), 12000)
        }
        const d = l.destino === '__repartir' && (l.repartir || []).length
          ? { destinos: l.repartir.map(id => ({ id, nombre: productos.find(p => p.id === id)?.nombre || '' })) }
          : l.destino && l.destino !== 'varios' && l.destino !== '__repartir' ? { destino: l.destino, destinoNombre: productos.find(p => p.id === l.destino)?.nombre || '' } : l.destino === 'varios' ? { destino: 'varios' } : {}
        finales.push({ ...l, insumoId, nombre: l.nombre.trim() || insumos.find(i => i.id === insumoId)?.nombre || '', ...d })
      }
      // 2) Proveedor (S10): nuevo o actualizado con los insumos que trae.
      let proveedorId = prov.id || '', proveedorNombre = String(prov.nombre || '').trim()
      if (esAdmin && proveedorNombre) {
        const ya = proveedores.find(p => p.id === prov.id) || proveedorDe(prov, proveedores)
        const insumosProv = [...new Set([...(ya?.insumos || []), ...finales.map(f => f.insumoId)])]
        proveedorId = await conTope(inv.guardarProveedor({
          ...(ya ? { id: ya.id } : { idNuevo: inv.nuevoId('proveedores') }),
          nombre: ya?.nombre || proveedorNombre, whatsapp: ya?.whatsapp || prov.telefono || '', insumos: insumosProv,
          nit: prov.nit || ya?.nit || '', telefono: prov.telefono || ya?.telefono || '',
        }), 12000)
        proveedorNombre = ya?.nombre || proveedorNombre
      }
      // 3) La foto de la factura (D7).
      let factura = ''
      if (foto?.file) factura = demo ? foto.url : await conTope(subirFactura(local.id, gastoId, foto.file), 30000)
      // 4) UN gasto con sus líneas (S8).
      const guardadas = lineasParaGuardar(finales)
      await conTope(cuentasApi.registrarMovimiento({
        id: gastoId, tipo: 'gasto', clase: 'insumos', cuenta, monto: totalFinal,
        concepto: `Compra${proveedorNombre ? ` · ${proveedorNombre}` : ''}: ${guardadas.map(g => g.nombre).slice(0, 3).join(', ')}${guardadas.length > 3 ? '…' : ''}`.slice(0, 60),
        lineas: guardadas, ...(proveedorId ? { proveedorId, proveedorNombre } : proveedorNombre ? { proveedorNombre } : {}), ...(factura ? { factura } : {}),
      }, por, local), 15000)
      // 5) El inventario, línea por línea (id fijo: un reintento no suma dos veces).
      const fallas = []
      for (const [k, g] of guardadas.entries()) {
        try { await conTope(inv.registrarCompra({ insumoId: g.insumoId, cantidad: g.cantidad, monto: g.valor, por, idMov: `compra-${gastoId}-${k}` }), 12000) }
        catch (e) { fallas.push(`${g.nombre}: ${motivoErrorInventario(e)}`) }
      }
      idGasto.current = null
      onListo(fallas.length
        ? `⚠️ El gasto quedó, pero no entró al inventario: ${fallas.join(' · ')}`
        : `✓ Compra de ${cop(totalFinal)} · ${guardadas.length} ${guardadas.length === 1 ? 'producto' : 'productos'} al inventario`)
    } catch (e) { setError(motivoErrorCuentas(e)); setEstado('') }
  }

  // ─────────────── Pantallas ───────────────
  if (paso === 'factura') return (
    <div className="pv-card cg">
      <button type="button" className="pv-link cg-volver" onClick={onVolver}>‹ Cambiar</button>
      <h3>🧺 Compra de insumos</h3>
      <p className="cg-pregunta">¿Tienes la factura?</p>
      <div className="cg-opciones">
        <button type="button" onClick={() => setPaso('foto')}><span aria-hidden="true">📷</span><b>Sí, tengo factura</b><small>Le tomas foto y Gemini la lee por ti</small></button>
        <button type="button" onClick={aMano}><span aria-hidden="true">✍️</span><b>No tengo factura</b><small>Anotas lo que compraste, uno por uno</small></button>
      </div>
    </div>
  )

  if (paso === 'foto') return (
    <div className="pv-card cg">
      <button type="button" className="pv-link cg-volver" onClick={() => setPaso('factura')}>‹ Volver</button>
      <h3>📷 La factura</h3>
      <ol className="cg-pasos">
        <li className={foto ? 'hecho' : ''}>
          <b>Tómale foto a la factura</b>
          <label className="pv-mandar cg-foto-btn">{foto ? '📷 Cambiar foto' : '📷 Tomar o subir foto'}<input type="file" accept="image/*" capture="environment" hidden onChange={elegirFoto} /></label>
          {foto && <img className="cg-foto" src={foto.url} alt="Factura" />}
        </li>
        <li className={abrioGemini ? 'hecho' : ''}>
          <b>Pásala por Gemini</b>
          <button type="button" className="pv-mandar" disabled={!foto} onClick={leerConGemini}>✨ Copiar instrucciones y abrir Gemini</button>
          {abrioGemini && <small>En Gemini: <b>pega</b> (ya está copiado), <b>adjunta la misma foto</b> con el ＋ y envía. Cuando responda, toca <b>copiar</b> en su respuesta.</small>}
          {abrioGemini && <button type="button" className="pv-link" onClick={async () => { try { await navigator.clipboard.writeText(promptFactura({ local, insumos, proveedores })) } catch { /* nada */ } }}>📋 Copiar las instrucciones otra vez</button>}
        </li>
        <li>
          <b>Pega aquí lo que respondió Gemini</b>
          <textarea className="cg-pegar" rows={5} value={pegado} onChange={e => { setPegado(e.target.value); setError('') }} placeholder="APPETIC-FACTURA { … }" />
          <button type="button" className="pv-cobrar" disabled={!pegado.trim()} onClick={usarRespuesta}>Leer la factura</button>
        </li>
      </ol>
      {error && <p className="pv-error" role="alert">⚠️ {error}</p>}
      <button type="button" className="pv-link" onClick={aMano}>Prefiero anotarla a mano</button>
    </div>
  )

  // Revisión
  return (
    <div className="pv-card cg">
      <button type="button" className="pv-link cg-volver" onClick={() => setPaso(foto ? 'foto' : 'factura')}>‹ Volver</button>
      <h3>🧾 Revisa la compra</h3>
      {notas && <p className="cb-aviso">Gemini dice: {notas}</p>}
      {foto && <a className="cg-ver-foto" href={foto.url} target="_blank" rel="noreferrer">📎 Ver la factura</a>}

      {esAdmin && (
        <div className="cg-prov">
          <label className="cb-campo"><span>Proveedor {prov.id ? '' : prov.nombre ? <em className="cg-nuevo">nuevo</em> : <em>(opcional)</em>}</span>
            <input list="cg-proveedores" value={prov.nombre} maxLength={60} placeholder="¿A quién le compraste?" onChange={e => { const p = proveedores.find(x => x.nombre === e.target.value); setProv(p ? { id: p.id, nombre: p.nombre, nit: p.nit || '', telefono: p.telefono || '' } : { ...prov, id: '', nombre: e.target.value }) }} />
            <datalist id="cg-proveedores">{proveedores.map(p => <option key={p.id} value={p.nombre} />)}</datalist>
          </label>
          {prov.nombre && !prov.id && (
            <div className="cg-dos">
              <label className="cb-campo"><span>NIT</span><input value={prov.nit} onChange={e => setProv(p => ({ ...p, nit: e.target.value }))} /></label>
              <label className="cb-campo"><span>Teléfono</span><input inputMode="tel" value={prov.telefono} onChange={e => setProv(p => ({ ...p, telefono: e.target.value }))} /></label>
            </div>
          )}
        </div>
      )}

      <ul className="cg-lineas">
        {lineas.map((l, n) => {
          const ins = insumos.find(i => i.id === l.insumoId)
          const pres = presentacionesDe(ins || { unidad: l.unidad })
          const base = cantidadBase(decimal(l.cuantas), { cantidad: decimal(l.presentacion.cantidad) || 1 })
          return (
            <li key={l.k} className="cg-linea">
              <div className="cg-linea-cab">
                <span className="cg-n">{n + 1}</span>
                <select value={l.insumoId || (l.nuevo || l.nombre ? '__nuevo' : '')} onChange={e => elegirInsumo(l.k, e.target.value)} aria-label="Qué compraste">
                  <option value="" disabled>¿Qué compraste?</option>
                  {insumos.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
                  {esAdmin && <option value="__nuevo">＋ Insumo nuevo…</option>}
                </select>
                {lineas.length > 1 && <button type="button" className="pv-x-mini" aria-label="Quitar línea" onClick={() => setLineas(x => x.filter(y => y.k !== l.k))}>✕</button>}
              </div>
              {!l.insumoId && (
                <div className="cg-nuevo-ins">
                  <em className="cg-nuevo">nuevo</em>
                  <input placeholder="Nombre del insumo" maxLength={50} value={l.nombre} onChange={e => cambiar(l.k, { nombre: e.target.value })} />
                  <select value={l.unidad} onChange={e => cambiar(l.k, { unidad: e.target.value, presentacionId: 'base', presentacion: { nombre: UNIDADES[e.target.value].corta, cantidad: 1 } })} aria-label="Cómo se mide">
                    {Object.values(UNIDADES).map(u => <option key={u.id} value={u.id}>{u.grande ? `${u.grande} / ${u.corta}` : 'Unidades'}</option>)}
                  </select>
                </div>
              )}
              <div className="cg-cant">
                <input inputMode="decimal" value={l.cuantas} onChange={e => cambiar(l.k, { cuantas: e.target.value })} aria-label="Cuántas" />
                <select value={l.presentacionId} onChange={e => elegirPresentacion(l.k, l, e.target.value)} aria-label="Presentación">
                  {pres.map(p => <option key={p.id} value={p.id}>{textoPresentacion(p, l.unidad)}</option>)}
                  <option value="nueva">{l.presentacionId === 'nueva' && l.presentacion.nombre ? `${l.presentacion.nombre} (nueva)` : '＋ Otra presentación…'}</option>
                </select>
                <input className="cg-valor" inputMode="numeric" placeholder="$ valor" value={l.valor ? cop(numero(l.valor)) : ''} onChange={e => cambiar(l.k, { valor: e.target.value })} aria-label="Valor de la línea" />
              </div>
              {l.presentacionId === 'nueva' && (
                <div className="cg-pres">
                  <input placeholder="Caja, Paquete, Bolsa…" maxLength={30} value={l.presentacion.nombre} onChange={e => cambiar(l.k, { presentacion: { ...l.presentacion, nombre: e.target.value } })} />
                  <span>de</span>
                  <input inputMode="decimal" placeholder="24" value={l.presentacion.cantidad} onChange={e => cambiar(l.k, { presentacion: { ...l.presentacion, cantidad: e.target.value } })} />
                  <span>{UNIDADES[l.unidad]?.corta}</span>
                </div>
              )}
              <small className="cg-resumen">{base > 0 ? `Entran ${cantidadTxt(base, l.unidad)}` : ''}{base > 0 && numero(l.valor) ? ` · ${cop(Math.round(numero(l.valor) / base * (UNIDADES[l.unidad]?.grande ? UNIDADES[l.unidad].factor : 1)))} / ${UNIDADES[l.unidad]?.grande || 'und'}` : ''}</small>
              {conDestino && (
                <>
                  <select className="cg-destino" value={l.destino} aria-label="Para qué producto es"
                    onChange={e => cambiar(l.k, { destino: e.target.value, ...(e.target.value === '__repartir' && !(l.repartir || []).length ? { repartir: conInsumo(l.insumoId) } : {}) })}>
                    <option value="">💹 ¿Para qué producto? (sin asignar)</option>
                    <option value="__repartir">Para varios productos (según lo que gasta cada uno)</option>
                    <option value="varios">Varios (gas, hielo, aseo…)</option>
                    {productosOrden.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                  {l.destino === '__repartir' && (
                    <div className="cg-repartir">
                      <small>{(l.repartir || []).length ? `Se reparte entre ${(l.repartir || []).length} según lo que cada uno gasta de ${l.nombre || 'este insumo'} (sus recetas × lo vendido).` : 'Marca los productos que usan este insumo.'}</small>
                      <div className="cg-repartir-lista">
                        {productosOrden.map(p => {
                          const on = (l.repartir || []).includes(p.id)
                          return (
                            <label key={p.id} className={`cg-chip${on ? ' on' : ''}`}>
                              <input type="checkbox" checked={on} onChange={e => cambiar(l.k, { repartir: e.target.checked ? [...(l.repartir || []), p.id] : (l.repartir || []).filter(x => x !== p.id) })} />
                              {p.nombre}
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </li>
          )
        })}
      </ul>
      <button type="button" className="pv-link" onClick={() => setLineas(l => [...l, lineaVacia()])}>＋ Agregar otra cosa</button>

      <div className="cg-totales">
        <label className="cb-campo"><span>Total de la factura</span><input inputMode="numeric" placeholder={cop(suma)} value={total ? cop(numero(total)) : ''} onChange={e => setTotal(e.target.value)} /></label>
        <span>Suma de lo anotado: <b>{cop(suma)}</b></span>
      </div>
      {descuadre && (
        <div className="cg-descuadre" role="alert">
          <p>La factura dice <b>{cop(numero(total))}</b> y lo anotado suma <b>{cop(suma)}</b> ({diferencia > 0 ? 'faltan' : 'sobran'} {cop(Math.abs(diferencia))}). ¿Qué hacemos?</p>
          <button type="button" className="pv-mandar" onClick={() => setLineas(l => repartirDiferencia(l.map(x => ({ ...x, valor: numero(x.valor) })), diferencia).map(x => ({ ...x, valor: String(x.valor) })))}>Repartirla entre los productos</button>
          <button type="button" className="pv-mandar" onClick={() => setTotal(String(suma))}>El total es {cop(suma)}</button>
          <span className="pv-nota">O corrige los valores de arriba.</span>
        </div>
      )}

      <div className="cb-cuentas pv-gasto-cuentas" role="radiogroup" aria-label="De dónde salió la plata">
        <small>Salió de</small>
        {cuentasParaPagar(local).map(c => (
          <button type="button" key={c.id} role="radio" aria-checked={cuenta === c.id} className={cuenta === c.id ? 'on' : ''} onClick={() => setCuenta(c.id)}>
            <span aria-hidden="true">{emojiCuenta(c)}</span>{c.nombre}
          </button>
        ))}
      </div>
      {nuevosSinPermiso && <p className="cb-aviso">Hay insumos nuevos: solo el dueño puede crearlos. Elige uno que ya exista o pídele al dueño.</p>}
      {error && <p className="pv-error" role="alert">⚠️ {error}</p>}
      <button type="button" className="pv-cobrar" disabled={!listo} onClick={registrar}>
        {estado === 'guardando' ? 'Registrando…' : faltan ? 'Completa cada línea' : descuadre ? 'Resuelve la diferencia del total' : `Registrar compra · ${cop(totalFinal)}`}
      </button>
    </div>
  )
}
