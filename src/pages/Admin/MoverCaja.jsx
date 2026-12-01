import { useRef, useState } from 'react'
import { cop } from '../../utils/money'
import { motivoErrorCuentas } from '../../services/cuentas'
import { cuentasDe, emojiCuenta } from '../../utils/cuentasDinero'
import { conTope } from '../../utils/conTope'

// 🔁 MOVER PLATA ENTRE CAJAS desde la Caja (1-dic-2026, pedido del Mirador): Nequi → Efectivo o al revés.
// Es un traslado: no es venta ni gasto. Lo pueden usar el dueño y, si el dueño lo dejó, el cajero.
const numero = t => Number(String(t).replace(/\D/g, '')) || 0

export default function MoverCaja({ local, cuentasApi, usuario, saldos, verSaldos, onCerrar }) {
  const cuentas = cuentasDe(local)
  const [desde, setDesde] = useState(cuentas.find(c => c.tipo !== 'efectivo')?.id || cuentas[0].id)
  const [hacia, setHacia] = useState(cuentas.find(c => c.tipo === 'efectivo')?.id || cuentas[1]?.id)
  const [monto, setMonto] = useState('')
  const [nota, setNota] = useState('')
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const id = useRef(cuentasApi.nuevoIdMovimiento())
  const nombre = cid => cuentas.find(c => c.id === cid)?.nombre || ''
  const listo = numero(monto) > 0 && desde && hacia && desde !== hacia && estado !== 'guardando'

  function elegirDesde(cid) { setDesde(cid); if (cid === hacia) setHacia(cuentas.find(c => c.id !== cid)?.id) }
  async function mover() {
    if (!listo) return
    setEstado('guardando'); setError('')
    try {
      await conTope(cuentasApi.registrarMovimiento({ id: id.current, tipo: 'traslado', cuenta: desde, cuentaDestino: hacia, monto: numero(monto), concepto: nota || `De ${nombre(desde)} a ${nombre(hacia)}` },
        { email: (usuario?.email || '').toLowerCase(), nombre: usuario?.displayName || '' }, local), 12000)
      onCerrar(`✓ Pasaste ${cop(numero(monto))} de ${nombre(desde)} a ${nombre(hacia)}`)
    } catch (e) { setEstado(''); setError(motivoErrorCuentas(e)) }
  }

  const Chips = ({ valor, onCambio, excluir }) => (
    <div className="cb-cuentas" role="radiogroup">
      {cuentas.filter(c => c.id !== excluir).map(c => (
        <button key={c.id} type="button" role="radio" aria-checked={valor === c.id} className={valor === c.id ? 'on' : ''} onClick={() => onCambio(c.id)}>
          <span aria-hidden="true">{emojiCuenta(c)}</span>{c.nombre}{verSaldos && <small className="mc-saldo">{cop(saldos[c.id] || 0)}</small>}
        </button>
      ))}
    </div>
  )

  return (
    <div className="pv-hoja-fondo centro" onClick={() => onCerrar()}>
      <div className="pv-hoja mc-hoja" role="dialog" aria-modal="true" aria-label="Mover plata entre cuentas" onClick={e => e.stopPropagation()}>
        <button type="button" className="pv-hoja-x" aria-label="Cerrar" onClick={() => onCerrar()}>✕</button>
        <h2>🔁 Mover plata</h2>
        <p className="pv-nota">Por ejemplo, cuando sacan de Nequi para tener efectivo. No es venta ni gasto.</p>
        <div className="mc-paso"><small>Sale de</small><Chips valor={desde} onCambio={elegirDesde} /></div>
        <div className="mc-flecha" aria-hidden="true">↓</div>
        <div className="mc-paso"><small>Entra a</small><Chips valor={hacia} onCambio={setHacia} excluir={desde} /></div>
        <label className="cb-campo"><span>¿Cuánto?</span><input inputMode="numeric" autoFocus placeholder="$0" value={monto ? cop(numero(monto)) : ''} onChange={e => setMonto(e.target.value)} /></label>
        <input className="cb-motivo" maxLength={60} placeholder="Nota (opcional)" value={nota} onChange={e => setNota(e.target.value)} />
        {error && <p className="cb-error" role="alert">⚠️ {error}</p>}
        <button type="button" className="pv-cobrar" disabled={!listo} onClick={mover}>
          {estado === 'guardando' ? 'Guardando…' : numero(monto) ? `Pasar ${cop(numero(monto))} a ${nombre(hacia)}` : 'Escribe cuánto'}
        </button>
      </div>
    </div>
  )
}
