import { useEffect, useState } from 'react'
/* ─── responsive helpers ─────────────────────────────────────── */
export const MOBILE_BREAKPOINT = 1024

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT
  )
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return isMobile
}

/**
 * true si el dedo es la forma principal de usar el dispositivo (celular o tablet).
 * Decide dónde se firma: en un dispositivo táctil se abre el recuadro de firma; en una compu con
 * mouse o trackpad se pide la firma y se espera al celular. No depende del ancho de la ventana:
 * una compu con la ventana angosta (o con el inspector abierto) sigue siendo una compu.
 */
export function useEsTactil() {
  const consulta = '(pointer: coarse)'
  const [tactil, setTactil] = useState(() =>
    typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(consulta).matches
  )
  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia(consulta)
    const onChange = () => setTactil(mq.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])
  return tactil
}
