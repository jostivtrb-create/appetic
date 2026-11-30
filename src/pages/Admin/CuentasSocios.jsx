import { useEffect, useMemo, useRef, useState } from 'react'
import { cop } from '../../utils/money'
import { jornadaDe, sumarDias, etiquetaJornada } from '../../utils/jornada'
import { cuentasDe, cuentaEfectivo, emojiCuenta, cuentasParaPagar } from '../../utils/cuentasDinero'
import { motivoErrorCuentas } from '../../services/cuentas'
import { conTope } from '../../utils/conTope'
import { DIAS } from '../../utils/horarioSemana'
import {
  armarCierre, desdeSemana, cuentaEntregar, nombresEntregar, deudaPrestamos, abonadoPorPrestamo, RESERVA, BLOQUE,
} from '../../utils/socios'

// 🤝 SOCIOS (Cuentas · guía «Cafetería en Appetic» D2, D14–D16 · F7): todo lo de los socios en UNA
// parte de Cuentas, sin paneles nuevos.
//   • Tu parte: lo que te toca y no te han entregado (cada dueño ve la suya arriba).
//   • La semana: vendido, costos, ganancia y el «reparto si se cerrara hoy».
//   • Por entregar: a cada socio y a quien prestó; «Entregar» saca la plata de una caja.
//   • Préstamos al local y las semanas cerradas.
//   • Ajustes: socios y %, día del cierre, préstamos, reserva y bloque.
// El cierre lo hace el servidor solo, cada semana (api/tareas-diarias → api/_lib/cierreSocios.js).
const numero = t => Number(String(t).replace(/\D/g, '')) || 0
const pctTxt = n => `${String(Math.round(n * 100) / 100).replace('.', ',')} %`

