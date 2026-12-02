import { useConMenuDelDia } from '../../utils/useMinuto'
import { useEffect, useMemo, useState } from 'react'
import { comandasDe, motivoError } from '../../services/comandas'
import { cuentasNegocioDe } from '../../services/cuentas'
import { sembrarSiVacio } from '../../services/cuentasEjemplo'
import { cop } from '../../utils/money'
import { jornadaDe } from '../../utils/jornada'
import { cuentasDe } from '../../utils/cuentasDinero'
import { coloresComanda } from './comandaUtils'
import CajaVender from './CajaVender'
import CajaVentas from './CajaVentas'
import CajaGastos from './CajaGastos'
import CajaInventario from './CajaInventario'
import ContarCaja from './ContarCaja'
import FiadosCaja from './FiadosCaja'
import MoverCaja from './MoverCaja'
import { CajaCerradaAviso, AbrirCaja, CerrarCaja } from './CajaDiaria'
import { cajaDiariaDe } from '../../services/cajaDiaria'
import { usaCajaDiaria } from '../../utils/cajaDiaria'
import { usaFiado } from '../../utils/fiado'
import ImpresoraBoton, { useImpresora } from './Impresora'
import { tiene } from '../../utils/plan'
import { inventarioDe } from '../../services/inventario'
import { porAcabarse, cantidadTxt } from '../../utils/inventario'
import './Inventario.css'
import { avisarDemo } from '../../components/Demo/eventosDemo'
import './Cobro.css'
import './Caja.css'
import './CajaOscura.css'

// 💵 CAJA (guía «Cuentas del negocio» D6, D12, D22 y D29): el día del negocio, con el orden del
// POS de La Catrina —cabecera con la plata, pestañas 🛒 Vender · 🧾 Ventas · 💸 Gastos (abajo en
// el celular, arriba en el PC)—. La usan el dueño y el cajero. El cajero NO ve saldos ni ganancia:
// en la cabecera solo ve lo vendido hoy. Lo del mes (Cuentas) es solo del dueño.
//
// Reemplaza a la antigua «Comandas» (guía «Cuenta por mesa»): lo que estaba por cobrar ahora son
// las fichas de cuentas abiertas de Vender.
const VISTAS = [
  { id: 'vender', ico: '🛒', label: 'Vender' },
  { id: 'ventas', ico: '🧾', label: 'Ventas' },
  { id: 'gastos', ico: '💸', label: 'Gastos' },
  { id: 'inventario', ico: '📦', label: 'Inventario' },
]
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

// Rótulo corto y parejo para cada cuenta del resumen: los nombres largos ("Nequi / Daviplata")
// desbordaban la tarjeta. El nombre completo queda en el title.
function etiquetaCuenta(c) {
  if (c.tipo === 'efectivo') return 'En caja'
  const n = String(c.nombre || '').trim()
  return n.length > 11 || n.includes('/') ? 'Transferencias' : (n || 'Transferencias')
}

