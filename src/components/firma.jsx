import { useCallback, useEffect, useRef, useState } from 'react'
import { capitalizar, fmtFecha, fmtMontoFirma } from '../lib/format.js'
import { T } from '../lib/theme.js'
import { Btn, ErrorMsg } from './ui.jsx'
/** Canvas para que el paciente firme con dedo o mouse. Devuelve PNG base64 al guardar. */
export function CanvasFirma({ pendiente, onGuardar, onCancelar, guardando, error }) {
  const wrapRef    = useRef(null)
  const canvasRef  = useRef(null)
  const [vacio, setVacio] = useState(true)
  const dibujando  = useRef(false)
  const ultimaPos  = useRef({ x: 0, y: 0 })

  // Setup canvas con DPR para que no se vea borroso en retina/mobile.
  useEffect(() => {
    const canvas = canvasRef.current
    const wrap   = wrapRef.current
    if (!canvas || !wrap) return
    const dpr  = Math.max(window.devicePixelRatio || 1, 1)
    const rect = wrap.getBoundingClientRect()
    canvas.width  = Math.round(rect.width  * dpr)
    canvas.height = Math.round(rect.height * dpr)
    canvas.style.width  = rect.width  + 'px'
    canvas.style.height = rect.height + 'px'
    const ctx = canvas.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, rect.width, rect.height)
    ctx.strokeStyle = '#111'
    ctx.lineWidth = 2.3
    ctx.lineCap  = 'round'
    ctx.lineJoin = 'round'
  }, [])

  function getPos(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    const touch = e.touches && e.touches[0]
    const cx = touch ? touch.clientX : e.clientX
    const cy = touch ? touch.clientY : e.clientY
    return { x: cx - rect.left, y: cy - rect.top }
  }

  function start(e) {
    e.preventDefault()
    const pos = getPos(e)
    ultimaPos.current = pos
    dibujando.current = true
    const ctx = canvasRef.current.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
    ctx.lineTo(pos.x + 0.01, pos.y + 0.01) // micro-trazo para un punto si solo tocan
    ctx.stroke()
    if (vacio) setVacio(false)
  }

  function move(e) {
    if (!dibujando.current) return
    e.preventDefault()
    const pos = getPos(e)
    const ctx = canvasRef.current.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(ultimaPos.current.x, ultimaPos.current.y)
    ctx.lineTo(pos.x, pos.y)
    ctx.stroke()
    ultimaPos.current = pos
  }

  function end(e) {
    if (!dibujando.current) return
    if (e) e.preventDefault()
    dibujando.current = false
  }

  function limpiar() {
    const canvas = canvasRef.current
    const dpr = Math.max(window.devicePixelRatio || 1, 1)
    const ctx = canvas.getContext('2d')
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.strokeStyle = '#111'
    ctx.lineWidth = 2.3
    ctx.lineCap  = 'round'
    ctx.lineJoin = 'round'
    setVacio(true)
  }

  function guardar() {
    if (vacio || guardando) return
    const png = canvasRef.current.toDataURL('image/png')
    onGuardar(png)
  }

  const montoFmt = fmtMontoFirma(pendiente?.monto)

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, background: T.gray2 }}>

      {/* Contenido scrolleable: snapshot + canvas */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>

        <div style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 10, padding: '14px 16px' }}>
          <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 8 }}>Confirmás la atención de</div>
          <div style={{ fontFamily: T.font, fontSize: 17, fontWeight: 700, color: T.black, letterSpacing: '-0.01em' }}>
            {capitalizar(`${pendiente?.pacienteNombre || ''} ${pendiente?.pacienteApellido || ''}`.trim())}
          </div>
          {pendiente?.motivo && (
            <div style={{ fontFamily: T.font, fontSize: 14, color: T.black, marginTop: 4 }}>{pendiente.motivo}</div>
          )}
          <div style={{ display: 'flex', gap: 16, marginTop: 10, flexWrap: 'wrap' }}>
            {pendiente?.fecha && (
              <div>
                <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>Fecha</div>
                <div style={{ fontFamily: T.font, fontSize: 13, color: T.black }}>{fmtFecha(pendiente.fecha)}</div>
              </div>
            )}
            {montoFmt && (
              <div>
                <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>Monto</div>
                <div style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.black }}>{montoFmt}</div>
              </div>
            )}
          </div>
          {pendiente?.descripcion && (
            <div style={{ marginTop: 10 }}>
              <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 4 }}>Descripción</div>
              <div style={{ fontFamily: T.font, fontSize: 13, color: T.gray4, lineHeight: 1.5 }}>{pendiente.descripcion}</div>
            </div>
          )}
        </div>

        <div>
          <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 8 }}>Firmá acá abajo</div>
          <div ref={wrapRef} style={{ width: '100%', height: 240, background: T.white, border: `1.5px solid ${T.gray1}`, borderRadius: 10, overflow: 'hidden', touchAction: 'none', position: 'relative' }}>
            <canvas
              ref={canvasRef}
              onMouseDown={start} onMouseMove={move} onMouseUp={end} onMouseLeave={end}
              onTouchStart={start} onTouchMove={move} onTouchEnd={end} onTouchCancel={end}
              style={{ display: 'block', cursor: 'crosshair', touchAction: 'none' }}
            />
            {vacio && (
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }}>
                Trazá tu firma con el dedo
              </div>
            )}
          </div>
          <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" onClick={limpiar} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', color: T.gray4, padding: 4 }}>
              Borrar y volver a firmar
            </button>
          </div>
        </div>

        {error && <ErrorMsg>{error}</ErrorMsg>}
      </div>

      {/* Footer fijo abajo — siempre visible aunque el contenido haga scroll */}
      <div style={{ flexShrink: 0, padding: '14px 16px', borderTop: `1px solid ${T.gray1}`, background: T.white, display: 'flex', gap: 10 }}>
        <Btn variant="outline" onClick={onCancelar} disabled={guardando} fullWidth>Cancelar</Btn>
        <Btn onClick={guardar} disabled={vacio || guardando} fullWidth>{guardando ? 'Guardando…' : 'Confirmar firma'}</Btn>
      </div>
    </div>
  )
}

