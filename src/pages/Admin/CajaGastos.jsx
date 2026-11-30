import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { cop } from '../../utils/money'
import { ms } from '../../services/comandas'
import { motivoErrorCuentas } from '../../services/cuentas'
import { jornadaDe, etiquetaJornada, horaCorta } from '../../utils/jornada'
import { cuentasDe, cuentaEfectivo, emojiCuenta, cuentasParaPagar } from '../../utils/cuentasDinero'
import { primerNombre } from './CajaVentas'
import { conTope } from '../../utils/conTope'
import { avisarDemo } from '../../components/Demo/eventosDemo'
import { tiene } from '../../utils/plan'
import { inventarioDe, motivoErrorInventario } from '../../services/inventario'
import { UNIDADES, aBase, cantidadTxt } from '../../utils/inventario'

// 💸 GASTOS (Caja, guía «Cuentas del negocio» D9 + S13): concepto y valor, y de qué cuenta salió
// la plata (por defecto el efectivo). Lista por día como las ventas. Equivocarse se arregla
// eliminando con motivo (queda tachado, con quién y por qué); el cajero solo los de hoy.
const numero = t => Number(String(t).replace(/\D/g, '')) || 0

import { usaRentabilidad, destinoGasto } from '../../utils/rentabilidad'

export default function CajaGastos({ local, productos = [], cuentasApi, usuario, esAdmin, demo }) {
  // 💹 ¿Para qué producto? (guía «Cafetería en Appetic» D19 · F5): solo si el local lo prendió.
  const conDestino = usaRentabilidad(local)
  const [destino, setDestino] = useState('')
  const [repartir, setRepartir] = useState([])
  const productosOrden = useMemo(() => [...productos].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '')), [productos])
  // 📦 Compra de insumos (guía «Mejoras frente a Loggro» D7): el mismo gasto suma al inventario.
  const conInventario = tiene(local, 'inventario')
  const inv = useMemo(() => (conInventario ? inventarioDe(local.id, { demo }) : null), [conInventario, local.id, demo])
  const [insumos, setInsumos] = useState([])
  useEffect(() => inv?.escucharInsumos(l => setInsumos(l.filter(i => i.activo !== false)), () => {}), [inv])
  const [compra, setCompra] = useState(null) // { insumoId, cantidad }
  const insumoCompra = insumos.find(i => i.id === compra?.insumoId)
  const cantCompra = insumoCompra ? aBase(compra.cantidad, insumoCompra.unidad, !!UNIDADES[insumoCompra.unidad]?.grande) : 0
  const compraIncompleta = !!compra && !(insumoCompra && cantCompra > 0)
  const cuentas = cuentasDe(local)
  const cuentasSalida = cuentasParaPagar(local)   // sin el datáfono
  const [concepto, setConcepto] = useState('')
  const [valor, setValor] = useState('')
  const [cuenta, setCuenta] = useState(cuentaEfectivo(local).id)
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [lista, setLista] = useState(null)
  const [borrando, setBorrando] = useState(null)
  const [motivo, setMotivo] = useState('')
  const por = { email: (usuario?.email || '').toLowerCase(), nombre: usuario?.displayName || '' }
  useEffect(() => cuentasApi.escucharMovimientos(l => setLista(l), e => setError(motivoErrorCuentas(e)), { tipo: 'gasto', n: 60 }), [cuentasApi])

  const hoy = jornadaDe(Date.now(), local.horario)
  const totales = useMemo(() => {
    const t = {}
    for (const g of lista || []) if (g.estado === 'ok') t[g.jornada] = (t[g.jornada] || 0) + g.monto
    return t
  }, [lista])

  // Un id por gasto que se está anotando: dos toques o un reintento escriben el MISMO gasto.
  const idGasto = useRef(null)
  const ocupado = useRef(false)
  async function anotar(e) {
    e.preventDefault()
    if (!concepto.trim() || !numero(valor) || compraIncompleta || ocupado.current) return
    ocupado.current = true
    if (!idGasto.current) idGasto.current = cuentasApi.nuevoIdMovimiento()
    setEstado('guardando'); setError('')
    try {
      await conTope(cuentasApi.registrarMovimiento({ id: idGasto.current, tipo: 'gasto', concepto, monto: numero(valor), cuenta, ...(conDestino ? destinoGasto(destino, repartir, productos) : {}) }, por, local), 12000)
      if (compra && insumoCompra) {
        try { await conTope(inv.registrarCompra({ insumoId: insumoCompra.id, cantidad: cantCompra, monto: numero(valor), por, idMov: `compra-${idGasto.current}` }), 12000) }
        catch (err2) { setError(`El gasto quedó, pero no entró al inventario: ${motivoErrorInventario(err2)}`); return }
      }
      idGasto.current = null
      avisarDemo('gasto')
      setOk(`✓ ${concepto.trim()} · ${cop(numero(valor))}${compra && insumoCompra ? ` · +${cantidadTxt(cantCompra, insumoCompra.unidad)} de ${insumoCompra.nombre}` : ''}`)
      setTimeout(() => setOk(''), 3500)
      setConcepto(''); setValor(''); setCompra(null)
    } catch (err) { setError(motivoErrorCuentas(err)) } finally { ocupado.current = false; setEstado('') }
  }
  const [eliminando, setEliminando] = useState(false)
  async function eliminar() {
    if (!motivo.trim() || eliminando) return
    setEliminando(true)
    try { await conTope(cuentasApi.eliminarMovimiento(borrando, por, motivo), 12000); setBorrando(null); setMotivo('') }
    catch (err) { setError(motivoErrorCuentas(err)) } finally { setEliminando(false) }
  }

  return (
    <div className="pv-panel">
      <h2 className="pv-panel-titulo">💸 Gastos y compras</h2>
      <form className="pv-card pv-gasto" onSubmit={anotar}>
        <input className="pv-gasto-concepto" placeholder="¿En qué se gastó? Ej: Carne y pollo" maxLength={60} value={concepto} onChange={e => { idGasto.current = null; setConcepto(e.target.value) }} />
        <input className="pv-gasto-valor" inputMode="numeric" placeholder="$0" value={valor ? cop(numero(valor)) : ''} onChange={e => { idGasto.current = null; setValor(e.target.value) }} />
        {cuentas.length > 1 && (
          <div className="cb-cuentas pv-gasto-cuentas" role="radiogroup" aria-label="De dónde salió la plata">
            <small>Salió de</small>
            {cuentasSalida.map(c => (
              <button type="button" key={c.id} role="radio" aria-checked={cuenta === c.id} className={cuenta === c.id ? 'on' : ''} onClick={() => setCuenta(c.id)}>
                <span aria-hidden="true">{emojiCuenta(c)}</span>{c.nombre}
              </button>
            ))}
          </div>
        )}
        {conInventario && insumos.length > 0 && (
          <div className="pv-gasto-compra">
            <label className="inv-check"><input type="checkbox" checked={!!compra} onChange={e => { idGasto.current = null; setCompra(e.target.checked ? { insumoId: '', cantidad: '' } : null) }} /> 📦 Es compra de insumos (suma al inventario)</label>
            {compra && (
              <div className="pv-gasto-compra-campos">
                <select value={compra.insumoId} onChange={e => { idGasto.current = null; const i = insumos.find(x => x.id === e.target.value); setCompra(c => ({ ...c, insumoId: e.target.value })); if (i && !concepto.trim()) setConcepto(`Compra de ${i.nombre}`) }} aria-label="Qué se compró">
                  <option value="">¿Qué se compró?</option>
                  {insumos.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
                </select>
                <label><input inputMode="decimal" placeholder="Cantidad" value={compra.cantidad} onChange={e => { idGasto.current = null; setCompra(c => ({ ...c, cantidad: e.target.value })) }} aria-label="Cantidad comprada" /><small>{insumoCompra ? (UNIDADES[insumoCompra.unidad]?.grande || 'und') : ''}</small></label>
              </div>
            )}
          </div>
        )}
        {conDestino && (
          <div className="pv-gasto-compra">
            <select value={destino} onChange={e => { idGasto.current = null; setDestino(e.target.value) }} aria-label="Para qué producto es">
              <option value="">💹 ¿Para qué producto? (sin asignar)</option>
              <option value="varios">Varios (gas, hielo, aseo…)</option>
              <option value="__repartir">Repartir entre varios productos</option>
              {productosOrden.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
            {destino === '__repartir' && (
              <div className="pv-gasto-repartir">
                {productosOrden.map(p => (
                  <label key={p.id} className="inv-check"><input type="checkbox" checked={repartir.includes(p.id)}
                    onChange={e => { idGasto.current = null; setRepartir(r => e.target.checked ? [...r, p.id] : r.filter(x => x !== p.id)) }} /> {p.nombre}</label>
                ))}
                {repartir.length > 0 && numero(valor) > 0 && <small>{cop(Math.floor(numero(valor) / repartir.length))} a cada uno</small>}
              </div>
            )}
          </div>
        )}
        <button className="pv-cobrar" disabled={!concepto.trim() || !numero(valor) || compraIncompleta || (conDestino && destino === '__repartir' && !repartir.length) || estado === 'guardando'}>
          {estado === 'guardando' ? 'Anotando…' : `Anotar gasto${numero(valor) ? ` · ${cop(numero(valor))}` : ''}`}
        </button>
        {ok && <p className="pv-ok" role="status">{ok}</p>}
        {error && <p className="pv-error" role="alert">⚠️ {error}</p>}
      </form>

      <div className="pv-card pv-ventas">
        {lista === null ? <p className="pv-vacio">Cargando…</p>
          : !lista.length ? <p className="pv-vacio">Todavía no hay gastos anotados.</p>
            : lista.map((g, i, arr) => (
              <Fragment key={g.id}>
                {(i === 0 || arr[i - 1].jornada !== g.jornada) && <div className="pv-dia"><span>{etiquetaJornada(g.jornada, hoy)}</span><b>{cop(totales[g.jornada] || 0)}</b></div>}
                <div className={`pv-venta pv-gasto-fila${g.estado !== 'ok' ? ' eliminada' : ''}`}>
                  <span className="pv-venta-hora">{horaCorta(ms(g.en))}</span>
                  <span className="pv-venta-info">
                    <b>{g.concepto || 'Gasto'}</b>
                    <small>
                      {g.estado !== 'ok'
                        ? `Eliminado por ${primerNombre(g.eliminado?.por)} · ${g.eliminado?.motivo || ''}`
                        : `${primerNombre(g.por)} · ${emojiCuenta(cuentas.find(c => c.id === g.cuenta))} ${cuentas.find(c => c.id === g.cuenta)?.nombre || ''}`}
                    </small>
                  </span>
                  <span className="pv-venta-total">− {cop(g.monto)}</span>
                  {g.estado === 'ok' && (esAdmin || g.jornada === hoy) && (
                    <button type="button" className="pv-x-mini" aria-label={`Eliminar ${g.concepto}`} onClick={() => { setBorrando(g); setMotivo('') }}>🗑</button>
                  )}
                </div>
              </Fragment>
            ))}
      </div>

      {borrando && (
        <div className="pv-hoja-fondo centro" onClick={() => setBorrando(null)}>
          <div className="pv-hoja pv-detalle" role="dialog" aria-modal="true" aria-label="Eliminar gasto" onClick={e => e.stopPropagation()}>
            <button type="button" className="pv-hoja-x" aria-label="Cerrar" onClick={() => setBorrando(null)}>✕</button>
            <h2>Eliminar gasto</h2>
            <p className="pv-nota">{borrando.concepto} · {cop(borrando.monto)}. La plata vuelve a su cuenta y queda tachado con tu nombre.</p>
            <textarea className="pv-motivo" autoFocus maxLength={140} placeholder="¿Por qué se elimina? (obligatorio)" value={motivo} onChange={e => setMotivo(e.target.value)} />
            <div className="pv-eliminar-acc">
              <button type="button" className="pv-link" onClick={() => setBorrando(null)}>Volver</button>
              <button type="button" className="pv-peligro" disabled={!motivo.trim() || eliminando} onClick={eliminar}>{eliminando ? 'Eliminando…' : 'Sí, eliminar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
