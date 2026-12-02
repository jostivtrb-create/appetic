import { useEffect, useMemo, useRef, useState } from 'react'
import { cop } from '../../utils/money'
import { jornadaDe, sumarDias, etiquetaJornada } from '../../utils/jornada'
import { cuentasDe, cuentaEfectivo, emojiCuenta, cuentasParaPagar } from '../../utils/cuentasDinero'
import { motivoErrorCuentas } from '../../services/cuentas'
import { conTope } from '../../utils/conTope'
import { getLocalById } from '../../services/locales'
import { DIAS } from '../../utils/horarioSemana'
import { diaSemana } from '../../utils/nominaAuto'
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

  // El próximo cierre: el siguiente «diaCierre» desde hoy (de madrugada cierra hasta el día anterior).
  const proximo = (() => { let d = sumarDias(hoy, 1); for (let i = 0; i < 7 && diaSemana(d) !== (cfg.diaCierre || 'mie'); i++) d = sumarDias(d, 1); return d })()
  const miParte = yo && semana ? semana.reparto.find(r => r.id === yo.id)?.parte || 0 : 0
  const perdida = semana && semana.resultado < 0

  return (
    <div className="sx">
      {/* La semana en una franja pareja (como la cabecera de la Caja) */}
      <section className="sx-franja" aria-label="La semana">
        {yo && <div className="sx-kpi sx-kpi-mia"><small>Tu parte por entregar</small><b>{cop(Math.max(0, miDeuda))}</b><span>{semana ? `+ ${cop(miParte)} esta semana` : '…'}</span></div>}
        <div className="sx-kpi"><small>Vendido</small><b>{semana ? cop(semana.ventas) : '…'}</b></div>
        <div className="sx-kpi"><small>Costos</small><b>{semana ? cop(semana.costos) : '…'}</b></div>
        <div className={`sx-kpi${perdida ? ' neg' : ''}`}><small>Ganancia</small><b>{semana ? cop(semana.resultado) : '…'}</b></div>
      </section>

      <div className="sx-cols">
        <section className="sx-card">
          <header className="sx-cab">
            <span className="pp-tile" aria-hidden="true">🤝</span>
            <div><h3>Reparto si se cerrara hoy</h3><p>{desde >= hoy ? 'La semana empieza hoy' : `Desde el ${etiquetaJornada(desde, hoy).toLowerCase()}`} · cierra solo el {etiquetaJornada(proximo, hoy).toLowerCase()} de madrugada</p></div>
          </header>
          {!semana ? <p className="pv-vacio">Calculando…</p> : (
            <>
              <ul className="sx-filas">
                {semana.reparto.map(r => (
                  <li key={r.id}>
                    <span className="sx-ini" aria-hidden="true">{r.nombre[0]?.toUpperCase()}</span>
                    <span className="sx-nom">{r.nombre}<small>{pctTxt(r.pct)}</small></span>
                    <b>{cop(r.parte)}</b>
                  </li>
                ))}
                <li className="sx-negocio">
                  <span className="sx-ini" aria-hidden="true">🏪</span>
                  <span className="sx-nom">Queda en el negocio</span>
                  <b className={semana.negocio < 0 ? 'neg' : ''}>{cop(semana.negocio)}</b>
                </li>
              </ul>
              {perdida && <p className="sx-aviso">Esta semana va en pérdida: a los socios no les toca nada y la pérdida la asume el negocio.</p>}
              {!perdida && semana.retenidoPorDeuda && <p className="sx-aviso">Mientras se deban préstamos, la parte de los socios ({cop(semana.desviado)}) se queda en el negocio para pagarlos más rápido.</p>}
              {!perdida && semana.modoRecuperacion && !semana.retenidoPorDeuda && <p className="sx-aviso">El negocio venía en rojo: {cop(semana.desviado)} de los socios se quedan para recuperarlo.</p>}
              {semana.abonos.length > 0 && <p className="sx-nota">Al cerrar se abonarían {semana.abonos.map(a => `${cop(a.abona)} a ${a.nombre}`).join(' y ')}.</p>}
              {demo && (
                <button type="button" className="pp-btn" onClick={() => api._cerrarDemo({ ...armarCierre({ local, desde, hasta: sumarDias(hoy, -1) < desde ? hoy : sumarDias(hoy, -1), resumenes, saldos, cierresPrevios: cierres }) })}>
                  🧪 Cerrar la semana ahora (solo vista previa)
                </button>
              )}
            </>
          )}
        </section>

        <div className="sx-pila">
          <section className="sx-card">
            <header className="sx-cab">
              <span className="pp-tile" aria-hidden="true">💵</span>
              <div><h3>Por entregar</h3><p>Lo que ya le toca a cada uno y no se le ha dado</p></div>
            </header>
            {!porEntregar.length ? <p className="sx-vacio">No se le debe nada a nadie.</p> : (
              <ul className="sx-filas">
                {porEntregar.map(p => (
                  <li key={p.id}>
                    <span className="sx-ini" aria-hidden="true">{p.nombre[0]?.toUpperCase()}</span>
                    <span className="sx-nom">{p.nombre}<small>{cop(p.debe)}</small></span>
                    <button type="button" className="pp-btn sx-entregar" onClick={() => setEntregando(p)}>Entregar</button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {prestamos.length > 0 && (
            <section className="sx-card">
              <header className="sx-cab">
                <span className="pp-tile" aria-hidden="true">🏦</span>
                <div><h3>Préstamos al local</h3><p>Se debe {cop(deudaTotal)} · se abona solo en cada cierre</p></div>
              </header>
              <ul className="sx-prestamos">
                {prestamos.map(p => {
                  const pagado = Math.max(0, (Number(p.prestadoOriginal ?? p.monto) || 0) - p.debe)
                  const tot = Number(p.prestadoOriginal ?? p.monto) || 1
                  return (
                    <li key={p.id}>
                      <div className="sx-prest-cab"><b>{p.nombre}</b><span className={p.debe ? 'neg' : 'ok'}>{p.debe ? `debe ${cop(p.debe)}` : 'pagado ✓'}</span></div>
                      <div className="sx-barra" aria-hidden="true"><i style={{ width: `${Math.min(100, pagado / tot * 100)}%` }} /></div>
                      <small>Prestó {cop(tot)}{pagado ? ` · devuelto ${cop(pagado)}` : ''}</small>
                    </li>
                  )
                })}
              </ul>
              <p className="sx-nota">Cada cierre deja {cop(cfg.reserva ?? RESERVA)} para surtir y abona lo que sobre en bloques de {cop(cfg.bloque ?? BLOQUE)}, en orden.</p>
            </section>
          )}
        </div>
      </div>

      {cierres.length > 0 && (
        <section className="sx-card">
          <button type="button" className="sx-plegable" onClick={() => setVerCerradas(v => !v)} aria-expanded={verCerradas}>
            <span className="pp-tile" aria-hidden="true">🗓️</span>
            <span><b>Semanas cerradas</b><small>{cierres.length} {cierres.length === 1 ? 'semana' : 'semanas'}</small></span>
            <span aria-hidden="true">{verCerradas ? '▲' : '▼'}</span>
          </button>
          {verCerradas && (
            <div className="sx-tabla">
              <table>
                <thead><tr><th>Semana</th><th>Ganancia</th><th>Reparto</th></tr></thead>
                <tbody>
                  {cierres.map(c => (
                    <tr key={c.id}>
                      <td>{c.desde ? `${etiquetaJornada(c.desde, hoy)} – ` : 'Hasta '}{etiquetaJornada(c.hasta, hoy)}</td>
                      <td className={c.resultado < 0 ? 'neg' : ''}>{cop(c.resultado || 0)}</td>
                      <td>{(c.reparto || []).filter(r => r.parte).map(r => `${r.nombre.split(' ')[0]} ${cop(r.parte)}`).join(' · ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <button type="button" className="pp-btn sx-ajustes" onClick={() => setAjustes(true)}>⚙️ Socios, porcentajes y préstamos</button>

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
  const [personas, setPersonas] = useState(() => (cfg.personas || []).map(p => ({ ...p, pct: String(p.pct ?? '').replace('.', ',') })))
  const [prestamos, setPrestamos] = useState(() => (cfg.prestamos || []).map(p => ({ ...p, monto: String(p.monto ?? '') })))
  const [diaCierre, setDiaCierre] = useState(cfg.diaCierre || 'mie')
  const [reserva, setReserva] = useState(String(cfg.reserva ?? RESERVA))
  const [bloque, setBloque] = useState(String(cfg.bloque ?? BLOQUE))
  const [estado, setEstado] = useState('')
  const pct = v => Number(String(v).replace(',', '.')) || 0
  const suma = personas.reduce((a, p) => a + pct(p.pct), 0)
  const malo = suma > 100 || personas.some(p => !p.nombre.trim()) || prestamos.some(p => !p.nombre.trim() || !numero(p.monto))
  async function guardar() {
    if (malo) return
    setEstado('guardando')
    try {
      // 🛡️ Si alguien cambió los préstamos o los socios mientras esto estaba abierto, no se pisa
      // (el panel carga el local una vez; guardar con la copia vieja borraba lo nuevo · 2-dic-2026).
      if (!local.esDemo && !String(local.id || '').startsWith('demo')) {
        const fresco = await getLocalById(local.id).catch(() => null)
        const clave = x => JSON.stringify({ p: x?.prestamos || [], s: x?.personas || [] })
        if (fresco && clave(fresco.socios) !== clave(cfg)) { setEstado('viejo'); return }
      }
      await onUpdate({ socios: {
        ...cfg, activo: true, diaCierre,
        desde: cfg.desde || jornadaDe(Date.now(), local.horario),
        personas: personas.map(p => ({ id: p.id, nombre: p.nombre.trim(), email: (p.email || '').trim().toLowerCase(), pct: pct(p.pct) })),
        prestamos: prestamos.map(p => {
          const socio = personas.find(s => s.nombre.trim().toLowerCase() === p.nombre.trim().toLowerCase())
          return { id: p.id, aQuien: socio?.id || (p.aQuien && !personas.some(s => s.id === p.aQuien) ? p.aQuien : `pr_${p.id}`), nombre: p.nombre.trim(), monto: numero(p.monto), ...(p.prestadoOriginal ? { prestadoOriginal: p.prestadoOriginal } : {}) }
        }),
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
    <div className="sx">
      <section className="sx-card">
        <header className="sx-cab">
          <span className="pp-tile" aria-hidden="true">🤝</span>
          <div><h3>Socios y su parte</h3><p>De la ganancia de cada semana, a cada uno le toca su %. Lo que no se reparte queda en el negocio.</p></div>
        </header>
        <div className="sx-socios">
          {personas.map((p, i) => (
            <div key={p.id} className="sx-socio">
              <label className="pp-campo"><span>Nombre</span><input value={p.nombre} onChange={e => cambiarP(i, { nombre: e.target.value })} /></label>
              <label className="pp-campo sx-pct"><span>Su parte</span><div className="pp-plata"><input inputMode="decimal" value={p.pct} onChange={e => cambiarP(i, { pct: e.target.value.replace(/[^\d.,]/g, '') })} /><i>%</i></div></label>
              <label className="pp-campo sx-correo"><span>Correo de Google <small>(para que vea su parte)</small></span><input type="email" value={p.email || ''} onChange={e => cambiarP(i, { email: e.target.value })} /></label>
              <button type="button" className="sx-quitar" aria-label={`Quitar a ${p.nombre}`} onClick={() => setPersonas(l => l.filter((_, k) => k !== i))}>✕</button>
            </div>
          ))}
          <button type="button" className="sx-agregar" onClick={() => setPersonas(l => [...l, { id: nuevoId(), nombre: '', email: '', pct: '' }])}>＋ Agregar socio</button>
        </div>
        <div className={`sx-suma${suma > 100 ? ' neg' : ''}`}>
          <span>Socios <b>{pctTxt(suma)}</b></span><span>Negocio <b>{pctTxt(Math.max(0, 100 - suma))}</b></span>
          <i style={{ width: `${Math.min(100, suma)}%` }} aria-hidden="true" />
        </div>
      </section>

      <section className="sx-card">
        <header className="sx-cab">
          <span className="pp-tile" aria-hidden="true">🗓️</span>
          <div><h3>Cierre de la semana</h3><p>Se cierra solo ese día de madrugada, con la semana que terminó el día anterior.</p></div>
        </header>
        <div className="sx-dias" role="radiogroup" aria-label="Día del cierre">
          {DIAS.map(d => <button key={d.id} type="button" role="radio" aria-checked={diaCierre === d.id} className={diaCierre === d.id ? 'on' : ''} onClick={() => setDiaCierre(d.id)}>{d.corto}</button>)}
        </div>
      </section>

      <section className="sx-card">
        <header className="sx-cab">
          <span className="pp-tile" aria-hidden="true">🏦</span>
          <div><h3>Préstamos al local</h3><p>Mientras se deba algo, la parte de los socios se queda en el negocio. Se pagan en orden: el primero de la lista, primero.</p></div>
        </header>
        <datalist id="sx-socios">{personas.map(s => <option key={s.id} value={s.nombre} />)}</datalist>
        <div className="sx-socios">
          {prestamos.map((p, i) => (
            <div key={p.id} className="sx-socio sx-prestamo">
              <span className="sx-orden-n">{i + 1}</span>
              <label className="pp-campo"><span>¿Quién prestó?</span><input list="sx-socios" value={p.nombre} onChange={e => cambiarL(i, { nombre: e.target.value })} /></label>
              <label className="pp-campo"><span>Lo que falta pagarle</span><div className="pp-plata"><i>$</i><input inputMode="numeric" value={p.monto ? numero(p.monto).toLocaleString('es-CO') : ''} onChange={e => cambiarL(i, { monto: e.target.value })} /></div></label>
              <div className="sx-orden">
                <button type="button" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Pagarle antes">↑</button>
                <button type="button" disabled={i === prestamos.length - 1} onClick={() => mover(i, 1)} aria-label="Pagarle después">↓</button>
                <button type="button" onClick={() => setPrestamos(l => l.filter((_, k) => k !== i))} aria-label="Quitar">✕</button>
              </div>
            </div>
          ))}
          <button type="button" className="sx-agregar" onClick={() => setPrestamos(l => [...l, { id: nuevoId(), aQuien: '', nombre: '', monto: '' }])}>＋ Agregar préstamo</button>
        </div>
        <div className="pp-fila">
          <label className="pp-campo"><span>Siempre queda para surtir</span><div className="pp-plata"><i>$</i><input inputMode="numeric" value={reserva ? numero(reserva).toLocaleString('es-CO') : ''} onChange={e => setReserva(e.target.value)} /></div></label>
          <label className="pp-campo"><span>Se abona en bloques de</span><div className="pp-plata"><i>$</i><input inputMode="numeric" value={bloque ? numero(bloque).toLocaleString('es-CO') : ''} onChange={e => setBloque(e.target.value)} /></div></label>
        </div>
      </section>

      {estado === 'error' && <p className="pv-error" role="alert">No se pudo guardar. Revisa el internet.</p>}
      {estado === 'viejo' && <p className="pv-error" role="alert">Alguien cambió los socios o los préstamos mientras tenías esto abierto. Recarga la página y vuelve a hacer el cambio.</p>}
      <div className="sx-botones">
        {onCerrar && <button type="button" className="pp-btn" onClick={onCerrar}>Cancelar</button>}
        <button type="button" className="pv-cobrar" disabled={malo || estado === 'guardando'} onClick={guardar}>
          {estado === 'guardando' ? 'Guardando…' : suma > 100 ? 'Los % pasan de 100' : 'Guardar'}
        </button>
      </div>
    </div>
  )
}
