import { useEffect, useState } from 'react'
/* ─── global request loading state (top progress bar) ──────────── */
// Contador de requests activas. Notifica solo si la operación tarda más de 250ms,
// para evitar parpadeos en requests rápidas.
export const _loading = { count: 0, visible: false, showTimer: null, listeners: new Set() }

export function _notify() { _loading.listeners.forEach(fn => fn(_loading.visible)) }

export function fetchTracked(input, init) {
  _loading.count++
  if (_loading.count === 1 && !_loading.showTimer) {
    _loading.showTimer = setTimeout(() => {
      _loading.showTimer = null
      _loading.visible = true
      _notify()
    }, 250)
  }
  return fetch(input, init).finally(() => {
    _loading.count = Math.max(0, _loading.count - 1)
    if (_loading.count === 0) {
      if (_loading.showTimer) { clearTimeout(_loading.showTimer); _loading.showTimer = null }
      if (_loading.visible) { _loading.visible = false; _notify() }
    }
  })
}

export function useGlobalLoading() {
  const [v, setV] = useState(_loading.visible)
  useEffect(() => { _loading.listeners.add(setV); return () => { _loading.listeners.delete(setV) } }, [])
  return v
}

export function TopLoader() {
  const visible = useGlobalLoading()
  if (!visible) return null
  return (
    <>
      <style>{`@keyframes so-loader { 0% { left: -40%; width: 40%; } 50% { left: 30%; width: 40%; } 100% { left: 100%; width: 40%; } }`}</style>
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 2, background: 'transparent', zIndex: 99999, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: 0, height: '100%', background: '#111', animation: 'so-loader 1.1s ease-in-out infinite' }} />
      </div>
    </>
  )
}
