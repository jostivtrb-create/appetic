import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { storage } from '../config/firebase'
import { comprimirImagen } from '../utils/imageCompressor'

// 📷 Sube la foto de un producto (comprimida) y devuelve su URL pública.
export async function subirFotoProducto(localId, productoId, file) {
  const { blob, tipo, ext } = await comprimirImagen(file)
  const ruta = `locales/${localId}/productos/${productoId}.${ext}`
  const r = ref(storage, ruta)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}

// 📋 Sube la INFOGRAFÍA de la receta de un producto (cómo se prepara; se ve en la Caja manteniendo
// presionado el producto · guía «Cafetería en Appetic» F2). Vertical y con texto: se comprime menos.
export async function subirRecetaProducto(localId, productoId, file) {
  const { blob, tipo, ext } = await comprimirImagen(file, { maxLado: 1800 })
  const ruta = `locales/${localId}/recetas/${productoId}-${Date.now()}.${ext}`
  const r = ref(storage, ruta)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}

// 🧾 Sube la FOTO DE LA FACTURA de una compra (guía «Registrar gasto» D7). Se comprime poco: tiene letra.
export async function subirFactura(localId, gastoId, file) {
  const { blob, tipo, ext } = await comprimirImagen(file, { maxLado: 2000 })
  const r = ref(storage, `locales/${localId}/facturas/${gastoId}.${ext}`)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}

// 🖼️ Sube el BANNER del local (horizontal, se comprime más ancho) y devuelve su URL.
export async function subirBanner(localId, file) {
  const { blob, tipo, ext } = await comprimirImagen(file, { maxLado: 1400 })
  const ruta = `locales/${localId}/banner.${ext}`
  const r = ref(storage, ruta)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}

// 🏷️ Logo del local (guía «Combos, orden y apariencia» D6). Nombre con fecha: el navegador y el
// service worker no se quedan con el viejo en caché. WebP guarda la transparencia del PNG.
export async function subirLogo(localId, file) {
  const { blob, tipo, ext } = await comprimirImagen(file, { maxLado: 800, calidad: 0.9 })
  const r = ref(storage, `locales/${localId}/logo-${Date.now().toString(36)}.${ext}`)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}

// 🧀 Sube la foto de una OPCIÓN (topping/salsa) de un grupo y devuelve su URL.
// Misma carpeta del local (locales/{localId}/...), subcarpeta opciones/.
export async function subirFotoOpcion(localId, grupoId, opcId, file) {
  const { blob, tipo, ext } = await comprimirImagen(file)
  const ruta = `locales/${localId}/opciones/${grupoId}-${opcId}.${ext}`
  const r = ref(storage, ruta)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}

// 🔗 Sube la foto de un plato u opción de un MENÚ EXTERNO (el menú no vive en
// Appetic, pero sus fotos sí). `clave` es la misma con la que se guarda en
// `local.fotosExternas` ("combo-<id>", "opcion-<id>"…).
export async function subirFotoExterna(localId, clave, file) {
  const { blob, tipo, ext } = await comprimirImagen(file)
  const ruta = `locales/${localId}/externas/${clave}.${ext}`
  const r = ref(storage, ruta)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}

// 📺 Imagen de un ANUNCIO de la pantalla de TV (se ve a pantalla completa: más ancha).
export async function subirImagenAnuncio(localId, anuncioId, file) {
  const { blob, tipo, ext } = await comprimirImagen(file, { maxLado: 1600 })
  const ruta = `locales/${localId}/anuncios/${anuncioId}-${Date.now()}.${ext}`
  const r = ref(storage, ruta)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}

// 🍲 Foto del MENÚ DEL DÍA (con foto pasa en grande por el TV).
export async function subirFotoMenuDelDia(localId, file) {
  const { blob, tipo, ext } = await comprimirImagen(file, { maxLado: 1400 })
  const ruta = `locales/${localId}/menu-del-dia-${Date.now()}.${ext}`
  const r = ref(storage, ruta)
  await uploadBytes(r, blob, { contentType: tipo })
  return await getDownloadURL(r)
}