/**
 * Pantalla completa que aparece en el CELULAR cuando el profesional pidió una firma desde la compu.
 * Revisa /firmas/pendiente al abrir o volver a la app y, mientras está en pantalla, cada 4 segundos
 * (si HolaDoc ya estaba abierto en el celu, aparece solo). Solo se monta en celular/tablet.
 */
export function FirmaPendienteOverlay({ apiFetch }) {
  const [pendiente, setPendiente] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [error,     setError]     = useState(null)
  const abiertaRef = useRef(false)
  abiertaRef.current = !!pendiente

  const chequear = useCallback(async () => {
    if (document.visibilityState !== 'visible') return
    try {
      const res = await apiFetch('/firmas/pendiente')
      if (!res) return
      if (res.status === 204) { setPendiente(null); return }
      if (res.ok) {
        const data = await res.json()
        setPendiente(prev => prev?.consultaId === data.consultaId ? prev : data)
      }
    } catch {}
  }, [apiFetch])

  useEffect(() => {
    chequear()
    const onVis = () => { if (document.visibilityState === 'visible') chequear() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', chequear)
    // Mientras la pantalla de firma está abierta no hace falta seguir preguntando.
    const timer = setInterval(() => { if (!abiertaRef.current) chequear() }, 4000)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', chequear)
      clearInterval(timer)
    }
  }, [chequear])

  async function handleGuardar(png) {
    if (!pendiente) return
    setError(null); setGuardando(true)
    const res = await apiFetch('/firmas/firmar', { method: 'PUT', body: JSON.stringify({ consultaId: pendiente.consultaId, pngBase64: png }) })
    if (!res) { setGuardando(false); return }
    if (res.ok || res.status === 204) {
      setPendiente(null)
    } else {
      const err = await res.json().catch(() => null)
      setError(err?.error || 'Error al guardar la firma')
    }
    setGuardando(false)
  }

  async function handleCancelar() {
    // Cancela la solicitud en el servidor: la compu deja de esperar y avisa que se canceló.
    const id = pendiente?.consultaId
    setPendiente(null); setError(null)
    if (id) await apiFetch(`/firmas/consulta/${id}/solicitud`, { method: 'DELETE' })
  }

  if (!pendiente) return null

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: T.gray2, display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '14px 18px', background: T.black, color: T.white, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.55)' }}>Firma del paciente</div>
          <div style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, marginTop: 2 }}>holaDoc</div>
        </div>
      </div>
      <CanvasFirma pendiente={pendiente} onGuardar={handleGuardar} onCancelar={handleCancelar} guardando={guardando} error={error} />
    </div>
  )
}

