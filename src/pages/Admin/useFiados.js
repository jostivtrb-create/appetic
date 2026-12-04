import { useEffect, useState } from 'react'
import { usaFiado } from '../../utils/fiado'

// 🤝 Quién debe y cuánto, en vivo (F4). Vacío si el local no usa fiado.
// La pantalla del Mesero usa la misma de Vender pero sin cuentas (no cobra): ahí no hay fiados.
// Sin esta guarda, con el fiado prendido el Mesero quedaba en blanco (Camilo, 4-dic-2026).
export function useFiados(local, cuentasApi) {
  const activo = usaFiado(local) && !!cuentasApi
  const [lista, setLista] = useState([])
  useEffect(() => activo ? cuentasApi.escucharFiados(setLista, () => {}) : undefined, [activo, cuentasApi])
  return activo ? lista : []
}
