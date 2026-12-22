import { useEffect, useState } from 'react'
import { T } from '../lib/theme.js'
import { useIsMobile } from '../lib/hooks.js'
import { fmtFechaHora, fmtPrecio } from '../lib/format.js'
import { Btn, Cargando, ErrorMsg, useAlert } from '../components/ui.jsx'

/** Solo admins: precio por mes de cada plan. La landing y el mail de nuevo registro los leen de acá. */
export function VistaPrecios({ apiFetch }) {
  const isMobile = useIsMobile()
  const [planes,    setPlanes]    = useState(null)  // [{ plan, nombre, precioMensual, actualizado }]
  const [valores,   setValores]   = useState({})    // { INICIAL: '32900', ... } lo que se está editando
  const [error,     setError]     = useState(null)
  const [guardando, setGuardando] = useState(false)
  const { openAlert, dialog } = useAlert()

  function cargarEnPantalla(lista) {
    setPlanes(lista)
    setValores(Object.fromEntries(lista.map(p => [p.plan, String(p.precioMensual)])))
  }

  useEffect(() => {
    apiFetch('/planes/precios').then(async res => {
      if (!res?.ok) { setError('No se pudieron cargar los precios.'); return }
      cargarEnPantalla(await res.json())
    })
  }, [apiFetch])

  const cambiados = (planes ?? []).filter(p => String(p.precioMensual) !== valores[p.plan])

  async function guardar() {
    const cambios = cambiados.map(p => ({ plan: p.plan, precioMensual: Number(valores[p.plan]) }))
    const invalido = cambios.find(c => !Number.isInteger(c.precioMensual) || c.precioMensual <= 0)
    if (invalido) { setError('Cada precio tiene que ser un número entero mayor a 0, sin puntos ni signos.'); return }
    setError(null); setGuardando(true)
    const res = await apiFetch('/planes/precios', { method: 'PUT', body: JSON.stringify(cambios) })
    setGuardando(false)
    if (!res) return
    if (!res.ok) { const err = await res.json().catch(() => null); setError(err?.error || 'No se pudieron guardar los precios.'); return }
    cargarEnPantalla(await res.json())
    openAlert('Los precios nuevos ya se ven en la landing y en el mail de nuevo registro.', { title: '✓ Precios guardados' })
  }

  if (!planes && !error) return <Cargando />

  const card  = { background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 14, overflow: 'hidden' }
  const input = { width: 140, padding: '10px 12px', border: `1px solid ${T.gray1}`, borderRadius: 10, fontFamily: T.font, fontSize: 15, color: T.black, background: T.white, boxSizing: 'border-box', textAlign: 'right' }

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: T.gray2 }}>
      <div style={{ padding: isMobile ? '20px 16px 96px' : '28px 32px', maxWidth: 720 }}>
        <div style={{ fontFamily: T.font, fontSize: isMobile ? 24 : 30, fontWeight: 700, letterSpacing: '-0.02em', color: T.black, lineHeight: 1.15 }}>Precios</div>
        <div style={{ fontFamily: T.font, fontSize: 14, color: T.gray4, marginTop: 6, marginBottom: 22, lineHeight: 1.5 }}>
          Precio final por mes de cada plan, IVA incluido. Se muestran en la landing y en el mail de nuevo registro.
          El link de Mercado Pago se sigue armando a mano.
        </div>

        {planes && (
          <div style={card}>
            {planes.map((p, i) => (
              <div key={p.plan} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '18px 22px', borderBottom: i === planes.length - 1 ? 'none' : `1px solid ${T.gray1}`, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black }}>Plan {p.nombre}</div>
                  <div style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, marginTop: 3 }}>
                    {p.plan === 'CONSULTORIO' ? 'No se muestra en la landing todavía. ' : ''}
                    {p.actualizado ? `Actualizado el ${fmtFechaHora(p.actualizado)}` : 'Precio inicial del documento'}
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: T.font, fontSize: 15, color: T.gray4 }}>
                  $
                  <input type="number" inputMode="numeric" min="1" step="1" aria-label={`Precio del plan ${p.nombre}`}
                    value={valores[p.plan] ?? ''} onChange={e => setValores(v => ({ ...v, [p.plan]: e.target.value }))} style={input} />
                  <span style={{ fontSize: 12 }}>/mes</span>
                </label>
              </div>
            ))}
          </div>
        )}

        {cambiados.length > 0 && (
          <div style={{ fontFamily: T.font, fontSize: 13, color: T.gray4, marginTop: 14 }}>
            {cambiados.map(p => `${p.nombre}: $${fmtPrecio(p.precioMensual)} → $${fmtPrecio(Number(valores[p.plan]) || 0)}`).join(' · ')}
          </div>
        )}
        <div style={{ marginTop: 14 }}><ErrorMsg>{error}</ErrorMsg></div>
        <div style={{ marginTop: 18, display: 'flex', gap: 10 }}>
          <Btn onClick={guardar} disabled={guardando || cambiados.length === 0}>{guardando ? 'Guardando…' : 'Guardar precios'}</Btn>
          {cambiados.length > 0 && <Btn variant="outline" onClick={() => cargarEnPantalla(planes)} disabled={guardando}>Descartar cambios</Btn>}
        </div>
      </div>
      {dialog}
    </div>
  )
}
