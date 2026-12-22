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
 * Devuelve true si el device es mobile (pantalla chica) o tiene touch capability.
 * Sirve para decidir si mostrar el canvas de firma directo en este device o disparar
 * el flujo "esperando firma desde otro device".
 */
export function useIsMobileOrTouch() {
  const isMobile = useIsMobile()
  const [hasTouch] = useState(() =>
    typeof window !== 'undefined' && (
      'ontouchstart' in window ||
      (navigator.maxTouchPoints != null && navigator.maxTouchPoints > 0)
    )
  )
  return isMobile || hasTouch
}