export default function CuentasSocios({ local, api, saldos, usuario, demo, onUpdate }) {
  const [cierres, setCierres] = useState([])
  const [resumenes, setResumenes] = useState(null)
  const [entregando, setEntregando] = useState(null)
  const [ajustes, setAjustes] = useState(false)
  const [verCerradas, setVerCerradas] = useState(false)
  useEffect(() => api.escucharCierres(setCierres, () => {}), [api])
  const hoy = jornadaDe(Date.now(), local.horario)
  const desde = desdeSemana(local, cierres)
  useEffect(() => {
    let vivo = true
    setResumenes(null)
    Promise.all([api.resumenesEntre(`d_${desde}`, `d_${hoy}`), api.resumenesEntre(`dp_${desde}`, `dp_${hoy}`)])
      .then(([a, b]) => { if (vivo) setResumenes({ ...a, ...b }) }).catch(() => { if (vivo) setResumenes({}) })
    return () => { vivo = false }
  }, [api, desde, hoy, saldos])

  const cfg = local.socios || {}
  const semana = useMemo(() => resumenes && armarCierre({ local, desde, hasta: hoy, resumenes, saldos, cierresPrevios: cierres }), [local, desde, hoy, resumenes, saldos, cierres])
  const nombres = nombresEntregar(local)
  const porEntregar = Object.entries(saldos || {})
    .filter(([k, v]) => k.startsWith('entregar_') && Math.round(v) < 0)
    .map(([k, v]) => ({ id: k.slice(9), nombre: nombres[k.slice(9)] || 'Alguien', debe: -Math.round(v) }))
  const yo = (cfg.personas || []).find(p => p.email && p.email.toLowerCase() === (usuario?.email || '').toLowerCase())
  const miDeuda = yo ? -(Math.round(saldos?.[cuentaEntregar(yo.id)] || 0)) : 0
  const prestamos = deudaPrestamos(cfg.prestamos, abonadoPorPrestamo(cierres))
  const deudaTotal = prestamos.reduce((a, p) => a + p.debe, 0)
  const diaTxt = DIAS.find(d => d.id === (cfg.diaCierre || 'mie'))?.largo.toLowerCase()

  if (ajustes || !(cfg.personas || []).length) {
    return <AjustesSocios local={local} onUpdate={onUpdate} onCerrar={(cfg.personas || []).length ? () => setAjustes(false) : null} />
  }

  return (
    <div className="pv-panel cu-panel so">
      {yo && (
        <section className="pv-card so-mia">
          <small>Tu parte por entregar</small>
          <b>{cop(Math.max(0, miDeuda))}</b>
          {semana && <span className="pv-nota">Esta semana, si se cerrara hoy: <b>{cop(semana.reparto.find(r => r.id === yo.id)?.parte || 0)}</b></span>}
        </section>
      )}

      <section className="pv-card so-semana">
        <div className="so-cab">
          <h3>{desde >= hoy ? 'La semana empieza hoy' : `Semana desde el ${etiquetaJornada(desde, hoy).toLowerCase()}`}</h3>
          <span className="pv-nota">Se cierra sola cada {diaTxt} de madrugada</span>
        </div>
        {!semana ? <p className="pv-vacio">Calculando…</p> : (
          <>
            <div className="so-cifras">
              <div><small>Vendido</small><b>{cop(semana.ventas)}</b></div>
              <div><small>Costos</small><b>{cop(semana.costos)}</b></div>
              <div className={semana.resultado < 0 ? 'neg' : ''}><small>Ganancia</small><b>{cop(semana.resultado)}</b></div>
            </div>
            <h4>Reparto si se cerrara hoy</h4>
            <ul className="so-lista">
              {semana.reparto.map(r => (
                <li key={r.id}><span>{r.nombre} <small>{pctTxt(r.pct)}</small></span><b>{cop(r.parte)}</b></li>
              ))}
              <li className="so-negocio"><span>Queda en el negocio</span><b>{cop(semana.negocio)}</b></li>
            </ul>
            {semana.retenidoPorDeuda && <p className="cb-aviso">Mientras se deban préstamos, la parte de los socios ({cop(semana.desviado)}) se queda en el negocio para pagarlos más rápido.</p>}
            {semana.modoRecuperacion && !semana.retenidoPorDeuda && <p className="cb-aviso">El negocio venía en rojo: {cop(semana.desviado)} de los socios se quedan para recuperarlo.</p>}
            {semana.abonos.length > 0 && <p className="pv-nota">Al cerrar se abonarían {semana.abonos.map(a => `${cop(a.abona)} a ${a.nombre}`).join(' y ')}.</p>}
            {demo && (
              <button type="button" className="pv-link" onClick={() => api._cerrarDemo({ ...armarCierre({ local, desde, hasta: sumarDias(hoy, -1) < desde ? hoy : sumarDias(hoy, -1), resumenes, saldos, cierresPrevios: cierres }) })}>
                🧪 Cerrar la semana ahora (solo vista previa)
              </button>
            )}
          </>
        )}
      </section>

      <section className="pv-card so-entregar">
        <h3>Por entregar</h3>
        {!porEntregar.length ? <p className="pv-vacio">No se le debe nada a nadie.</p> : (
          <ul className="so-lista">
            {porEntregar.map(p => (
              <li key={p.id}><span>{p.nombre}</span><b>{cop(p.debe)}</b>
                <button type="button" className="pv-mandar" onClick={() => setEntregando(p)}>Entregar</button></li>
            ))}
          </ul>
        )}
      </section>

      {prestamos.length > 0 && (
        <section className="pv-card">
          <h3>Préstamos al local</h3>
          <ul className="so-lista">
            {prestamos.map(p => <li key={p.id}><span>{p.nombre}<small> · prestó {cop(p.monto)}</small></span><b className={p.debe ? 'neg' : 'ok'}>{p.debe ? `debe ${cop(p.debe)}` : 'pagado ✓'}</b></li>)}
          </ul>
          <p className="pv-nota">Cada cierre deja {cop(cfg.reserva ?? RESERVA)} para surtir y abona lo que sobre en bloques de {cop(cfg.bloque ?? BLOQUE)}, en orden. Se debe en total {cop(deudaTotal)}.</p>
        </section>
      )}

      {cierres.length > 0 && (
        <section className="pv-card">
          <button type="button" className="so-cab so-plegable" onClick={() => setVerCerradas(v => !v)} aria-expanded={verCerradas}>
            <h3>Semanas cerradas ({cierres.length})</h3><span aria-hidden="true">{verCerradas ? '▲' : '▼'}</span>
          </button>
          {verCerradas && (
            <ul className="so-cerradas">
              {cierres.map(c => (
                <li key={c.id}>
                  <div><b>{etiquetaJornada(c.desde, hoy)} – {etiquetaJornada(c.hasta, hoy)}</b><span>Ganancia {cop(c.resultado)}</span></div>
                  <small>{(c.reparto || []).map(r => `${r.nombre} ${cop(r.parte)}`).join(' · ')}{(c.abonos || []).length ? ` · abonos: ${c.abonos.map(a => `${a.nombre} ${cop(a.abona)}`).join(', ')}` : ''}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <button type="button" className="pv-link" onClick={() => setAjustes(true)}>⚙️ Socios, porcentajes y préstamos</button>

      {entregando && <Entregar local={local} api={api} usuario={usuario} persona={entregando} onCerrar={() => setEntregando(null)} />}
    </div>
  )
}

function Entregar({ local, api, usuario, persona, onCerrar }) {
  const [monto, setMonto] = useState(String(persona.debe))
  const [cuenta, setCuenta] = useState(cuentaEfectivo(local).id)
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const id = useRef(api.nuevoIdMovimiento())
  const valor = Math.min(numero(monto), persona.debe)
  async function entregar() {
    if (!(valor > 0) || estado) return
    setEstado('guardando'); setError('')
    try {
      await conTope(api.registrarMovimiento({ id: id.current, tipo: 'traslado', cuenta, cuentaDestino: cuentaEntregar(persona.id), monto: valor, concepto: `Entregado a ${persona.nombre}` },
        { email: (usuario?.email || '').toLowerCase(), nombre: usuario?.displayName || '' }, local), 12000)
      onCerrar()
    } catch (e) { setEstado(''); setError(motivoErrorCuentas(e)) }
  }
  return (
    <div className="pv-hoja-fondo centro" onClick={onCerrar}>
      <div className="pv-hoja fi-hoja" role="dialog" aria-modal="true" aria-label={`Entregar a ${persona.nombre}`} onClick={e => e.stopPropagation()}>
        <button type="button" className="pv-hoja-x" aria-label="Cerrar" onClick={onCerrar}>✕</button>
        <h2>Entregar a {persona.nombre}</h2>
        <p className="pv-nota">Se le debe {cop(persona.debe)}.</p>
        <label className="cb-campo"><span>¿Cuánto le entregas?</span><input inputMode="numeric" value={monto ? cop(numero(monto)) : ''} onChange={e => setMonto(e.target.value)} /></label>
        {cuentasDe(local).length > 1 && (
          <div className="cb-cuentas" role="radiogroup" aria-label="De dónde sale">
            {cuentasParaPagar(local).map(c => <button type="button" key={c.id} role="radio" aria-checked={cuenta === c.id} className={cuenta === c.id ? 'on' : ''} onClick={() => setCuenta(c.id)}><span aria-hidden="true">{emojiCuenta(c)}</span>{c.nombre}</button>)}
          </div>
        )}
        {error && <p className="cb-error" role="alert">⚠️ {error}</p>}
        <button type="button" className="pv-cobrar" disabled={!(valor > 0) || !!estado} onClick={entregar}>{estado ? 'Guardando…' : `Entregar ${cop(valor)}`}</button>
      </div>
    </div>
  )
}

// ⚙️ Socios y %, día del cierre, préstamos (en orden de pago), reserva y bloque.
function AjustesSocios({ local, onUpdate, onCerrar }) {
  const cfg = local.socios || {}
  const nuevoId = () => Math.random().toString(36).slice(2, 8)
  const [personas, setPersonas] = useState(() => (cfg.personas || []).map(p => ({ ...p, pct: String(p.pct ?? '') })))
  const [prestamos, setPrestamos] = useState(() => (cfg.prestamos || []).map(p => ({ ...p, monto: String(p.monto ?? '') })))
  const [diaCierre, setDiaCierre] = useState(cfg.diaCierre || 'mie')
  const [reserva, setReserva] = useState(String(cfg.reserva ?? RESERVA))
  const [bloque, setBloque] = useState(String(cfg.bloque ?? BLOQUE))
  const [estado, setEstado] = useState('')
  const suma = personas.reduce((a, p) => a + (Number(String(p.pct).replace(',', '.')) || 0), 0)
  const malo = suma > 100 || personas.some(p => !p.nombre.trim()) || prestamos.some(p => !p.nombre.trim() || !numero(p.monto))
  async function guardar() {
    if (malo) return
    setEstado('guardando')
    try {
      await onUpdate({ socios: {
        ...cfg, activo: true, diaCierre,
        desde: cfg.desde || jornadaDe(Date.now(), local.horario),
        personas: personas.map(p => ({ id: p.id, nombre: p.nombre.trim(), email: (p.email || '').trim().toLowerCase(), pct: Number(String(p.pct).replace(',', '.')) || 0 })),
        prestamos: prestamos.map(p => ({ id: p.id, aQuien: p.aQuien || `pr_${p.id}`, nombre: p.nombre.trim(), monto: numero(p.monto) })),
        reserva: numero(reserva), bloque: numero(bloque) || BLOQUE,
      } })
      setEstado('ok')
      onCerrar?.()
    } catch { setEstado('error') }
  }
  const cambiarP = (i, c) => setPersonas(l => l.map((p, k) => k === i ? { ...p, ...c } : p))
  const cambiarL = (i, c) => setPrestamos(l => l.map((p, k) => k === i ? { ...p, ...c } : p))
  const mover = (i, d) => setPrestamos(l => { const n = [...l]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); return n })
  return (
    <div className="pv-panel cu-panel so">
      <section className="pv-card so-ajustes">
        <h3>Socios y su parte de la ganancia</h3>
        <p className="pv-nota">Cada semana, de la ganancia, a cada socio le toca su %. Lo que no se reparte queda en el negocio. Con su correo, cada uno ve su parte al entrar.</p>
        {personas.map((p, i) => (
          <div key={p.id} className="so-fila">
            <input placeholder="Nombre" value={p.nombre} onChange={e => cambiarP(i, { nombre: e.target.value })} />
            <input placeholder="Correo de Google (opcional)" type="email" value={p.email || ''} onChange={e => cambiarP(i, { email: e.target.value })} />
            <label className="so-pct"><input inputMode="decimal" value={p.pct} onChange={e => cambiarP(i, { pct: e.target.value.replace(/[^\d.,]/g, '') })} /><span>%</span></label>
            <button type="button" className="pv-x-mini" aria-label={`Quitar a ${p.nombre}`} onClick={() => setPersonas(l => l.filter((_, k) => k !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className="pv-link" onClick={() => setPersonas(l => [...l, { id: nuevoId(), nombre: '', email: '', pct: '' }])}>＋ Agregar socio</button>
        <p className={`pv-nota${suma > 100 ? ' cu-error' : ''}`}>Socios: {pctTxt(suma)} · Queda en el negocio: {pctTxt(Math.max(0, 100 - suma))}</p>
      </section>

      <section className="pv-card so-ajustes">
        <h3>Cierre de la semana</h3>
        <label className="cb-campo"><span>Se cierra cada</span>
          <select value={diaCierre} onChange={e => setDiaCierre(e.target.value)}>{DIAS.map(d => <option key={d.id} value={d.id}>{d.largo} (de madrugada)</option>)}</select>
        </label>
      </section>

      <section className="pv-card so-ajustes">
        <h3>Préstamos al local</h3>
        <p className="pv-nota">Mientras se deba algo, la parte de los socios se queda en el negocio. En cada cierre se deja la reserva para surtir y lo que sobre se abona en bloques, al primero de la lista primero.</p>
        {prestamos.map((p, i) => (
          <div key={p.id} className="so-fila">
            <select value={p.aQuien && !p.aQuien.startsWith('pr_') ? p.aQuien : ''} onChange={e => { const s = personas.find(x => x.id === e.target.value); cambiarL(i, { aQuien: e.target.value || `pr_${p.id}`, nombre: s ? s.nombre : p.nombre }) }}>
              <option value="">Otra persona</option>
              {personas.map(s => <option key={s.id} value={s.id}>{s.nombre || 'Socio'}</option>)}
            </select>
            <input placeholder="¿Quién prestó?" value={p.nombre} onChange={e => cambiarL(i, { nombre: e.target.value })} />
            <input inputMode="numeric" placeholder="Cuánto prestó" value={p.monto ? cop(numero(p.monto)) : ''} onChange={e => cambiarL(i, { monto: e.target.value })} />
            <span className="so-orden">
              <button type="button" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
              <button type="button" disabled={i === prestamos.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
              <button type="button" onClick={() => setPrestamos(l => l.filter((_, k) => k !== i))} aria-label="Quitar">✕</button>
            </span>
          </div>
        ))}
        <button type="button" className="pv-link" onClick={() => setPrestamos(l => [...l, { id: nuevoId(), aQuien: '', nombre: '', monto: '' }])}>＋ Agregar préstamo</button>
        <div className="so-dos">
          <label className="cb-campo"><span>Siempre queda para surtir</span><input inputMode="numeric" value={reserva ? cop(numero(reserva)) : ''} onChange={e => setReserva(e.target.value)} /></label>
          <label className="cb-campo"><span>Se abona en bloques de</span><input inputMode="numeric" value={bloque ? cop(numero(bloque)) : ''} onChange={e => setBloque(e.target.value)} /></label>
        </div>
      </section>

      {estado === 'error' && <p className="pv-error" role="alert">No se pudo guardar. Revisa el internet.</p>}
      <div className="so-botones">
        {onCerrar && <button type="button" className="pv-mandar" onClick={onCerrar}>Cancelar</button>}
        <button type="button" className="pv-cobrar" disabled={malo || estado === 'guardando'} onClick={guardar}>
          {estado === 'guardando' ? 'Guardando…' : suma > 100 ? 'Los % pasan de 100' : 'Guardar'}
        </button>
      </div>
    </div>
  )
}