export default function AdminCaja({ local, productos, demo, usuario, esAdmin }) {
  // 🍲 El almuerzo de hoy también se vende aquí, con precio de mesa o para llevar (S21).
  const { local: localVenta, productos: productosVenta } = useConMenuDelDia(local, productos, 'personal')
  const api = useMemo(() => comandasDe(local.id, { demo }), [local.id, demo])
  const cuentasApi = useMemo(() => cuentasNegocioDe(local.id, { demo }), [local.id, demo])
  // Vista previa: historial y cuentas de ejemplo para que nada salga vacío (S8).
  useMemo(() => { if (demo) sembrarSiVacio(cuentasApi, local, productos) }, [demo, cuentasApi]) // eslint-disable-line react-hooks/exhaustive-deps
  const [vista, setVista] = useState('vender')
  const [contando, setContando] = useState(false)
  const [fiados, setFiados] = useState(false)
  const [moviendo, setMoviendo] = useState(false)
  // 🔐 Abrir y cerrar caja (guía «Abrir y cerrar caja»): opción por local.
  const conCajaDiaria = usaCajaDiaria(local)
  const cajaApi = useMemo(() => (conCajaDiaria ? cajaDiariaDe(local, cuentasApi, { demo }) : null), [conCajaDiaria, local, cuentasApi, demo])
  const [estadoCaja, setEstadoCaja] = useState(null)
  useEffect(() => cajaApi ? cajaApi.escucharEstado(setEstadoCaja, () => setEstadoCaja({ abierta: false })) : undefined, [cajaApi])
  const cajaCerrada = conCajaDiaria && estadoCaja !== null && !estadoCaja.abierta
  const [hojaCaja, setHojaCaja] = useState('') // '' | abrir | cerrar
  const [aviso, setAviso] = useState('')
  const impresora = useImpresora(local, 'caja')
  // 📦 Aviso de recarga (D8): lo que se está acabando, a la vista del dueño y del cajero.
  const conInventario = tiene(local, 'inventario')
  const [faltan, setFaltan] = useState([])
  const [verFaltan, setVerFaltan] = useState(false)
  useEffect(() => conInventario ? inventarioDe(local.id, { demo }).escucharInsumos(l => setFaltan(porAcabarse(l)), () => {}) : undefined, [conInventario, local.id, demo])
  const [porCobrar, setPorCobrar] = useState(null)
  const [errorEscucha, setErrorEscucha] = useState('')
  useEffect(() => api.escucharPorCobrar(l => { setPorCobrar(l); setErrorEscucha('') }, e => setErrorEscucha(motivoError(e))), [api])

  // Cabecera: lo vendido hoy (todos) y los saldos (solo el dueño).
  const hoy = jornadaDe(Date.now(), local.horario)
  const [dia, setDia] = useState(null)
  const [saldos, setSaldos] = useState({})
  useEffect(() => cuentasApi.escucharResumen(`d_${hoy}`, setDia, () => {}), [cuentasApi, hoy])
  // 💵 El cajero ve los saldos solo si el dueño lo dejó (Configuración › Cuentas y pagos, 1-dic-2026).
  const verSaldos = tiene(local, 'cuentas') && (esAdmin || local.cajeroVeSaldos === true)
  useEffect(() => verSaldos ? cuentasApi.escucharSaldos(setSaldos, () => {}) : undefined, [cuentasApi, verSaldos])
  const puedeMover = tiene(local, 'cuentas') && cuentasDe(local).length > 1 && (esAdmin || local.cajeroVeSaldos === true)
  const cuentasTop = cuentasDe(local).slice(0, 2)
  // 🌙 Caja oscura (guía «Cafetería en Appetic» D4): tema elegible en Apariencia. Mientras se está
  // en la Caja, el fondo de todo el panel también se oscurece; al salir vuelve a ser claro.
  const oscura = local.cajaTema === 'oscura'
  useEffect(() => {
    if (!oscura) return undefined
    document.documentElement.classList.add('caja-oscura')
    return () => document.documentElement.classList.remove('caja-oscura')
  }, [oscura])
  const abiertas = new Set((porCobrar || []).map(c => c.destino?.mesa ? `m${c.destino.mesa}` : c.id)).size

  return (
    <div className={`pv${oscura ? ' pv-oscura' : ''}`} style={coloresComanda(local).vars}>
      <header className="pv-top">
        <div className="pv-marca">
          <span className="pv-marca-logo" aria-hidden="true">
            {local.icono || local.logo ? <img src={local.icono || local.logo} alt="" /> : '🍽️'}
          </span>
          <div>
            <b>{local.nombre}</b>
            <small>Caja · {DIAS[new Date().getDay()]}</small>
          </div>
        </div>
        <div className="pv-caja">
          {verSaldos && cuentasTop.map(c => (
            <div key={c.id} className="pv-kpi" title={c.nombre}><small>{etiquetaCuenta(c)}</small><b>{cop(saldos[c.id] || 0)}</b></div>
          ))}
          <div className="pv-kpi"><small>Hoy · {dia?.nVentas || 0} {(dia?.nVentas || 0) === 1 ? 'venta' : 'ventas'}</small><b>{cop(dia?.ventas || 0)}</b></div>
          <ImpresoraBoton local={local} uso="caja" impresora={impresora} estilo={coloresComanda(local).vars} />
          {conCajaDiaria && estadoCaja?.abierta && <button type="button" className="pv-contar" onClick={() => setHojaCaja('cerrar')} aria-label="Cerrar caja" title="Cerrar caja">🔒<span>Cerrar</span></button>}
          {puedeMover && <button type="button" className="pv-contar" onClick={() => setMoviendo(true)} aria-label="Mover plata entre cuentas" title="Mover plata entre cuentas">🔁<span>Mover</span></button>}
          {usaFiado(local) && <button type="button" className="pv-contar" onClick={() => setFiados(true)} aria-label="Fiados y abonos" title="Fiados y abonos">🤝<span>Fiados</span></button>}
          {tiene(local, 'arqueo') && <button type="button" className="pv-contar" onClick={() => setContando(true)} aria-label="Contar la caja" title="Contar la caja">🧮<span>Contar</span></button>}
        </div>
      </header>

      <nav className={`pv-vistas${vista === 'vender' ? ' con-cobro' : ''}`} aria-label="Secciones de la caja">
        {VISTAS.filter(t => (t.id !== 'gastos' || tiene(local, 'gastos')) && (t.id !== 'inventario' || conInventario)).map(t => (
          <button key={t.id} type="button" className={vista === t.id ? 'on' : ''} aria-current={vista === t.id ? 'page' : undefined}
            onClick={() => { setVista(t.id); avisarDemo(`caja-${t.id}`); window.scrollTo?.({ top: 0, behavior: 'smooth' }) }}>
            <span className="pv-vistas-ico" aria-hidden="true">{t.ico}{t.id === 'vender' && abiertas > 0 && <i>{abiertas}</i>}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {errorEscucha && <p className="pv-error" role="alert">{errorEscucha}</p>}
      {faltan.length > 0 && (
        <button type="button" className="inv-aviso inv-aviso-caja" onClick={() => setVerFaltan(v => !v)} aria-expanded={verFaltan}>
          <b>📦 {faltan.length === 1 ? 'Se está acabando 1 insumo' : `Se están acabando ${faltan.length} insumos`} {verFaltan ? '▲' : '▼'}</b>
          {verFaltan && <span>{faltan.map(i => `${i.nombre}: ${cantidadTxt(i.stock, i.unidad)}`).join(' · ')}</span>}
        </button>
      )}

      {vista === 'vender' && cajaCerrada && <CajaCerradaAviso local={local} onAbrir={() => setHojaCaja('abrir')} />}
      {vista === 'vender' && (
        <CajaVender cajaCerrada={cajaCerrada} local={localVenta} productos={productosVenta} api={api} cuentasApi={cuentasApi} demo={demo} usuario={usuario} porCobrar={porCobrar} impresora={impresora} />
      )}
      {vista === 'ventas' && <CajaVentas local={local} cuentasApi={cuentasApi} usuario={usuario} esAdmin={esAdmin} impresora={impresora} />}
      {vista === 'inventario' && <CajaInventario local={local} demo={demo} />}
      {vista === 'gastos' && <CajaGastos local={local} productos={productos} cuentasApi={cuentasApi} usuario={usuario} esAdmin={esAdmin} demo={demo} />}
      {hojaCaja === 'abrir' && <AbrirCaja local={local} api={cajaApi} onCerrar={() => setHojaCaja('')} />}
      {hojaCaja === 'cerrar' && <CerrarCaja local={local} api={cajaApi} dia={dia ? { ...dia, jornada: hoy } : { jornada: hoy }} usuario={usuario} saldos={verSaldos ? saldos : null} onCerrar={() => setHojaCaja('')} />}
      {aviso && <p className="pv-ok pv-aviso-caja" role="status">{aviso}</p>}
      {moviendo && <MoverCaja local={local} cuentasApi={cuentasApi} usuario={usuario} saldos={saldos} verSaldos={verSaldos} onCerrar={msg => { setMoviendo(false); if (msg) { setAviso(msg); setTimeout(() => setAviso(''), 4000) } }} />}
      {fiados && <FiadosCaja local={local} cuentasApi={cuentasApi} usuario={usuario} onCerrar={() => setFiados(false)} />}
      {contando && <ContarCaja local={local} cuentasApi={cuentasApi} usuario={usuario} esAdmin={esAdmin} onCerrar={() => setContando(false)} />}
    </div>
  )
}
