import { useMemo, useRef, useState } from 'react'
import { cop } from '../../utils/money'
import { motivoErrorCuentas } from '../../services/cuentas'
import { cuentasDe, emojiCuenta, cuentaEfectivo } from '../../utils/cuentasDinero'
import { conTope } from '../../utils/conTope'
import { useFiados } from './useFiados'

// 🤝 FIADOS (guía «Cafetería en Appetic» F4): quién debe, cuánto, y registrar un ABONO.
// El abono es un traslado de 'fiado' a Efectivo (o la cuenta que elijan): baja la deuda de la persona
// y sube la caja, sin contar como venta.
const numero = t => Number(String(t).replace(/\D/g, '')) || 0

export default function FiadosCaja({ local, cuentasApi, usuario, onCerrar }) {
  const deudores = useFiados(local, cuentasApi)
  const cuentas = cuentasDe(local)
  const [buscar, setBuscar] = useState('')
  const [sel, setSel] = useState(null)
  const [monto, setMonto] = useState('')
  const [cuenta, setCuenta] = useState(cuentaEfectivo(local).id)
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const [hecho, setHecho] = useState('')
  const idMov = useRef(null)
  const por = { email: (usuario?.email || '').toLowerCase(), nombre: usuario?.displayName || '' }

  const conDeuda = deudores.filter(d => d.debe > 0)
  const total = conDeuda.reduce((s, d) => s + d.debe, 0)
  const lista = useMemo(() => {
    const q = buscar.trim().toLowerCase()
    return conDeuda.filter(d => !q || d.nombre.toLowerCase().includes(q)).sort((a, b) => b.debe - a.debe)
  }, [conDeuda, buscar])

  const valor = Math.min(numero(monto), sel?.debe || 0)
  function elegir(d) { setSel(d); setMonto(String(d.debe)); setError(''); setHecho(''); idMov.current = null }

  async function abonar() {
    if (!sel || !(valor > 0) || estado === 'guardando') return
    if (!idMov.current) idMov.current = cuentasApi.nuevoIdMovimiento()
    setEstado('guardando'); setError('')
    try {
      await conTope(cuentasApi.registrarMovimiento({
        id: idMov.current, tipo: 'traslado', cuenta: 'fiado', cuentaDestino: cuenta, monto: valor,
        concepto: `Abono de ${sel.nombre}`, cliente: { id: sel.id, nombre: sel.nombre },
      }, por, local), 12000)
      setHecho(`✓ ${sel.nombre} abonó ${cop(valor)}`)
      setSel(null); setMonto(''); idMov.current = null
    } catch (e) { setError(motivoErrorCuentas(e)) } finally { setEstado('') }
  }

  return (
    <div className="pv-hoja-fondo centro" onClick={onCerrar}>
      <div className="pv-hoja fi-hoja" role="dialog" aria-modal="true" aria-label="Fiados" onClick={e => e.stopPropagation()}>
        <button type="button" className="pv-hoja-x" aria-label="Cerrar" onClick={onCerrar}>✕</button>
        <h2>🤝 Fiados</h2>
        <p className="fi-total">Te deben <b>{cop(total)}</b> · {conDeuda.length} {conDeuda.length === 1 ? 'persona' : 'personas'}</p>
        {hecho && <p className="pv-ok" role="status">{hecho}</p>}

        {!sel ? (
          <>
            {conDeuda.length > 4 && (
              <div className="pv-buscar"><span aria-hidden="true">⌕</span><input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar persona…" /></div>
            )}
            {conDeuda.length === 0 ? <p className="pv-nota">Nadie debe nada. Para fiar, elige «🤝 Fiado» al cobrar.</p> : (
              <ul className="fi-lista">
                {lista.map(d => (
                  <li key={d.id}><button type="button" onClick={() => elegir(d)}><span>{d.nombre}</span><b>{cop(d.debe)}</b></button></li>
                ))}
              </ul>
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
          </div>
        )}
      </div>
    </div>
  )
}
