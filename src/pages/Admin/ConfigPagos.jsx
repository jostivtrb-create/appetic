import { useRef, useState } from 'react'
import { jornadaDe } from '../../utils/jornada'
import { TIPOS_CUENTA, cuentasDe, emojiCuenta, idCuentaNueva, linkPagoValido, usaLinkPago } from '../../utils/cuentasDinero'
import { tiene } from '../../utils/plan'
import { Candado } from './PlanAvisos'
import { PanelHero, PanelCuerpo, PanelLado, PanelTarjeta, PanelSwitch, PanelGuardar, useEntrar } from './PanelPagina'
import './ConfigPagos.css'

// 💳 CONFIGURACIÓN → CUENTAS Y PAGOS (guía «Cuentas del negocio» D7, D21, D13/S12).
//   • Las cuentas de dinero del local (Efectivo, Nequi, Bold, Daviplata, el banco…): son a la vez
//     los medios de pago del cobro y los bolsillos con saldo de Cuentas. «El cliente la ve» decide
//     si sale en el checkout. Nada se borra si tiene historia: se le quita «el cliente la ve» o se
//     elimina solo si es nueva (sus ventas viejas dirían «Cuenta borrada»).
//   • ¿Usa pantalla de cocina? Sin cocina, las comandas nacen listas para cobrar.
// Diseño (guía «Diseño de pantallas del panel», 8-nov): las cuentas son la lista de la izquierda
// (en el celular, lista que entra al detalle); a la derecha, la cuenta elegida. La lógica no cambió.
export default function ConfigPagos({ local, onUpdate }) {
  const [lista, setLista] = useState(() => cuentasDe(local).map(c => ({ ...c })))
  // Lo que el dueño eligió (sin mirar el plan): si sube al Empresario, su elección sigue ahí.
  const [cocina, setCocina] = useState(local?.usaCocina !== false)
  const conCocina = tiene(local, 'cocina')
  // 🤝 Fiado (guía «Cafetería en Appetic» F4): apagado por defecto, con el Paquete Contabilidad.
  const [fiado, setFiado] = useState(local?.fiado === true)
  const conFiado = tiene(local, 'cuentas')
  // 💹 Rentabilidad por producto (F5): al anotar un gasto se dice para qué producto fue.
  const [rentab, setRentab] = useState(local?.rentabilidad === true)
  // 👥 Nómina automática (F6): se causa sola según el horario y el pago por día de cada trabajador.
  const [nominaAuto, setNominaAuto] = useState(local?.nominaAuto === true)
  // 🤝 Socios y cierre semanal (F7): se configuran en Cuentas › Socios.
  const [socios, setSocios] = useState(local?.socios?.activo === true)
  // 💵 El cajero ve cuánto hay en caja y puede mover entre cuentas (1-dic-2026).
  const [cajeroSaldos, setCajeroSaldos] = useState(local?.cajeroVeSaldos === true)
  // 🔐 Abrir y cerrar caja cada día, con base (guía «Abrir y cerrar caja» D1).
  const [cajaDiaria, setCajaDiaria] = useState(local?.cajaDiaria?.activa === true)
  const [baseCaja, setBaseCaja] = useState(String(local?.cajaDiaria?.base ?? 100000))
  const baseNum = Number(String(baseCaja).replace(/\D/g, '')) || 0
  const conLink = usaLinkPago(local) // el link de pago viene con el Paquete Domicilios
  const [nueva, setNueva] = useState({ nombre: '', tipo: 'transferencia', llave: '' })
  const [estado, setEstado] = useState('')
  // Las cuentas que ya existían no se borran desde aquí (sus ventas y su saldo quedarían «Cuenta
  // borrada»). Incluye el Efectivo implícito de un local que nunca configuró cuentas (auditoría H7).
  const originales = new Set(cuentasDe(local).map(c => c.id))
  const entrar = useEntrar()
  const [sel, setSel] = useState(() => cuentasDe(local)[0]?.id || 'nueva')
  const elegir = id => { setSel(id); entrar.abrir() }
  const foto = JSON.stringify({ lista, cocina, fiado, rentab, nominaAuto, socios, cajeroSaldos, cajaDiaria, baseCaja })
  const inicial = useRef(foto)
  const sinGuardar = foto !== inicial.current

  const cambiar = (id, cambios) => { setLista(l => l.map(c => c.id === id ? { ...c, ...cambios } : c)); setEstado('') }
  const mover = (i, d) => setLista(l => { const n = [...l]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); return n })
  function agregar(e) {
    e.preventDefault()
    if (!nueva.nombre.trim()) return
    const id = idCuentaNueva(nueva.nombre, lista)
    setLista(l => [...l, { id, nombre: nueva.nombre.trim(), tipo: nueva.tipo, alCliente: true, ...(nueva.llave.trim() ? { llave: nueva.llave.trim() } : {}) }])
    setSel(id)
    setNueva({ nombre: '', tipo: 'transferencia', llave: '' })
    setEstado('')
  }

  const sinNombre = lista.some(c => !c.nombre.trim())
  const linkMalo = conLink && lista.some(c => c.tipo !== 'efectivo' && c.link?.trim() && !linkPagoValido(c.link))
  const ningunaCliente = !lista.some(c => c.alCliente)
  async function guardar() {
    if (sinNombre || ningunaCliente || linkMalo) return
    setEstado('guardando')
    try {
      const pagos = lista.map(c => ({
        id: c.id, nombre: c.nombre.trim(), tipo: c.tipo, alCliente: c.alCliente !== false,
        ...(c.llave?.trim() ? { llave: c.llave.trim() } : {}),
        ...(c.tipo !== 'efectivo' && c.link?.trim() ? { link: c.link.trim() } : {}),
      }))
      const desdeSocios = socios && !local?.socios?.desde ? { desde: jornadaDe(Date.now(), local?.horario) } : {}
      const comunes = { pagos, usaCocina: cocina, fiado: conFiado && fiado, rentabilidad: conFiado && rentab,
        nominaAuto: conFiado && nominaAuto,
        cajeroVeSaldos: conFiado && cajeroSaldos,
        cajaDiaria: { activa: conFiado && cajaDiaria, base: baseNum },
        // Desde cuándo se causa: el día que se prende (no se inventa nómina hacia atrás).
        ...(conFiado && nominaAuto && local?.nominaAuto !== true ? { nominaAutoDesde: jornadaDe(Date.now(), local?.horario) } : {}) }
      // 🛡️ De socios SOLO se escribe el interruptor (y el «desde»), campo por campo: escribir el objeto
      // entero con la copia que el panel cargó al abrir borraba los préstamos que se cambiaron después
      // (pasó el 2-dic-2026 con el préstamo de Perros Criollos).
      await onUpdate(
        { ...comunes, socios: { ...(local?.socios || {}), activo: conFiado && socios, ...desdeSocios } },
        { ...comunes, 'socios.activo': conFiado && socios, ...(desdeSocios.desde ? { 'socios.desde': desdeSocios.desde } : {}) },
      )
      inicial.current = foto
      setEstado('ok')
    } catch { setEstado('error') }
  }

  const c = lista.find(x => x.id === sel)
  const i = lista.findIndex(x => x.id === sel)
  const tipoDe = x => TIPOS_CUENTA.find(t => t.id === x.tipo)?.nombre || 'Otra'
  const alCliente = lista.filter(x => x.alCliente).length
  const titulo = c ? c.nombre || 'Cuenta sin nombre' : sel === 'cocina' ? 'Cocina' : sel === 'fiado' ? 'Fiado' : sel === 'rentab' ? 'Rentabilidad por producto' : sel === 'nomina' ? 'Nómina automática' : sel === 'socios' ? 'Socios y cierre semanal' : sel === 'cajero' ? 'El cajero y la plata' : sel === 'cajadiaria' ? 'Abrir y cerrar caja' : 'Nueva cuenta'
  const problema = sinNombre ? 'Ponle nombre a todas las cuentas.' : ningunaCliente ? 'Deja al menos una cuenta que el cliente vea al pedir.' : linkMalo ? 'Revisa los links de pago: deben empezar por https://' : ''

  return (
    <div className={`cp cp2${entrar.abierto ? ' pp-dentro' : ''}`}>
      <PanelHero icono="💳" titulo="Cuentas y pagos" sub="Dónde entra la plata de cada venta y cómo te puede pagar el cliente" chips={[
        { t: `${lista.length} ${lista.length === 1 ? 'cuenta' : 'cuentas'}` },
        { t: `👁 ${alCliente} las ve el cliente`, tono: alCliente ? null : 'aviso' },
        conCocina ? { t: cocina ? '🍳 Con pantalla de cocina' : '🍳 Sin cocina: se cobra al tomar' } : null,
      ]} />

      <PanelCuerpo entrar={entrar} titulo={titulo} lado={
        <PanelLado icono="💳" titulo="Tus cuentas" sel={sel} onSel={elegir} grupos={[
          { items: lista.map(x => ({
            id: x.id, icono: emojiCuenta(x), nombre: x.nombre || 'Sin nombre',
            nota: `${tipoDe(x)} · ${x.alCliente ? '👁 la ve el cliente' : 'solo para ti'}${x.link ? ' · 🔗' : ''}`,
            tono: !x.nombre.trim() ? 'aviso' : x.alCliente ? null : 'off',
          })) },
          { items: [{ id: 'nueva', icono: '＋', nombre: 'Nueva cuenta', nota: 'Bold, Daviplata, Bancolombia…' }] },
          { titulo: 'Ajustes', items: [{ id: 'cocina', icono: '🍳', nombre: 'Cocina', nota: !conCocina ? 'Paquete Cocina' : cocina ? 'Usamos la pantalla de cocina' : 'Sin pantalla de cocina' },
            { id: 'fiado', icono: '🤝', nombre: 'Fiado', nota: !conFiado ? 'Paquete Contabilidad' : fiado ? 'Se puede fiar en la Caja' : 'Apagado' },
            { id: 'rentab', icono: '💹', nombre: 'Rentabilidad por producto', nota: !conFiado ? 'Paquete Contabilidad' : rentab ? 'Los gastos se asignan a un producto' : 'Apagado' },
            { id: 'nomina', icono: '👥', nombre: 'Nómina automática', nota: !conFiado ? 'Paquete Contabilidad' : nominaAuto ? 'Se anota sola según el horario' : 'Apagado' },
            { id: 'socios', icono: '🤝', nombre: 'Socios y cierre semanal', nota: !conFiado ? 'Paquete Contabilidad' : socios ? 'Reparto cada semana' : 'Apagado' },
            { id: 'cajero', icono: '💵', nombre: 'El cajero y la plata', nota: !conFiado ? 'Paquete Contabilidad' : cajeroSaldos ? 'Ve la caja y mueve plata' : 'No ve los saldos' },
            { id: 'cajadiaria', icono: '🔐', nombre: 'Abrir y cerrar caja', nota: !conFiado ? 'Paquete Contabilidad' : cajaDiaria ? `Cada día · base $${baseNum.toLocaleString('es-CO')}` : 'Apagado' }] },
        ]} />
      }>
        {c && (
          <PanelTarjeta icono={emojiCuenta(c)} titulo={<>Cuenta: <em>{c.nombre || 'sin nombre'}</em></>}
            sub="Donde entra la plata. El cajero la escoge al cobrar y en Cuentas ves cuánto hay."
            acciones={<>
              <span className="cp2-orden" role="group" aria-label="Orden">
                <button type="button" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
                <button type="button" disabled={i === lista.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
              </span>
              {!originales.has(c.id) && lista.length > 1 && (
                <button type="button" className="pp-btn cp2-quitar" onClick={() => { setLista(l => l.filter(x => x.id !== c.id)); setSel(lista[0]?.id === c.id ? lista[1]?.id : lista[0]?.id) }}>🗑 Quitar</button>
              )}
            </>}>
            <div className="pp-grid cp2-grid">
              <div className="pp-sub">
                <label className="pp-campo"><span>Nombre</span>
                  <input value={c.nombre} maxLength={30} onChange={e => cambiar(c.id, { nombre: e.target.value })} placeholder="Ej: Nequi" />
                </label>
                <div className="pp-campo"><span>Tipo</span>
                  <div className="cp2-tipos" role="radiogroup" aria-label="Tipo de cuenta">
                    {TIPOS_CUENTA.map(t => (
                      <button key={t.id} type="button" role="radio" aria-checked={c.tipo === t.id} className={c.tipo === t.id ? 'on' : ''} onClick={() => cambiar(c.id, { tipo: t.id })}>
                        <span aria-hidden="true">{t.emoji}</span>{t.nombre}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="pp-sub">
                {c.tipo === 'transferencia' && (
                  <label className="pp-campo"><span>Número o llave <small>(opcional)</small></span>
                    <input placeholder="Ej: 3001234567" value={c.llave || ''} maxLength={40} onChange={e => cambiar(c.id, { llave: e.target.value })} />
                  </label>
                )}
                {c.tipo !== 'efectivo' && (conLink ? (
                  <label className="pp-campo"><span>🔗 Link de pago <small>(opcional)</small></span>
                    <input type="url" inputMode="url" placeholder="https://…" value={c.link || ''} maxLength={300} className={c.link?.trim() && !linkPagoValido(c.link) ? 'cp2-mal' : ''} onChange={e => cambiar(c.id, { link: e.target.value })} />
                    {c.link?.trim() && !linkPagoValido(c.link) && <small className="cp-link-mal">Pega el link completo, que empiece por https://</small>}
                    <small className="cp2-ayuda">Bold, Wompi, Mercado Pago, tu banco… Si el cliente escoge esta cuenta, le sale el botón para pagar con tu link y subir el comprobante.</small>
                  </label>
                ) : <Candado local={local} funcion="domicilios" titulo="Los links de pago (con comprobante del cliente)" compacto />)}
                <PanelSwitch titulo="👁 El cliente la ve al pedir" texto={c.alCliente ? 'Sale en el menú para escoger cómo paga.' : 'Solo la usas tú (por ejemplo, el banco donde consignas).'}
                  checked={c.alCliente} onChange={v => cambiar(c.id, { alCliente: v })} />
              </div>
            </div>
            <p className="pp-ayuda">La primera de la lista sale marcada cuando el cliente pide. Las cuentas que ya tienen ventas no se pueden borrar (su historia quedaría sin nombre): si ya no la usas, apaga «El cliente la ve».</p>
          </PanelTarjeta>
        )}

        {sel === 'nueva' && (
          <PanelTarjeta icono="＋" titulo="Nueva cuenta" sub="Agrega otra forma de recibir plata: Bold, Daviplata, el banco…">
            <form className="pp-sub cp2-nueva" onSubmit={agregar}>
              <label className="pp-campo"><span>Nombre</span>
                <input placeholder="Ej: Bold" value={nueva.nombre} maxLength={30} onChange={e => setNueva(n => ({ ...n, nombre: e.target.value }))} autoFocus />
              </label>
              <div className="pp-campo"><span>Tipo</span>
                <div className="cp2-tipos" role="radiogroup" aria-label="Tipo de la nueva cuenta">
                  {TIPOS_CUENTA.map(t => (
                    <button key={t.id} type="button" role="radio" aria-checked={nueva.tipo === t.id} className={nueva.tipo === t.id ? 'on' : ''} onClick={() => setNueva(n => ({ ...n, tipo: t.id }))}>
                      <span aria-hidden="true">{t.emoji}</span>{t.nombre}
                    </button>
                  ))}
                </div>
              </div>
              <button className="btn btn-primary" disabled={!nueva.nombre.trim()}>＋ Agregar cuenta</button>
            </form>
          </PanelTarjeta>
        )}

        {sel === 'cocina' && (
          <PanelTarjeta icono="🍳" titulo="Cocina" sub="Cómo pasan los pedidos antes de cobrarse.">
            <div className="pp-sub">
              {!conCocina ? <Candado local={local} funcion="cocina" compacto /> : (
                <PanelSwitch titulo="Usamos la pantalla de cocina" checked={cocina} onChange={v => { setCocina(v); setEstado('') }}
                  texto="Los pedidos pasan por la Cocina y se cobran cuando salen. Si la apagas, cada pedido queda listo para cobrar apenas se toma (ideal para un tráiler o un mostrador)." />
              )}
            </div>
          </PanelTarjeta>
        )}

        {sel === 'fiado' && (
          <PanelTarjeta icono="🤝" titulo="Fiado" sub="Vender a crédito y que la persona pague después.">
            <div className="pp-sub">
              {!conFiado ? <Candado local={local} funcion="cuentas" compacto /> : (
                <PanelSwitch titulo="Se puede fiar en la Caja" checked={fiado} onChange={v => { setFiado(v); setEstado('') }}
                  texto="Al cobrar aparece «🤝 Fiado»: escribes a quién y la venta queda en su cuenta. En la Caja, el botón 🤝 muestra quién debe y deja registrar los abonos (entran a Efectivo o a la cuenta que elijas)." />
              )}
            </div>
          </PanelTarjeta>
        )}

        {sel === 'rentab' && (
          <PanelTarjeta icono="💹" titulo="Rentabilidad por producto" sub="Cuánto te deja de verdad cada producto.">
            <div className="pp-sub">
              {!conFiado ? <Candado local={local} funcion="cuentas" compacto /> : (
                <PanelSwitch titulo="Asignar los gastos a un producto" checked={rentab} onChange={v => { setRentab(v); setEstado('') }}
                  texto="Al anotar un gasto en la Caja eliges para qué producto fue (o «Varios», o repartirlo entre varios). En Cuentas › Mes ves lo vendido de cada producto menos lo que se compró para él." />
              )}
            </div>
          </PanelTarjeta>
        )}

        {sel === 'nomina' && (
          <PanelTarjeta icono="👥" titulo="Nómina automática" sub="Que el sueldo de cada día se anote solo.">
            <div className="pp-sub">
              {!conFiado ? <Candado local={local} funcion="cuentas" compacto /> : (
                <PanelSwitch titulo="Anotar la nómina sola cada día" checked={nominaAuto} onChange={v => { setNominaAuto(v); setEstado('') }}
                  texto="En Cuentas › Nómina le pones a cada persona cuánto gana por día. Cada madrugada se anota lo de ayer a quien el Horario dice que trabajó: cuenta como costo de ese día y queda «le debes $X». Cuando le pagas, sale de la caja y baja lo que le debes." />
              )}
            </div>
          </PanelTarjeta>
        )}

        {sel === 'socios' && (
          <PanelTarjeta icono="🤝" titulo="Socios y cierre semanal" sub="Para negocios con varios dueños.">
            <div className="pp-sub">
              {!conFiado ? <Candado local={local} funcion="cuentas" compacto /> : (
                <PanelSwitch titulo="Repartir la ganancia cada semana" checked={socios} onChange={v => { setSocios(v); setEstado('') }}
                  texto="Cada semana, de madrugada, se cierra sola: a cada socio le queda su parte «por entregar» y, si el local debe préstamos, se abonan. Los socios, sus % y los préstamos se ponen en Cuentas › Socios." />
              )}
            </div>
          </PanelTarjeta>
        )}

        {sel === 'cajero' && (
          <PanelTarjeta icono="💵" titulo="El cajero y la plata" sub="Qué puede ver y hacer quien atiende la caja.">
            <div className="pp-sub">
              {!conFiado ? <Candado local={local} funcion="cuentas" compacto /> : (
                <PanelSwitch titulo="El cajero ve cuánto hay en caja" checked={cajeroSaldos} onChange={v => { setCajeroSaldos(v); setEstado('') }}
                  texto="Arriba en la Caja ve cuánto hay en Efectivo y en Nequi, y puede usar 🔁 Mover para pasar plata entre ellas. Apagado, solo ve lo vendido hoy y cuenta la caja a ciegas." />
              )}
            </div>
          </PanelTarjeta>
        )}

        {sel === 'cajadiaria' && (
          <PanelTarjeta icono="🔐" titulo="Abrir y cerrar caja" sub="Cada día se abre con una base y se cierra contando.">
            <div className="pp-sub">
              {!conFiado ? <Candado local={local} funcion="cuentas" compacto /> : (
                <>
                  <PanelSwitch titulo="Abrir y cerrar la caja cada día" checked={cajaDiaria} onChange={v => { setCajaDiaria(v); setEstado('') }}
                    texto="Para cobrar hay que abrir la caja contando la base. Al cerrar se cuenta el efectivo y se escribe lo que dice Nequi: Appetic dice si cuadra, ajusta la caja, deja la base para mañana y anota lo que se entrega. Los pedidos siguen entrando con la caja cerrada." />
                  {cajaDiaria && (
                    <label className="pp-campo"><span>Base de cada día</span>
                      <div className="pp-plata"><i>$</i><input inputMode="numeric" value={baseCaja ? baseNum.toLocaleString('es-CO') : ''} onChange={e => { setBaseCaja(e.target.value); setEstado('') }} /></div>
                    </label>
                  )}
                </>
              )}
            </div>
          </PanelTarjeta>
        )}

        <PanelGuardar sinGuardar={sinGuardar} estado={estado} problema={problema} onGuardar={guardar} />
      </PanelCuerpo>
    </div>
  )
}