/** Muestra el PNG de una firma. Fetch con Authorization → blob URL (el <img> nativo no manda headers). */
export function FirmaImg({ apiFetch, consultaId, refreshKey, style }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let cancelado = false
    let url = null
    apiFetch(`/firmas/consulta/${consultaId}/png`).then(async res => {
      if (!res || !res.ok || cancelado) return
      const blob = await res.blob()
      if (cancelado) return
      url = URL.createObjectURL(blob)
      setSrc(url)
    })
    return () => { cancelado = true; if (url) URL.revokeObjectURL(url) }
  }, [apiFetch, consultaId, refreshKey])
  if (!src) return <div style={{ ...style, background: T.gray2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.mono, fontSize: 12, color: T.gray5 }}>…</div>
  return <img src={src} alt="firma" style={style} />
}

/** Modal de la compu: "Esperando firma…". Pregunta cada 3 segundos hasta que se firma, se cancela o vence. */
export function EsperandoFirmaModal({ apiFetch, consultaId, onCerrar, onFirmada }) {
  const [estado, setEstado] = useState(null)

  useEffect(() => {
    if (!consultaId) return
    let cancelado = false
    let timer = null
    const tick = async () => {
      if (cancelado) return
      const res = await apiFetch(`/firmas/consulta/${consultaId}/estado`)
      if (cancelado) return
      if (res?.ok) {
        const data = await res.json()
        setEstado(data)
        if (data.firmada) { onFirmada?.(data); return }
        if (!data.solicitada) return // se canceló desde el celular o venció: dejamos de preguntar
      }
      timer = setTimeout(tick, 3000)
    }
    tick()
    return () => { cancelado = true; if (timer) clearTimeout(timer) }
  }, [apiFetch, consultaId, onFirmada])

  const inactiva = estado?.solicitada === false && !estado?.firmada

  async function cancelar() {
    if (!inactiva) await apiFetch(`/firmas/consulta/${consultaId}/solicitud`, { method: 'DELETE' })
    onCerrar?.()
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(17,17,17,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ background: T.white, borderRadius: 14, padding: '28px 32px', maxWidth: 380, width: '100%', boxShadow: '0 8px 40px rgba(0,0,0,0.2)', textAlign: 'center' }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', background: T.gray2, margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 24, height: 24, border: `3px solid ${T.gray1}`, borderTopColor: T.black, borderRadius: '50%', animation: inactiva ? 'none' : 'soSpin 0.8s linear infinite', opacity: inactiva ? 0.4 : 1 }} />
        </div>
        <style>{`@keyframes soSpin { to { transform: rotate(360deg) } }`}</style>
        <div style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, color: T.black, letterSpacing: '-0.01em' }}>
          {inactiva ? 'La solicitud de firma terminó' : 'Esperando firma del paciente'}
        </div>
        <div style={{ fontFamily: T.font, fontSize: 13, color: T.gray3, marginTop: 6, lineHeight: 1.5 }}>
          {inactiva
            ? 'Se canceló desde el celular o pasaron 15 minutos. Si querés, volvé a pedir la firma.'
            : 'Abrí holaDoc en tu celular, con tu cuenta, y pasáselo al paciente: le va a aparecer la pantalla para firmar con el dedo. La solicitud dura 15 minutos.'}
        </div>
        <div style={{ marginTop: 22 }}>
          <Btn variant="outline" onClick={cancelar} fullWidth>{inactiva ? 'Cerrar' : 'Cancelar'}</Btn>
        </div>
      </div>
    </div>
  )
}

/* ─── table components ───────────────────────────────────────── */
