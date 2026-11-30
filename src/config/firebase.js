// 🔥 Inicialización de Firebase (Appetic)
// Las claves vienen de variables de entorno (.env) — ver .env.example
import { initializeApp } from 'firebase/app'
import { initializeFirestore, persistentLocalCache, persistentSingleTabManager, memoryLocalCache } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getAuth, GoogleAuthProvider, setPersistence, browserLocalPersistence } from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)

// 📡 Vender sin señal (guía «Cafetería en Appetic» D9 · F3): en el PANEL, Firestore guarda una copia
// en el aparato y deja anotar ventas y gastos sin internet; se suben solas al volver la señal.
// Una sola pestaña (sin «tab manager» compartido: lección de TodyPan / Solucion_Ingreso); si el
// panel ya está abierto en otra pestaña, esta queda en memoria como antes. El menú de los clientes
// no cambia (sigue en memoria).
const enPanel = typeof window !== 'undefined' && /\/admin(\/|$)/.test(window.location.pathname)
function cacheLocal() {
  if (!enPanel) return memoryLocalCache()
  try { return persistentLocalCache({ tabManager: persistentSingleTabManager({}) }) } catch { return memoryLocalCache() }
}
export const db = initializeFirestore(app, { localCache: cacheLocal() })
export const storage = getStorage(app)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()

// Mantener la sesión del local (admin) guardada en el dispositivo.
// Evita que se cierre sola en la PWA instalada (lección de TodyPan).
setPersistence(auth, browserLocalPersistence).catch(() => {})

export default app

// 🛡️ App Check (guía «Blindaje» D7 · S10): prueba de que quien escribe es ESTA app y no un script.
// reCAPTCHA Enterprise, clave «Appetic App Check (web)» creada el 3-nov-2026 para appetic.vercel.app
// y localhost. La clave del SITIO es pública (va en el HTML de cualquier página que la use), por eso
// vive aquí; VITE_RECAPTCHA_ENTERPRISE la cambia sin tocar código. Hoy solo se MIDE: ni Firestore
// ni /api/pedido la exigen todavía (ver guía, S10). Se carga aparte para no pesar en el arranque.
const CLAVE_RECAPTCHA = import.meta.env.VITE_RECAPTCHA_ENTERPRISE || '6Ld6dw4uAAAAAKkJEIcBvfvK6ivXhMogRsmQL3rJ'
let appCheck = null
if (CLAVE_RECAPTCHA && typeof window !== 'undefined') {
  appCheck = import('firebase/app-check').then(({ initializeAppCheck, ReCaptchaEnterpriseProvider }) =>
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(CLAVE_RECAPTCHA), isTokenAutoRefreshEnabled: true }),
  ).catch(e => { console.warn('App Check no arrancó', e); return null })
}

// El token para mandarlo a nuestras funciones (api/*). '' si App Check no está prendido.
export async function tokenAppCheck() {
  try {
    const ac = await appCheck
    if (!ac) return ''
    const { getToken } = await import('firebase/app-check')
    return (await getToken(ac)).token || ''
  } catch { return '' }
}
