import { useEffect, useState } from 'react'
import { cop } from '../../utils/money'
import { etiquetaJornada, jornadaDe, horaCorta } from '../../utils/jornada'

// 🔐 Historial de cierres de caja (guía «Abrir y cerrar caja» D4): quién abrió y cerró, el descuadre
// de cada cuenta y lo que se entregó. Solo el dueño (está en Cuentas).
const primer = p => String(p?.nombre || p?.email || '').split(/[ @]/)[0]

export default function CuentasCierres({ local, cajaApi }) {
  const [turnos, setTurnos] = useState(null)
  useEffect(() => cajaApi?.escucharTurnos(setTurnos, () => setTurnos([])), [cajaApi])
  const hoy = jornadaDe(Date.now(), local.horario)
  if (turnos === null) return <p className="pv-vacio">Cargando…</p>
  if (!turnos.length) return <p className="pv-vacio">Todavía no se ha abierto la caja.</p>
  return (
    <div className="pv-panel cu-panel">
      <div className="pv-card cie-lista">
        {turnos.map(t => {
          const c = t.cerrada
          const desc = c ? (c.cuentas || []).reduce((a, x) => a + (x.diferencia || 0), 0) : 0
          return (
            <article key={t.id} className="cie-fila">
              <header>
                <b>{etiquetaJornada(t.jornada, hoy)}</b>
                <span className={`cie-estado ${!c ? 'abierta' : desc ? (desc > 0 ? 'sobra' : 'falta') : 'ok'}`}>
                  {!c ? '● Abierta' : !desc ? 'Cuadró ✓' : desc > 0 ? `Sobraron ${cop(desc)}` : `Faltaron ${cop(-desc)}`}
                </span>
              </header>
              <small>Abrió {primer(t.abierta?.por)} {horaCorta(t.abierta?.en)} con {cop(t.abierta?.contado)}{t.abierta?.diferencia ? ` (${t.abierta.diferencia > 0 ? '+' : ''}${cop(t.abierta.diferencia)})` : ''}{c ? ` · cerró ${primer(c.por)} ${horaCorta(c.en)}` : ''}</small>
              {c && (
                <div className="cie-cuentas">
                  {(c.cuentas || []).map(x => (
                    <span key={x.id}>{x.nombre}: {cop(x.contado)}{x.diferencia ? <em className={x.diferencia > 0 ? 'sobra' : 'falta'}> {x.diferencia > 0 ? '+' : ''}{cop(x.diferencia)}</em> : ' ✓'}</span>
                  ))}
                  {c.entregado > 0 && <span>📤 Entregó {cop(c.entregado)}{c.entregadoA ? ` a ${c.entregadoA}` : ''}</span>}
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
