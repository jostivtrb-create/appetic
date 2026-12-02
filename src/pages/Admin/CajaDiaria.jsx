import { useRef, useState } from 'react'
import { cop } from '../../utils/money'
import { cuentasDe, emojiCuenta } from '../../utils/cuentasDinero'
import { baseDe, efectivoDe, reporteCierre } from '../../utils/cajaDiaria'
import { motivoErrorCaja } from '../../services/cajaDiaria'
import { urlWhatsApp } from '../../utils/whatsapp'
import { conTope } from '../../utils/conTope'

// 🔐 ABRIR Y CERRAR CAJA en la Caja (guía «Abrir y cerrar caja»).
const numero = t => Number(String(t).replace(/\D/g, '')) || 0
const nuevoId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
const Dif = ({ v }) => <b className={`dc-dif ${!v ? 'ok' : v > 0 ? 'sobra' : 'falta'}`}>{!v ? 'Cuadra ✓' : v > 0 ? `Sobran ${cop(v)}` : `Faltan ${cop(-v)}`}</b>

// La caja cerrada: el aviso grande en Vender, con el botón para abrir (D6).
export function CajaCerradaAviso({ local, onAbrir }) {
  return (
    <div className="dc-cerrada">
      <span aria-hidden="true">🔐</span>
      <b>La caja está cerrada</b>
      <p>Para cobrar, primero ábrela contando el efectivo con que empiezas (la base es {cop(baseDe(local))}). Los pedidos sí siguen entrando.</p>
      <button type="button" className="pv-cobrar" onClick={onAbrir}>Abrir caja</button>
    </div>
  )
}

export function AbrirCaja({ local, api, onCerrar }) {
  const [contado, setContado] = useState(String(baseDe(local)))
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const [res, setRes] = useState(null)
  const id = useRef(nuevoId())
  async function abrir() {
    if (estado) return
    setEstado('guardando'); setError('')
    try { setRes(await conTope(api.abrir({ id: id.current, contado: numero(contado) }), 20000)) }
    catch (e) { setError(motivoErrorCaja(e)) } finally { setEstado('') }
  }
  return (
    <div className="pv-hoja-fondo centro" onClick={() => onCerrar()}>
      <div className="pv-hoja dc-hoja" role="dialog" aria-modal="true" aria-label="Abrir caja" onClick={e => e.stopPropagation()}>
        <button type="button" className="pv-hoja-x" aria-label="Cerrar" onClick={() => onCerrar()}>✕</button>
        <h2>🔓 Abrir caja</h2>
        {!res ? (
          <>
            <p className="pv-nota">Cuenta el efectivo con que empiezas el día. Debería ser la base: <b>{cop(baseDe(local))}</b>.</p>
            <label className="cb-campo"><span>💵 ¿Cuánto efectivo hay?</span><input inputMode="numeric" autoFocus value={contado ? cop(numero(contado)) : ''} onChange={e => setContado(e.target.value)} /></label>
            {error && <p className="cb-error" role="alert">⚠️ {error}</p>}
            <button type="button" className="pv-cobrar" disabled={!!estado} onClick={abrir}>{estado ? 'Abriendo…' : `Abrir con ${cop(numero(contado))}`}</button>
          </>
        ) : (
          <>
            <p className="dc-listo">✓ Caja abierta con {cop(res.contado)}</p>
            {res.diferencia != null && <div className="dc-fila"><span>Debía haber {cop(res.esperado)}</span><Dif v={res.diferencia} /></div>}
            {res.diferencia ? <p className="pv-nota">La caja quedó ajustada a lo que contaste.</p> : null}
            <button type="button" className="pv-cobrar" onClick={() => onCerrar()}>Empezar a vender</button>
          </>
        )}
      </div>
    </div>
  )
}

