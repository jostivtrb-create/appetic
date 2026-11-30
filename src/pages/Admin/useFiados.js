import { useEffect, useState } from 'react'
import { usaFiado } from '../../utils/fiado'

// 🤝 Quién debe y cuánto, en vivo (F4). Vacío si el local no usa fiado.
export function useFiados(local, cuentasApi) {
  const activo = usaFiado(local)
  const [lista, setLista] = useState([])
  useEffect(() => activo ? cuentasApi.escucharFiados(setLista, () => {}) : undefined, [activo, cuentasApi])
  return activo ? lista : []
}
