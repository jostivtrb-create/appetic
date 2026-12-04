import React from 'react'

// 🧯 Red de seguridad: si una pantalla se cae, en vez de quedar en blanco se ve qué pasó y un botón
// para recargar. El mensaje del error sale en pequeño para poder mandarlo en una captura
// (Camilo, 4-dic-2026: «al entrar en meseros se queda la pantalla en blanco»).
export default class PantallaError extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('Appetic: una pantalla se cayó', error, info?.componentStack) }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const donde = (typeof window !== 'undefined' && window.location.pathname) || ''
    return (
      <div role="alert" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, background: 'var(--bg, #FFFBF4)', color: 'var(--text, #2A211C)', fontFamily: 'var(--font, system-ui)' }}>
        <div style={{ maxWidth: 420, width: '100%', display: 'grid', gap: 12, textAlign: 'center' }}>
          <div style={{ fontSize: 40 }} aria-hidden="true">😕</div>
          <h1 style={{ fontSize: 20, fontWeight: 900, margin: 0 }}>Esta pantalla no cargó</h1>
          <p style={{ margin: 0, fontSize: 14.5, color: 'var(--text-soft, #6E635B)' }}>Recarga para intentar de nuevo. Si vuelve a pasar, manda una captura de esta pantalla.</p>
          <button type="button" onClick={() => window.location.reload()} style={{ font: 'inherit', fontWeight: 900, fontSize: 16, padding: '13px 16px', borderRadius: 14, border: 0, cursor: 'pointer', background: 'var(--brand-orange, #E8792B)', color: '#fff' }}>Recargar</button>
          <code style={{ fontSize: 11.5, color: 'var(--text-faint, #A89E94)', wordBreak: 'break-word' }}>{donde} · {String(error?.message || error).slice(0, 300)}</code>
        </div>
      </div>
    )
  }
}