// «Debe haber» (pedido de Camilo, 2-dic-2026): quien puede ver los saldos ve, ANTES de contar, cuánto
// debería haber en cada cuenta y cuánto le deberían entregar; el cierre deja la caja en lo contado, así
// que esta es la última vez que se ve lo esperado junto a lo real. Sin permiso de saldos, se cuenta a ciegas.
export function CerrarCaja({ local, api, dia, usuario, onCerrar, saldos = null }) {
  const cuentas = cuentasDe(local).filter(c => c.tipo !== 'datafono')
  const ef = efectivoDe(local)
  const [valores, setValores] = useState({})
  const personas = (local.socios?.personas || []).map(p => p.nombre).filter(Boolean)
  const [entregadoA, setEntregadoA] = useState(personas[0] || '')
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const [res, setRes] = useState(null)
  const id = useRef(nuevoId())
  const falta = cuentas.some(c => valores[c.id] == null || valores[c.id] === '')
  const efContado = numero(valores[ef.id])
  const entrega = Math.max(0, efContado - baseDe(local))
  const debe = c => (saldos ? Math.round(Number(saldos[c.id]) || 0) : null)
  const entregaEsperada = saldos ? Math.max(0, (debe(ef) || 0) - baseDe(local)) : null

  async function cerrar() {
    if (falta || estado) return
    setEstado('guardando'); setError('')
    try {
      const contados = Object.fromEntries(cuentas.map(c => [c.id, numero(valores[c.id])]))
      setRes(await conTope(api.cerrar({ id: id.current, contados, entregadoA }), 20000))
    } catch (e) { setError(motivoErrorCaja(e)) } finally { setEstado('') }
  }
  const reporte = res ? reporteCierre({ local, dia, turno: { jornada: dia?.jornada, cerrada: { ...res, entregadoA, por: { nombre: usuario?.displayName || usuario?.email || '' } } } }) : ''

  return (
    <div className="pv-hoja-fondo centro" onClick={() => onCerrar()}>
      <div className="pv-hoja dc-hoja" role="dialog" aria-modal="true" aria-label="Cerrar caja" onClick={e => e.stopPropagation()}>
        <button type="button" className="pv-hoja-x" aria-label="Cerrar" onClick={() => onCerrar()}>✕</button>
        <h2>🔒 Cerrar caja</h2>
        {!res ? (
          <>
            <div className="dc-hoy">
              <div><small>Vendido hoy</small><b>{cop(dia?.ventas || 0)}</b></div>
              {cuentas.map(c => <div key={c.id}><small>{c.nombre}</small><b>{cop(dia?.porCuenta?.[c.id] || 0)}</b></div>)}
              {dia?.porCuenta?.fiado ? <div><small>🤝 Fiado</small><b>{cop(dia.porCuenta.fiado)}</b></div> : null}
            </div>
            {saldos && (
              <div className="dc-debe">
                <b>📋 Debe haber</b>
                {cuentas.map(c => <div key={c.id} className="dc-fila"><span>{emojiCuenta(c)} {c.nombre}</span><b>{cop(debe(c))}</b></div>)}
                {entregaEsperada > 0 && <div className="dc-fila"><span>📤 Te deberían entregar (sobre la base de {cop(baseDe(local))})</span><b>{cop(entregaEsperada)}</b></div>}
              </div>
            )}
            {cuentas.map(c => (
              <label key={c.id} className="cb-campo"><span>{emojiCuenta(c)} {c.tipo === 'efectivo' ? '¿Cuánto efectivo hay? (cuéntalo)' : `¿Qué dice la app de ${c.nombre}?`}</span>
                <input inputMode="numeric" placeholder="$0" value={valores[c.id] ? cop(numero(valores[c.id])) : valores[c.id] === '0' ? '$0' : ''} onChange={e => setValores(v => ({ ...v, [c.id]: e.target.value.replace(/\D/g, '') }))} />
                {saldos && valores[c.id] != null && valores[c.id] !== '' && <small className="dc-vivo">Debe haber {cop(debe(c))} · <Dif v={numero(valores[c.id]) - debe(c)} /></small>}
              </label>
            ))}
            {entrega > 0 && (
              <div className="dc-entrega">
                <p>Quedan <b>{cop(baseDe(local))}</b> de base para mañana y se entregan <b>{cop(entrega)}</b>.</p>
                <label className="cb-campo"><span>¿A quién se le entrega?</span>
                  <input list="dc-personas" value={entregadoA} maxLength={40} placeholder="Nombre" onChange={e => setEntregadoA(e.target.value)} />
                  <datalist id="dc-personas">{personas.map(n => <option key={n} value={n} />)}</datalist>
                </label>
              </div>
            )}
            {error && <p className="cb-error" role="alert">⚠️ {error}</p>}
            <button type="button" className="pv-cobrar" disabled={falta || !!estado} onClick={cerrar}>{estado ? 'Cerrando…' : falta ? 'Escribe cuánto hay en cada una' : 'Cerrar caja'}</button>
          </>
        ) : (
          <>
            <p className="dc-listo">✓ Caja cerrada</p>
            {(res.cuentas || []).map(c => (
              <div key={c.id} className="dc-fila"><span>{c.nombre}: {cop(c.contado)}{c.esperado != null ? <small> · debía haber {cop(c.esperado)}</small> : null}</span>{c.diferencia != null && <Dif v={c.diferencia} />}</div>
            ))}
            {res.entregado > 0 && <div className="dc-fila"><span>📤 Entregado{entregadoA ? ` a ${entregadoA}` : ''}</span><b>{cop(res.entregado)}</b></div>}
            <div className="dc-fila"><span>💰 Base para mañana</span><b>{cop(res.quedaEnCaja)}</b></div>
            <a className="pv-cobrar dc-wa" href={urlWhatsApp('', reporte)} target="_blank" rel="noreferrer">📲 Mandar el cierre por WhatsApp</a>
            <button type="button" className="pv-link" onClick={() => onCerrar()}>Listo</button>
          </>
        )}
      </div>
    </div>
  )
}
