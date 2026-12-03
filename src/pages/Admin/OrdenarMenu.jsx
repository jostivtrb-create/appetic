import { useState } from 'react'
import ImagenApp from '../../components/Imagen/ImagenApp'
import { Ventana } from './CatalogoCategorias'

// ↕️ ORDENAR EL MENÚ (guía «Combos, orden y apariencia», D4-D5). Antes el orden se cambiaba
// arrastrando una manija «⠿» chiquita (y las categorías solo en el PC o dejándolas oprimidas):
// Camilo no lo encontró. Aquí todo se toca: ▲▼ en cada categoría y, al abrirla, en cada producto.
// Cada toque se guarda solo (el menú del cliente cambia en vivo).
export default function OrdenarMenu({ categorias, productos, onReorderCategorias, onReorderProductos, onCerrar }) {
  const [abierta, setAbierta] = useState(null) // id de la categoría con sus productos a la vista
  const porOrden = l => [...l].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
  const de = id => porOrden(productos.filter(p => p.categoria === id))

  function moverCat(i, dir) {
    const j = i + dir
    if (j < 0 || j >= categorias.length) return
    const n = categorias.slice()
    ;[n[i], n[j]] = [n[j], n[i]]
    onReorderCategorias?.(n)
  }
  function moverProd(lista, i, dir) {
    const j = i + dir
    if (j < 0 || j >= lista.length) return
    const ids = lista.map(p => p.id)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    onReorderProductos?.(ids)
  }
  const Flechas = ({ i, n, mover, nombre }) => (
    <span className="om-flechas">
      <button type="button" disabled={i === 0} onClick={() => mover(-1)} aria-label={`Subir ${nombre}`}>▲</button>
      <button type="button" disabled={i === n - 1} onClick={() => mover(1)} aria-label={`Bajar ${nombre}`}>▼</button>
    </span>
  )

  return (
    <Ventana titulo="↕️ Ordenar el menú" onCerrar={onCerrar} ancho={520} pie={<button type="button" className="btn btn-primary om-listo" onClick={onCerrar}>Listo</button>}>
      <p className="cm-texto">Sube o baja con <b>▲▼</b>. Toca una categoría para ordenar sus productos. Se guarda solo y tus clientes lo ven así.</p>
      <ol className="om-lista">
        {categorias.map((cat, i) => {
          const prods = de(cat.id)
          const on = abierta === cat.id
          return (
            <li key={cat.id} className={`om-cat${on ? ' on' : ''}`}>
              <div className="om-fila">
                <button type="button" className="om-nombre" onClick={() => setAbierta(on ? null : cat.id)} aria-expanded={on}>
                  <span className="om-n">{i + 1}</span>
                  <span className="om-emoji" aria-hidden="true">{cat.emoji || '🍽️'}</span>
                  <b>{cat.nombre}</b>
                  <small>{prods.length} {prods.length === 1 ? 'producto' : 'productos'} {prods.length > 1 ? (on ? '▴' : '▾') : ''}</small>
                </button>
                <Flechas i={i} n={categorias.length} mover={d => moverCat(i, d)} nombre={cat.nombre} />
              </div>
              {on && prods.length > 1 && (
                <ol className="om-prods">
                  {prods.map((p, k) => (
                    <li key={p.id} className="om-fila om-prod">
                      <span className="om-foto"><ImagenApp className="ap-item-foto-img" src={p.foto} alt="" /></span>
                      <span className="om-pnom">{p.nombre}</span>
                      <Flechas i={k} n={prods.length} mover={d => moverProd(prods, k, d)} nombre={p.nombre} />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          )
        })}
      </ol>
    </Ventana>
  )
}
