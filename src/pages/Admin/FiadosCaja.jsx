import { useMemo, useRef, useState } from 'react'
import { cop } from '../../utils/money'
import { motivoErrorCuentas } from '../../services/cuentas'
import { cuentasDe, emojiCuenta, cuentaEfectivo, cuentasParaPagar } from '../../utils/cuentasDinero'
import { clienteDe } from '../../utils/fiado'
import { conTope } from '../../utils/conTope'
import { useFiados } from './useFiados'

// 🤝 FIADOS (guía «Cafetería en Appetic» F4): quién debe, cuánto, y registrar un ABONO.
// El abono es un traslado de 'fiado' a Efectivo (o la cuenta que elijan): baja la deuda de la persona
// y sube la caja, sin contar como venta.
// Con `puedeAnotar` (el dueño, desde Cuentas) también se ANOTA una deuda sin venta: una que ya
// existía (no sale plata: ingreso a 'fiado') o un préstamo del local (sale de una caja: traslado).
const numero = t => Number(String(t).replace(/\D/g, '')) || 0

export default function FiadosCaja({ local, cuentasApi, usuario, onCerrar, puedeAnotar = false, inicio = 'lista' }) {
  const deudores = useFiados(local, cuentasApi)
  const cuentas = cuentasDe(local)
  const [buscar, setBuscar] = useState('')
  const [modo, setModo] = useState(puedeAnotar && inicio === 'anotar' ? 'anotar' : 'lista')
  const [sel, setSel] = useState(null)
  const [monto, setMonto] = useState('')
  const [cuenta, setCuenta] = useState(cuentaEfectivo(local).id)
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const [hecho, setHecho] = useState('')
  const idMov = useRef(null)
  const por = { email: (usuario?.email || '').toLowerCase(), nombre: usuario?.displayName || '' }

  // Anotar deuda
  const [nombre, setNombre] = useState('')
  const [origen, setOrigen] = useState('ya')       // 'ya' = ya debía · id de caja = se le prestó de ahí
  const [nota, setNota] = useState('')

  const conDeuda = deudores.filter(d => d.debe > 0)
  const total = conDeuda.reduce((s, d) => s + d.debe, 0)
  const lista = useMemo(() => {
    const q = buscar.trim().toLowerCase()
    return conDeuda.filter(d => !q || d.nombre.toLowerCase().includes(q)).sort((a, b) => b.debe - a.debe)
  }, [conDeuda, buscar])

  const valor = Math.min(numero(monto), sel?.debe || 0)
  function reiniciar() { setMonto(''); setError(''); idMov.current = null }
  function elegir(d) { setSel(d); setMonto(String(d.debe)); setError(''); setHecho(''); idMov.current = null }
  function irAnotar(d) { reiniciar(); setHecho(''); setNombre(d?.nombre || ''); setOrigen('ya'); setNota(''); setSel(null); setModo('anotar') }

  async function guardar(datos, texto) {
    if (!idMov.current) idMov.current = cuentasApi.nuevoIdMovimiento()
    setEstado('guardando'); setError('')
    try {
      await conTope(cuentasApi.registrarMovimiento({ id: idMov.current, ...datos }, por, local), 12000)
      setHecho(texto)
      setSel(null); setMonto(''); setNombre(''); setNota(''); idMov.current = null; setModo('lista')
    } catch (e) { setError(motivoErrorCuentas(e)) } finally { setEstado('') }
  }

  function abonar() {
    if (!sel || !(valor > 0) || estado === 'guardando') return
    guardar({ tipo: 'traslado', cuenta: 'fiado', cuentaDestino: cuenta, monto: valor, concepto: `Abono de ${sel.nombre}`, cliente: { id: sel.id, nombre: sel.nombre } },
      `✓ ${sel.nombre} abonó ${cop(valor)}`)
  }

  const cliente = clienteDe(nombre)
  const montoDeuda = numero(monto)
  const sugeridos = useMemo(() => {
    const q = nombre.trim().toLowerCase()
    return q ? deudores.filter(d => d.nombre.toLowerCase().includes(q) && d.nombre.toLowerCase() !== q).slice(0, 4) : []
  }, [deudores, nombre])
  function anotar() {
    if (!cliente || !(montoDeuda > 0) || estado === 'guardando') return
    const extra = nota.trim() ? ` · ${nota.trim()}` : ''
    const datos = origen === 'ya'
      ? { tipo: 'ingreso', cuenta: 'fiado', concepto: `Deuda de ${cliente.nombre}${extra}` }
      : { tipo: 'traslado', cuenta: origen, cuentaDestino: 'fiado', concepto: `Préstamo a ${cliente.nombre}${extra}` }
    guardar({ ...datos, monto: montoDeuda, cliente }, `✓ Anotado: ${cliente.nombre} debe ${cop(montoDeuda)} más`)
  }

  return (
    <div className="pv-hoja-fondo centro" onClick={onCerrar}>
      <div className="pv-hoja fi-hoja" role="dialog" aria-modal="true" aria-label="Fiados" onClick={e => e.stopPropagation()}>
        <button type="button" className="pv-hoja-x" aria-label="Cerrar" onClick={onCerrar}>✕</button>
        <h2>🤝 {puedeAnotar ? 'Te deben' : 'Fiados'}</h2>
        <p className="fi-total">Te deben <b>{cop(total)}</b> · {conDeuda.length} {conDeuda.length === 1 ? 'persona' : 'personas'}</p>
        {hecho && <p className="pv-ok" role="status">{hecho}</p>}

        {modo === 'anotar' ? (
          <div className="fi-abono">
            <button type="button" className="cb-link" onClick={() => { setModo('lista'); reiniciar() }}>‹ Volver</button>
            <h3>Anotar lo que alguien te debe</h3>
            <label className="cb-campo"><span>¿Quién debe? (persona o empresa)</span>
              <input autoFocus={!nombre} value={nombre} maxLength={60} onChange={e => setNombre(e.target.value)} placeholder="Ej.: Infiniity, Pedro Pérez…" />
            </label>
            {sugeridos.length > 0 && (
              <div className="fi-sugeridos">
                {sugeridos.map(d => <button key={d.id} type="button" onClick={() => setNombre(d.nombre)}>{d.nombre} · debe {cop(d.debe)}</button>)}
              </div>
            )}
            <label className="cb-campo"><span>¿Cuánto?</span>
              <input inputMode="numeric" autoFocus={!!nombre} value={monto ? cop(numero(monto)) : ''} onChange={e => setMonto(e.target.value)} placeholder="$0" />
            </label>
            <p className="fi-sub">¿Salió plata de la caja?</p>
            <div className="cb-cuentas" role="radiogroup">
              <button type="button" role="radio" aria-checked={origen === 'ya'} className={origen === 'ya' ? 'on' : ''} onClick={() => setOrigen('ya')}>
                <span aria-hidden="true">📝</span>No, ya debía
              </button>
              {cuentasParaPagar(local).map(c => (
                <button key={c.id} type="button" role="radio" aria-checked={origen === c.id} className={origen === c.id ? 'on' : ''} onClick={() => setOrigen(c.id)}>
                  <span aria-hidden="true">{emojiCuenta(c)}</span>Le presté de {c.nombre}
                </button>
              ))}
            </div>
            <input className="cb-motivo" maxLength={60} placeholder="Nota (opcional)" value={nota} onChange={e => setNota(e.target.value)} />
            {montoDeuda > 0 && cliente && (
              <p className="pv-nota">{origen === 'ya'
                ? `${cliente.nombre} quedará debiendo ${cop((deudores.find(d => d.id === cliente.id)?.debe || 0) + montoDeuda)}. No sale plata de ninguna caja.`
                : `Salen ${cop(montoDeuda)} de ${cuentas.find(c => c.id === origen)?.nombre} y ${cliente.nombre} queda debiéndolos.`}</p>
            )}
            {error && <p className="cb-error" role="alert">⚠️ {error}</p>}
            <button type="button" className="pv-cobrar" disabled={!cliente || !(montoDeuda > 0) || estado === 'guardando'} onClick={anotar}>
              {estado === 'guardando' ? 'Guardando…' : `Anotar deuda${montoDeuda ? ` de ${cop(montoDeuda)}` : ''}`}
            </button>
          </div>
        ) : !sel ? (
          <>
            {puedeAnotar && <button type="button" className="pv-mandar fi-anotar" onClick={() => irAnotar()}>➕ Anotar una deuda</button>}
            {conDeuda.length > 4 && (
              <div className="pv-buscar"><span aria-hidden="true">⌕</span><input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar persona…" /></div>
            )}
            {conDeuda.length === 0 ? <p className="pv-nota">Nadie debe nada.{puedeAnotar ? '' : ' Para fiar, elige «🤝 Fiado» al cobrar.'}</p> : (
              <>
                <p className="fi-sub">Toca a alguien para recibir un abono:</p>
                <ul className="fi-lista">
                  {lista.map(d => (
                    <li key={d.id}><button type="button" onClick={() => elegir(d)}><span>{d.nombre}</span><b>{cop(d.debe)}</b></button></li>
                  ))}
                </ul>
              </>
            )}
          </>
        ) : (
          <div className="fi-abono">
            <button type="button" className="cb-link" onClick={() => setSel(null)}>‹ Volver</button>
            <h3>{sel.nombre} debe {cop(sel.debe)}</h3>
            <label className="cb-campo"><span>¿Cuánto abona?</span>
              <input inputMode="numeric" autoFocus value={monto ? cop(numero(monto)) : ''} onChange={e => setMonto(e.target.value)} placeholder="$0" />
            </label>
            {numero(monto) > sel.debe && <p className="cb-aviso">Solo debe {cop(sel.debe)}: se abonará eso.</p>}
            <p className="fi-sub">¿Dónde entra la plata?</p>
            <div className="cb-cuentas" role="radiogroup">
              {cuentas.map(c => (
                <button key={c.id} type="button" role="radio" aria-checked={cuenta === c.id} className={cuenta === c.id ? 'on' : ''} onClick={() => setCuenta(c.id)}>
                  <span aria-hidden="true">{emojiCuenta(c)}</span>{c.nombre}
                </button>
              ))}
            </div>
            {error && <p className="cb-error" role="alert">⚠️ {error}</p>}
            <button type="button" className="pv-cobrar" disabled={!(valor > 0) || estado === 'guardando'} onClick={abonar}>
              {estado === 'guardando' ? 'Guardando…' : `Registrar abono de ${cop(valor)}`}
            </button>
            {valor > 0 && valor < sel.debe && <p className="pv-nota">Seguirá debiendo {cop(sel.debe - valor)}.</p>}
            {puedeAnotar && <button type="button" className="cb-link fi-mas" onClick={() => irAnotar(sel)}>➕ Anotarle más deuda a {sel.nombre}</button>}
          </div>
        )}
      </div>
    </div>
  )
}
