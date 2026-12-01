// ☕ ALL IN · CAFÉ BAR MIRADOR — la cafetería del Mirador el Monumento (antes «La Catrina» dentro
// de Registro Infiniity) · datos del local (fuente única de verdad).
//
// Guía: .mega-cuestionario/Guía para la Cafetería en Appetic.md
//
// Este mismo archivo lo usan:
//   • La vista previa en DEV            (?preview=1 · src/preview.js)
//   • El alta real en producción        (scripts/seed-all-in-mirador.mjs)
//
// ⚠️ El MENÚ de aquí es PROVISIONAL, solo para ver la Caja en la vista previa. El menú real
//    (platos, recetas, insumos, existencias e historia) llega con la migración desde Infiniity
//    (fase F9 de la guía), que lee `catrina_platos`, `catrina_insumos`, etc.
//
// Estética: la del POS «All In» que ya usan — espresso oscuro y dorado. La Caja va en el tema
// «Caja oscura» (cajaTema) con el dorado como color del local.

export const SLUG = 'all-in-mirador'

// Los 4 son dueños (guía D14): Stiven, Camilo, Gabriel y Jonathan.
export const ADMINS = [
  'jostivtrb@gmail.com',
  'camilomoreno0426@gmail.com',
  'gabrielandrescv25@gmail.com',
  'todypan777@gmail.com',
]

export const MIRADOR_LOCAL = {
  id: SLUG,
  slug: SLUG,
  nombre: 'All In · Café Bar Mirador',
  descripcion: 'Café, bebidas y antojos en el Mirador el Monumento',
  whatsapp: '573208435143', // por defecto, hasta que den el del local
  logo: '',
  icono: '',
  banner: '',
  tema: {
    primary: '#E8C47C',       // dorado del POS All In
    primaryStrong: '#C79D4F',
    primarySoft: '#F0D08E',
    onPrimary: '#1A1408',     // texto casi negro sobre el dorado
    accent: '#E8C47C',
    bg: '#16120E',            // espresso
  },
  cajaTema: 'oscura',
  horario: { abre: '00:00', cierra: '00:00' },
  recoger: true,
  domicilio: { activo: false, maxKm: 3, tarifas: {} },
  // Las dos cajas de hoy: Efectivo y Nequi (el número y titular se ponen en Cuentas y pagos).
  pagos: [
    { id: 'efectivo', nombre: 'Efectivo', tipo: 'efectivo' },
    { id: 'nequi', nombre: 'Nequi', tipo: 'transferencia', llave: '' },
  ],
  categorias: [
    { id: 'cafe', nombre: 'Café', emoji: '☕' },
    { id: 'bebida', nombre: 'Bebidas', emoji: '🥤' },
    { id: 'panaderia', nombre: 'Panadería', emoji: '🥐' },
    { id: 'entrada', nombre: 'Entradas', emoji: '🌭' },
    { id: 'principal', nombre: 'Asados', emoji: '🍖' },
    { id: 'otro', nombre: 'Otros', emoji: '🍫' },
  ],
  etiquetas: ['cafe'],
  admins: ADMINS,
  // Todos los paquetes, en cortesía (sin vencimiento ni cobro).
  suscripcion: { plan: 'empresario', estado: 'cortesia' },
  enBuscador: false,
  usaCocina: false,
  fiado: true,          // 🤝 hoy fían (Deuda) y reciben abonos
  rentabilidad: true,   // 💹 cada compra dice para qué producto
  cajaDiaria: { activa: true, base: 100000 }, // 🔐 abrir y cerrar caja cada día (pedido de Camilo)
  cajeroVeSaldos: true, // 💵 quien atiende ve Efectivo y Nequi y puede moverlos (como el POS de Infiniity)
  nominaAuto: true,     // 👥 la nómina diaria se anota sola según el horario
  nominaAutoDesde: '2026-12-01',
  // 🤝 Los 4 socios al 12,5 % (el otro 50 % queda en el negocio), cierre los miércoles de madrugada.
  //    Los préstamos y lo ya abonado llegan con la migración (catrina_config/ajustes.prestamos).
  socios: {
    activo: true, desde: '2026-11-25', diaCierre: 'mie', reserva: 500000, bloque: 100000,
    personas: [
      { id: 'stiven', nombre: 'Stiven', email: 'jostivtrb@gmail.com', pct: 12.5 },
      { id: 'camilo', nombre: 'Camilo', email: 'camilomoreno0426@gmail.com', pct: 12.5 },
      { id: 'gabriel', nombre: 'Gabriel', email: 'gabrielandrescv25@gmail.com', pct: 12.5 },
      { id: 'jonathan', nombre: 'Jonathan', email: 'todypan777@gmail.com', pct: 12.5 },
    ],
    prestamos: [],
  },
  menuVersion: 1,
}

// PROVISIONAL (ver arriba). Cuando llegue la migración, esto se reemplaza por el menú real.
const p = (id, categoria, nombre, precio, orden, emoji) =>
  ({ id, categoria, nombre, precio, orden, emoji, descripcion: '', foto: '', disponible: true })
export const MIRADOR_PRODUCTOS = [
  p('tinto', 'cafe', 'Tinto', 2000, 1, '☕'),
  p('capuchino', 'cafe', 'Capuchino', 5000, 2, '☕'),
  p('americano', 'cafe', 'Americano', 3500, 3, '☕'),
  p('aromatica', 'bebida', 'Aromática', 2500, 4, '🍵'),
  p('limonada', 'bebida', 'Limonada', 5000, 5, '🍋'),
  p('gaseosa', 'bebida', 'Gaseosa', 3500, 6, '🥤'),
  p('pandebono', 'panaderia', 'Pandebono', 2500, 7, '🥐'),
  p('croissant', 'panaderia', 'Croissant', 4500, 8, '🥐'),
  p('choripan', 'entrada', 'Choripán', 8000, 9, '🌭'),
  p('arepa-chorizo', 'entrada', 'Arepa con chorizo', 7000, 10, '🫓'),
  p('asado-personal', 'principal', 'Asado Personal', 29000, 11, '🍖'),
  p('brownie', 'otro', 'Brownie', 5000, 12, '🍫'),
]
