import { useEffect, useMemo, useState } from 'react'
import { inventarioDe, motivoErrorInventario } from '../../services/inventario'
import { cantidadTxt, estadoInsumo } from '../../utils/inventario'
import './Inventario.css'

// 📦 INVENTARIO EN LA CAJA (pedido de Camilo, 2-dic-2026; así era el POS de antes): quien atiende
// ve lo que hay de cada insumo, SOLO para mirar —sin editar, sin costos—, para estar pendiente de
// que todo cuadre. Lo que se está acabando sale primero. Editar sigue en Panel › Inventario.
const ESTADO = { ok: { t: 'Bien', c: 'ok' }, bajo: { t: 'Por acabarse', c: 'bajo' }, agotado: { t: 'Agotado', c: 'agotado' } }
const ORDEN = { agotado: 0, bajo: 1, ok: 2 }

export default function CajaInventario({ local, demo }) {
  const [insumos, setInsumos] = useState(null)
  const [error, setError] = useState('')
  const [buscar, setBuscar] = useState('')
  useEffect(() => inventarioDe(local.id, { demo }).escucharInsumos(l => { setInsumos(l); setError('') }, e => setError(motivoErrorInventario(e))), [local.id, demo])
  const lista = useMemo(() => {
    const q = buscar.trim().toLowerCase()
    return (insumos || [])
      .filter(i => i.activo !== false && (!q || String(i.nombre || '').toLowerCase().includes(q)))
      .sort((a, b) => (ORDEN[estadoInsumo(a)] - ORDEN[estadoInsumo(b)]) || String(a.nombre).localeCompare(String(b.nombre), 'es'))
  }, [insumos, buscar])
  return (
    <div className="pv-panel inv">
      <div className="pv-panel-cab"><h2 className="pv-panel-titulo">📦 Lo que hay</h2></div>
      {error && <p className="pv-error" role="alert">{error}</p>}
      <input className="inv-buscar" placeholder="Buscar insumo…" value={buscar} onChange={e => setBuscar(e.target.value)} />
      <div className="pv-card inv-lista">
        {insumos === null ? <p className="pv-vacio">Cargando…</p>
          : !lista.length ? <p className="pv-vacio">{buscar ? 'Nada con ese nombre.' : 'Todavía no hay insumos.'}</p>
            : lista.map(i => {
              const e = ESTADO[estadoInsumo(i)]
              const tope = Math.max(Number(i.minimo) * 3, Number(i.stock), 1)
              return (
                <div key={i.id} className="inv-fila">
                  <span className="inv-fila-nombre"><b>{i.nombre}</b>{i.minimo ? <small>mínimo {cantidadTxt(i.minimo, i.unidad)}</small> : null}</span>
                  <span className="inv-fila-stock">
                    <b>{cantidadTxt(i.stock, i.unidad)}</b>
                    <span className={`inv-barra ${e.c}`}><i style={{ width: `${Math.max(0, Math.min(100, (Number(i.stock) / tope) * 100))}%` }} /></span>
                  </span>
                  <span className={`inv-chip ${e.c}`}>{e.t}</span>
                </div>
              )
            })}
      </div>
      <p className="pv-nota">Solo para mirar. Cada venta descuenta sola lo que diga la receta; las compras suman desde 💸 Gastos.</p>
    </div>
  )
}
