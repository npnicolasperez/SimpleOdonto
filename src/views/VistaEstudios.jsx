import { useIsMobile } from '../lib/hooks.js'
import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { DemoContext } from '../demo/DemoContext.js'
import { BackBtn, Btn, Cargando, FieldLabel, Input, PageBar, PageTitle, useConfirm } from '../components/ui.jsx'
import { Upload } from 'lucide-react'
import { T } from '../lib/theme.js'
import { PacientePicker, VistaNuevoPaciente } from './VistaPacientes.jsx'
import { capitalizar, fmtFecha, fmtPesos } from '../lib/format.js'
export function IcoDescarga({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}>
      <path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" />
    </svg>
  )
}

export function IcoPunto() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="7.5" cy="7.5" r="2" fill="currentColor" stroke="none" /><line x1="7.5" y1="1" x2="7.5" y2="5" /><line x1="7.5" y1="10" x2="7.5" y2="14" /><line x1="1" y1="7.5" x2="5" y2="7.5" /><line x1="10" y1="7.5" x2="14" y2="7.5" /></svg>
}

export function IcoLinea() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="2.5" cy="12.5" r="2" fill="currentColor" stroke="none" /><circle cx="12.5" cy="2.5" r="2" fill="currentColor" stroke="none" /><line x1="4" y1="11" x2="11" y2="4" /></svg>
}

export function IcoAngulo() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="7.5" cy="12" r="1.5" fill="currentColor" stroke="none" /><line x1="7.5" y1="12" x2="2" y2="3" /><line x1="7.5" y1="12" x2="13" y2="3" /><path d="M5.5 9 Q7.5 10.2 9.5 9" strokeWidth="1.2" fill="none" /></svg>
}

export function IcoMedirAngulo() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><line x1="1.5" y1="13" x2="13.5" y2="13" /><line x1="1.5" y1="13" x2="9" y2="1.5" /><path d="M5.2 13 A4 4 0 0 1 8.5 6" strokeWidth="1.2" fill="none" /></svg>
}

export function IcoLongitud() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><line x1="2" y1="7.5" x2="13" y2="7.5" /><line x1="2" y1="4.5" x2="2" y2="10.5" /><line x1="13" y1="4.5" x2="13" y2="10.5" /></svg>
}

export function IcoCirculo() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7.5" cy="7.5" r="5.5" /></svg>
}

export function IcoCuadrado() {
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="11" height="11" /></svg>
}

export function IcoBorrar() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 14 L6 14 L14 6 L10 2 L2 10 Z" />
      <path d="M2 10 L6 14" />
      <path d="M6 6 L10 10" strokeOpacity="0.4" />
    </svg>
  )
}

export function IcoCalibracion() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <rect x="1" y="6" width="16" height="6" rx="0.5" />
      <line x1="4"  y1="6"  x2="4"  y2="3.5" />
      <line x1="9"  y1="6"  x2="9"  y2="3.5" />
      <line x1="14" y1="6"  x2="14" y2="3.5" />
      <line x1="6.5" y1="6" x2="6.5" y2="4.5" />
      <line x1="11.5" y1="6" x2="11.5" y2="4.5" />
    </svg>
  )
}

export const HERRAMIENTAS_DIBUJAR = [
  { key: 'punto',    label: 'Punto',    Ico: IcoPunto    },
  { key: 'linea',    label: 'Línea',    Ico: IcoLinea    },
  { key: 'circulo',  label: 'Círculo',  Ico: IcoCirculo  },
  { key: 'cuadrado', label: 'Cuadrado', Ico: IcoCuadrado },
  { key: 'borrar',   label: 'Borrar',   Ico: IcoBorrar   },
]

export const HERRAMIENTAS_MEDIR = [
  { key: 'angulo-lineas', label: 'Medir ángulo',   Ico: IcoMedirAngulo  },
  { key: 'longitud',      label: 'Medir longitud', Ico: IcoLongitud     },
  { key: 'calibrar',      label: 'Calibrar',       Ico: IcoCalibracion  },
]

// Los índices 1/2/3 son el valor persistido en cada trazo (DB) — se mantienen fijos aunque la
// etiqueta visual haya cambiado de "1×/2×/3×" a "0.5×/1×/2×", para no romper estudios ya
// guardados. El índice 2 (antes "1×", el grosor normal) sigue mapeando al mismo valor real de
// siempre; el 1 es la mitad (nueva opción fina) y el 3 es el doble (antes correspondía a "2×").
export const RADIOS_PUNTO    = { 1: 1,   2: 2,   3: 4 }

export const GROSORES_LINEA  = { 1: 0.75, 2: 1.5, 3: 3 }

// Etiqueta visual mostrada en el selector de grosor, por índice interno.
export const GROSOR_LABELS   = { 1: '0.5×', 2: '1×', 3: '2×' }

export const COLOR_PUNTO    = '#ff3333'

export const COLOR_LINEA    = '#2563eb'

export const COLOR_ANGULO   = '#ffffff'

export const COLORES_PRESET = ['#ff3333', '#2563eb', '#22c55e', '#f59e0b', '#ffffff', '#a855f7', '#f97316']

export function calcularAngulo(vx, vy, ax1, ay1, ax2, ay2) {
  const dx1 = ax1 - vx, dy1 = ay1 - vy
  const dx2 = ax2 - vx, dy2 = ay2 - vy
  const dot  = dx1 * dx2 + dy1 * dy2
  const mag  = Math.sqrt((dx1 ** 2 + dy1 ** 2) * (dx2 ** 2 + dy2 ** 2))
  if (mag === 0) return 0
  return Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180 / Math.PI
}

export function dibujarArco(ctx, vx, vy, ax1, ay1, ax2, ay2, r = 28) {
  const a1   = Math.atan2(ay1 - vy, ax1 - vx)
  const a2   = Math.atan2(ay2 - vy, ax2 - vx)
  let   diff = a2 - a1
  if (diff >  Math.PI) diff -= 2 * Math.PI
  if (diff < -Math.PI) diff += 2 * Math.PI
  ctx.beginPath()
  ctx.arc(vx, vy, r, a1, a2, diff < 0)
  ctx.stroke()
  return { midA: a1 + diff / 2, r }
}

export function distPuntoSegmento(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return Math.hypot(px - x1, py - y1)
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

export function interseccionLineas(t1, t2) {
  const { x1, y1, x2, y2 } = t1
  const x3 = t2.x1, y3 = t2.y1, x4 = t2.x2, y4 = t2.y2
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
  if (Math.abs(denom) < 0.001) return null
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom
  return { ix: x1 + t * (x2 - x1), iy: y1 + t * (y2 - y1) }
}

export function trazoCercanoParaBorrar(x, y, trazos) {
  const TOL = 10
  for (let i = trazos.length - 1; i >= 0; i--) {
    const t = trazos[i]
    if (t.tipo === 'punto') {
      if (Math.hypot(x - t.x, y - t.y) <= Math.max(TOL, (RADIOS_PUNTO[t.grosor ?? 1] ?? 2) + 5)) return i
    } else if (t.tipo === 'linea' || t.tipo === 'longitud') {
      if (distPuntoSegmento(x, y, t.x1, t.y1, t.x2, t.y2) <= TOL) return i
    } else if (t.tipo === 'angulo') {
      if (Math.hypot(x - t.vx, y - t.vy) <= TOL + 4) return i
      if (distPuntoSegmento(x, y, t.vx, t.vy, t.ax1, t.ay1) <= TOL) return i
      if (distPuntoSegmento(x, y, t.vx, t.vy, t.ax2, t.ay2) <= TOL) return i
    } else if (t.tipo === 'angulo-lineas') {
      if (Math.hypot(x - t.ix, y - t.iy) <= TOL + 4) return i
    } else if (t.tipo === 'circulo') {
      if (Math.abs(Math.hypot(x - t.cx, y - t.cy) - t.r) <= TOL) return i
    } else if (t.tipo === 'cuadrado') {
      const minX = Math.min(t.x1, t.x2), maxX = Math.max(t.x1, t.x2)
      const minY = Math.min(t.y1, t.y2), maxY = Math.max(t.y1, t.y2)
      if ((Math.abs(x - minX) <= TOL && y >= minY - TOL && y <= maxY + TOL) ||
          (Math.abs(x - maxX) <= TOL && y >= minY - TOL && y <= maxY + TOL) ||
          (Math.abs(y - minY) <= TOL && x >= minX - TOL && x <= maxX + TOL) ||
          (Math.abs(y - maxY) <= TOL && x >= minX - TOL && x <= maxX + TOL)) return i
    }
  }
  return -1
}

export function dibujarEtiqueta(ctx, texto, x, y, opts) {
  // Pill oscura semi-opaca con borde fino blanco → cada etiqueta es legible aunque se superponga
  // con otra (cada una mantiene su propio fondo). Mejor que un simple outline que se mezcla al
  // solaparse.
  //
  // opts (opcional) evita que dos etiquetas queden encimadas (p.ej. dos ángulos medidos cerca):
  //   ocupadas → rects de las etiquetas ya dibujadas en este frame (se agrega la nueva)
  //   dir      → dirección preferida para alejarla si choca (unitaria; default hacia abajo)
  //   ancla    → punto al que pertenece (vértice); si la etiqueta se desplaza, se une con una línea
  const fontSize = 12
  ctx.font = `bold ${fontSize}px Inter, sans-serif`
  const m = ctx.measureText(texto)
  const padX = 6, padY = 3
  const bw = m.width + padX * 2
  const bh = fontSize + padY * 2
  let bx = x - padX
  let by = y - fontSize - padY + 2
  const r = 5

  if (opts?.ocupadas) {
    const { ocupadas, dir = { x: 0, y: 1 }, ancla } = opts
    const choca = (cx, cy) => ocupadas.some(o =>
      cx < o.x + o.w + 4 && cx + bw + 4 > o.x && cy < o.y + o.h + 4 && cy + bh + 4 > o.y)
    // Candidatos ordenados por cercanía: alejándose en la dirección preferida y, en cada paso,
    // también corrida hacia un costado (perpendicular) por si la dirección preferida está tapada.
    const paso = bh + 4
    const px = -dir.y, py = dir.x
    let mejor = null
    for (let k = 0; k <= 8 && !mejor; k++) {
      for (const s of [0, 1, -1]) {
        const cx = bx + dir.x * k * paso + px * s * (bw * 0.6 + 4)
        const cy = by + dir.y * k * paso + py * s * paso
        if (!choca(cx, cy)) { mejor = { cx, cy, movida: k > 0 || s !== 0 }; break }
      }
    }
    if (mejor) {
      if (mejor.movida && ancla) {
        ctx.save()
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3])
        ctx.beginPath(); ctx.moveTo(ancla.x, ancla.y); ctx.lineTo(mejor.cx + bw / 2, mejor.cy + bh / 2); ctx.stroke()
        ctx.restore()
      }
      x += mejor.cx - bx; y += mejor.cy - by
      bx = mejor.cx; by = mejor.cy
    }
    ocupadas.push({ x: bx, y: by, w: bw, h: bh })
  }
  const hasRoundRect = typeof ctx.roundRect === 'function'

  ctx.fillStyle = 'rgba(0,0,0,0.78)'
  if (hasRoundRect) { ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, r); ctx.fill() }
  else              { ctx.fillRect(bx, by, bw, bh) }

  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 1
  if (hasRoundRect) { ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, r); ctx.stroke() }
  else              { ctx.strokeRect(bx, by, bw, bh) }

  ctx.fillStyle = '#ffffff'
  ctx.fillText(texto, x, y)
}

export function anguloHaciaLinea(ix, iy, a, midx, midy) {
  const d1 = Math.hypot(midx - (ix + 50 * Math.cos(a)),           midy - (iy + 50 * Math.sin(a)))
  const d2 = Math.hypot(midx - (ix + 50 * Math.cos(a + Math.PI)), midy - (iy + 50 * Math.sin(a + Math.PI)))
  return d1 <= d2 ? a : a + Math.PI
}

export const COLS_ANALISIS = [
  { label: 'Nombre',   w: '2fr' },
  { label: 'Paciente', w: '2fr' },
  { label: 'Trazos',   w: '1fr' },
  { label: 'Fecha',    w: '1fr' },
]

export function normalizarTrazos(trazos, w, h) {
  return trazos.map(t => {
    if (t.tipo === 'punto')         return { ...t, x: t.x/w, y: t.y/h }
    if (t.tipo === 'linea')         return { ...t, x1: t.x1/w, y1: t.y1/h, x2: t.x2/w, y2: t.y2/h }
    if (t.tipo === 'angulo')        return { ...t, vx: t.vx/w, vy: t.vy/h, ax1: t.ax1/w, ay1: t.ay1/h, ax2: t.ax2/w, ay2: t.ay2/h }
    if (t.tipo === 'angulo-lineas') return { ...t, ix: t.ix/w, iy: t.iy/h, mid1x: t.mid1x/w, mid1y: t.mid1y/h, mid2x: t.mid2x/w, mid2y: t.mid2y/h }
    if (t.tipo === 'longitud')      return { ...t, x1: t.x1/w, y1: t.y1/h, x2: t.x2/w, y2: t.y2/h }
    if (t.tipo === 'circulo')       return { ...t, cx: t.cx/w, cy: t.cy/h, rx: t.rx/w, ry: t.ry/h }
    if (t.tipo === 'cuadrado')      return { ...t, x1: t.x1/w, y1: t.y1/h, x2: t.x2/w, y2: t.y2/h }
    return t
  })
}

export function desnormalizarTrazos(trazos, w, h, escala) {
  return trazos.map(t => {
    if (t.tipo === 'punto')         return { ...t, x: t.x*w, y: t.y*h }
    if (t.tipo === 'linea')         return { ...t, x1: t.x1*w, y1: t.y1*h, x2: t.x2*w, y2: t.y2*h }
    if (t.tipo === 'angulo')        return { ...t, vx: t.vx*w, vy: t.vy*h, ax1: t.ax1*w, ay1: t.ay1*h, ax2: t.ax2*w, ay2: t.ay2*h }
    if (t.tipo === 'angulo-lineas') return { ...t, ix: t.ix*w, iy: t.iy*h, mid1x: t.mid1x*w, mid1y: t.mid1y*h, mid2x: t.mid2x*w, mid2y: t.mid2y*h }
    if (t.tipo === 'longitud') {
      const x1 = t.x1*w, y1 = t.y1*h, x2 = t.x2*w, y2 = t.y2*h
      const px = Math.hypot(x2-x1, y2-y1)
      return { ...t, x1, y1, x2, y2, px, mm: escala > 0 ? px/escala : (t.mm ?? 0) }
    }
    if (t.tipo === 'circulo') {
      const cx = t.cx*w, cy = t.cy*h, rx = t.rx*w, ry = t.ry*h
      return { ...t, cx, cy, rx, ry, r: Math.hypot(rx-cx, ry-cy) }
    }
    if (t.tipo === 'cuadrado')      return { ...t, x1: t.x1*w, y1: t.y1*h, x2: t.x2*w, y2: t.y2*h }
    return t
  })
}

/**
 * Mini-ilustración SVG de un reglero para los pasos 2 y 3 del calibrado. Muestra 3 marcas largas
 * separadas por marcas chicas (intermedias en mm) y resalta cuál hay que clickear según `marca`
 * (1 → primera marca larga; 2 → segunda).
 */
export function ReglaIlustrativa({ marca = 1 }) {
  const W = 240, H = 56
  const yBase = 38
  // Posiciones X de las 3 marcas largas (centro-izquierda, centro, centro-derecha).
  const xLargas = [40, 120, 200]
  // 4 marcas chicas equidistantes entre cada par de marcas largas.
  const xChicas = []
  for (let g = 0; g < xLargas.length - 1; g++) {
    const start = xLargas[g], end = xLargas[g + 1], step = (end - start) / 5
    for (let i = 1; i <= 4; i++) xChicas.push(start + step * i)
  }
  const xMarcaActiva = marca === 1 ? xLargas[0] : xLargas[1]
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
      {/* Línea base de la regla */}
      <line x1="0" y1={yBase} x2={W} y2={yBase} stroke="rgba(255,255,255,0.85)" strokeWidth="1.2" />
      {/* Marcas chicas (mm intermedios) */}
      {xChicas.map((x, i) => (
        <line key={`c${i}`} x1={x} y1={yBase} x2={x} y2={yBase - 6} stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
      ))}
      {/* Marcas largas (cada 10 mm) */}
      {xLargas.map((x, i) => (
        <line key={`l${i}`} x1={x} y1={yBase} x2={x} y2={yBase - 14} stroke="rgba(255,255,255,0.95)" strokeWidth="1.4" />
      ))}
      {/* Indicador "10 mm" entre la 1ª y 2ª marca larga */}
      <line x1={xLargas[0]} y1={yBase + 10} x2={xLargas[1]} y2={yBase + 10} stroke="rgba(255,255,255,0.35)" strokeWidth="0.8" markerStart="url(#arrowL)" markerEnd="url(#arrowR)" />
      <text x={(xLargas[0] + xLargas[1]) / 2} y={yBase + 8} textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="8" fontFamily="ui-monospace, monospace" letterSpacing="0.06em">10 MM</text>
      {/* Marca activa: flecha apuntando desde arriba hacia la marca larga (sin tapar la regla). */}
      <polygon
        points={`${xMarcaActiva},${yBase - 17} ${xMarcaActiva - 5},${yBase - 25} ${xMarcaActiva + 5},${yBase - 25}`}
        fill="#fbbf24"
        stroke="#000"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function VistaEstudios({ apiFetch, pacienteIdInicial = null, estudioIdInicial = null, onVolver = null }) {
  const isMobile = useIsMobile()
  const demoMode = useContext(DemoContext)
  // En mobile la vista es solo lectura — sin upload, sin edición de trazos, sin eliminar/asignar.
  const readOnly = isMobile
  const [sub,          setSub]          = useState(onVolver
    ? (estudioIdInicial ? 'cargando' : (readOnly ? 'lista' : 'upload'))
    : 'lista')
  const [lista,        setLista]        = useState([])
  const [metaEst,      setMetaEst]      = useState(null)
  const [buscarEst,    setBuscarEst]    = useState('')
  const [cargandoLista,setCargandoLista]= useState(true)
  const [cargandoMasEst,setCargandoMasEst]= useState(false)
  const [estudioId,   setEstudioId]   = useState(null)
  const [imagen,       setImagen]       = useState(null)
  const [nombre,       setNombre]       = useState('')
  const [herramienta,  setHerramienta]  = useState('punto')
  // Trackea la última herramienta seleccionada manualmente desde el toolbar. Sirve para mostrar
  // el banner de instrucciones SOLO cuando el user eligió la herramienta — no en auto-switches
  // internos (ej. calibrar → longitud al terminar).
  const [herramientaUserSelected, setHerramientaUserSelected] = useState(null)
  // Toggle para mostrar/ocultar el banner de indicaciones sobre el canvas. Default ON — cuando
  // el user ya sabe usar la herramienta lo puede apagar y la preferencia se persiste en localStorage.
  const [mostrarIndicaciones, setMostrarIndicacionesRaw] = useState(() => {
    try { const v = localStorage.getItem('estudios-mostrar-indicaciones'); return v === null ? true : v === 'true' }
    catch { return true }
  })
  const setMostrarIndicaciones = (v) => {
    setMostrarIndicacionesRaw(v)
    try { localStorage.setItem('estudios-mostrar-indicaciones', String(v)) } catch {}
  }
  const [trazos,       setTrazos]       = useState([])
  const [primerPunto,   setPrimerPunto]   = useState(null)

  const [lineasSel,     setLineasSel]     = useState([])
  const [lineaHover,    setLineaHover]    = useState(-1)
  const [borrarHover,   setBorrarHover]   = useState(-1)
  const [escala,        setEscala]        = useState(1)
  const [grosor,        setGrosor]        = useState(2) // índice 2 = "1×", el grosor normal
  const [color,         setColor]         = useState('#ff3333')
  const [calibrado,     setCalibrado]     = useState(false)
  const [mouse,         setMouse]         = useState(null)
  const [subiendo,      setSubiendo]      = useState(false)
  const [errSubida,     setErrSubida]     = useState(null)
  const [asignandoId,   setAsignandoId]   = useState(null)
  const [pacientesOpts, setPacientesOpts] = useState([])
  const [pacSelId,      setPacSelId]      = useState('')
  // Flujo "+ Nuevo estudio": el usuario primero elige paciente (o crea uno) y luego sube la imagen.
  const [modalPacUpload, setModalPacUpload] = useState(false)
  const [pacIdUpload,    setPacIdUpload]    = useState(null)
  const [pacSelTempUpload, setPacSelTempUpload] = useState('')
  // Marca a dónde volver después de crear un paciente nuevo: 'asignar' (modal de asignación a estudio existente) o 'upload' (continuar al upload).
  const [intencionPostNuevo, setIntencionPostNuevo] = useState('asignar')
  const [estadoGuardado, setEstadoGuardado] = useState(null)
  const [pendingFile,    setPendingFile]    = useState(null)
  const [nombrePendiente,setNombrePendiente]= useState('')
  const [descripcion,    setDescripcion]    = useState('')
  const inputRef        = useRef(null), canvasRef = useRef(null), containerRef = useRef(null)
  const pendingNormRef  = useRef(null)
  const skipSaveRef     = useRef(false)
  const debounceRef     = useRef(null)
  const descDebounceRef = useRef(null)
  const latestRef       = useRef({})

  // Zoom de la imagen del estudio (1 = fit, escala visual sólo — los trazos siguen anclados a la imagen).
  const [zoom,          setZoom]          = useState(1)
  const zoomRef         = useRef(1)
  useEffect(() => { zoomRef.current = zoom }, [zoom])
  const { openConfirm, dialog: confirmDialog } = useConfirm()

  const cargarLista = useCallback(async (q, page = 0) => {
    if (page === 0) setCargandoLista(true)
    else setCargandoMasEst(true)
    const params = new URLSearchParams({ size: 30, page })
    if (q) params.set('buscar', q)
    const res = await apiFetch(`/estudios?${params}`)
    if (res?.ok) {
      const data = await res.json()
      setLista(prev => page === 0 ? data.content : [...prev, ...data.content])
      setMetaEst({ last: data.last, number: data.number, totalElements: data.totalElements })
    }
    if (page === 0) setCargandoLista(false)
    else setCargandoMasEst(false)
  }, [apiFetch])

  async function abrirAsignacion(id) {
    setAsignandoId(id); setPacSelId('')
    const res = await apiFetch('/pacientes?size=200')
    if (res?.ok) { const d = await res.json(); setPacientesOpts(Array.isArray(d) ? d : (d.content ?? [])) }
  }

  async function confirmarAsignacion() {
    if (!pacSelId) return
    const det = await apiFetch(`/estudios/${asignandoId}`)
    if (!det?.ok) return
    const data = await det.json()
    await apiFetch(`/estudios/${asignandoId}`, {
      method: 'PUT',
      body: JSON.stringify({ pacienteId: Number(pacSelId), trazos: data.trazos ?? [], escala: data.escala ?? 1 })
    })
    setAsignandoId(null)
    cargarLista(buscarEst, 0)
  }

  useEffect(() => {
    if (sub !== 'lista') return
    const t = setTimeout(() => cargarLista(buscarEst, 0), buscarEst ? 350 : 0)
    return () => clearTimeout(t)
  }, [sub, buscarEst, cargarLista])

  useEffect(() => {
    if (!estudioIdInicial) return
    apiFetch(`/estudios/${estudioIdInicial}`).then(async res => {
      if (!res?.ok) return
      const data = await res.json()
      setEstudioId(data.id); setNombre(data.nombre); setEscala(data.escala ?? 1); setCalibrado((data.escala ?? 1) !== 1)
      setDescripcion(data.descripcion ?? '')
      setImagen(`data:${data.imagenTipo};base64,${data.imagenBase64}`)
      pendingNormRef.current = data.trazos ?? []
      // skipSaveRef = true ANTES del setTrazos([]) — sino el useEffect de autosave dispara
      // primero con trazos=[] y sobreescribe los trazos reales en el back. El ResizeObserver
      // setea skipSaveRef de nuevo cuando inyecta los trazos reales, pero para entonces el
      // back ya recibió el [].
      skipSaveRef.current = true
      setTrazos([]); setSub('editor')
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function seleccionarArchivo(file) {
    if (!file || !file.type.startsWith('image/')) return
    const nombreLimpio = file.name.replace(/\.[^/.]+$/, '').replace(/[_\-]+/g, ' ').trim()
    setNombrePendiente(nombreLimpio)
    setPendingFile(file)
  }

  async function procesarArchivo(file, nombreFinal) {
    if (!file || !file.type.startsWith('image/')) return
    const pacId = pacienteIdInicial ?? pacIdUpload
    if (!pacId) { setErrSubida('Tenés que seleccionar un paciente antes de subir el estudio.'); return }
    setSubiendo(true); setErrSubida(null); setPendingFile(null)
    const fd = new FormData()
    fd.append('imagen', file)
    fd.append('nombre', nombreFinal || file.name)
    fd.append('escala', '1')
    fd.append('pacienteId', pacId)
    let res
    try { res = await apiFetch('/estudios', { method: 'POST', body: fd }) }
    catch (e) { setSubiendo(false); setErrSubida('No se pudo conectar con el servidor'); return }
    if (!res) { setSubiendo(false); setErrSubida('Tu sesión expiró. Iniciá sesión nuevamente.'); return }
    if (!res.ok) {
      const err = await res.json().catch(() => null)
      setSubiendo(false); setErrSubida(err?.error || `Error al subir la imagen (${res.status})`); return
    }
    const data = await res.json()
    setEstudioId(data.id); setNombre(file.name)
    setImagen(URL.createObjectURL(file))
    setTrazos([]); resetInProgress(); setEscala(1); setCalibrado(false)
    setSubiendo(false); setSub('editor')
  }

  // ── Demo mode: cuando el user hace "+ Nuevo estudio", auto-cargamos la radiografía
  // preloaded (/demo/estudio.jpg) y saltamos directo al editor. Skip del file picker.
  useEffect(() => {
    if (!demoMode || sub !== 'upload' || subiendo || estudioId) return
    const pacId = pacienteIdInicial ?? pacIdUpload
    if (!pacId) return // sin paciente no arrancamos — el modal de selección se muestra igual
    let cancelado = false
    fetch('/demo/estudio.jpg')
      .then(r => r.blob())
      .then(blob => {
        if (cancelado) return
        const file = new File([blob], 'Radiografia-demo.jpg', { type: blob.type || 'image/jpeg' })
        procesarArchivo(file, 'Estudio demo')
      })
      .catch(() => {})
    return () => { cancelado = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode, sub, pacIdUpload, pacienteIdInicial])

  // ── Demo mode: si la auto-subida falla (ej. límite alcanzado, el mock devuelve 403)
  // el user quedaba stuck en la pantalla "Nuevo estudio" viendo un error feo. Detectamos
  // el fallo por errSubida y volvemos a la ficha del paciente. El modal global del demo
  // (DemoApp → 'demo-limit') ya le explicó por qué no se pudo.
  useEffect(() => {
    if (!demoMode || !errSubida || !onVolver) return
    const t = setTimeout(() => { setErrSubida(null); onVolver() }, 50)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode, errSubida])

  // Disparado por "+ Nuevo estudio" en la lista: abre un modal para elegir/crear paciente antes del upload.
  async function abrirNuevoEstudio() {
    if (pacientesOpts.length === 0) {
      const res = await apiFetch('/pacientes?size=200')
      if (res?.ok) { const d = await res.json(); setPacientesOpts(Array.isArray(d) ? d : (d.content ?? [])) }
    }
    setPacSelTempUpload('')
    setModalPacUpload(true)
  }

  function confirmarPacienteUpload() {
    if (!pacSelTempUpload) return
    setPacIdUpload(pacSelTempUpload)
    setModalPacUpload(false)
    setSub('upload')
  }

  async function cargarEstudio(id) {
    const res = await apiFetch(`/estudios/${id}`)
    if (!res?.ok) return
    const data = await res.json()
    setEstudioId(data.id); setNombre(data.nombre); setEscala(data.escala ?? 1); setCalibrado((data.escala ?? 1) !== 1)
    setDescripcion(data.descripcion ?? '')
    setImagen(`data:${data.imagenTipo};base64,${data.imagenBase64}`)
    pendingNormRef.current = data.trazos ?? []
    skipSaveRef.current = true
    setTrazos([]); resetInProgress(); setSub('editor')
  }

  async function handleEliminar(id) {
    if (!await openConfirm('¿Eliminar este estudio?')) return
    await apiFetch(`/estudios/${id}`, { method: 'DELETE' })
    cargarLista(buscarEst, 0)
  }

  async function handleEliminarDesdeEditor() {
    if (!estudioId) return
    if (!await openConfirm('¿Eliminar este estudio? Esta acción no se puede deshacer.')) return
    await apiFetch(`/estudios/${estudioId}`, { method: 'DELETE' })
    if (onVolver) { onVolver() } else { setSub('lista'); setImagen(null); setTrazos([]); resetInProgress() }
  }

  async function handleDescargar() {
    const canvas = canvasRef.current
    if (!canvas || !imagen) return
    const temp = document.createElement('canvas')
    temp.width = canvas.width
    temp.height = canvas.height
    const ctx = temp.getContext('2d')
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, temp.width, temp.height)
    const img = new Image()
    img.src = imagen
    await new Promise(res => { img.onload = res; img.onerror = res })
    const scale = Math.min(temp.width / img.naturalWidth, temp.height / img.naturalHeight)
    const w = img.naturalWidth * scale
    const h = img.naturalHeight * scale
    ctx.drawImage(img, (temp.width - w) / 2, (temp.height - h) / 2, w, h)
    ctx.drawImage(canvas, 0, 0)
    const a = document.createElement('a')
    a.href = temp.toDataURL('image/png')
    a.download = `${nombre || 'estudios'}.png`
    a.click()
  }

  const redibujar = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height)
    // El canvas se escala con CSS al hacer zoom (el buffer interno mantiene resolución fija —
    // ver comentario en el ResizeObserver más abajo). Eso significa que cualquier grosor/radio
    // dibujado en unidades del buffer se ve amplificado ×zoom en pantalla: a zoom 300%, una línea
    // de 1px se ve como 3px. Compensamos dividiendo por el zoom actual, así el grosor/radio FINAL
    // en pantalla se mantiene constante sin importar cuánto zoom esté aplicado — que es lo que el
    // usuario espera al elegir "1x" (el mínimo) y es clave para precisión en mediciones/calibrado.
    const z  = zoom || 1
    const lw = (px) => px / z   // grosor de línea compensado
    const pr = (px) => px / z   // radio de punto/handle compensado
    let nLong = 0
    const etiquetas = []   // rects de etiquetas ya dibujadas → las siguientes se corren si chocan
    for (const [i, t] of trazos.entries()) {
      if (t.tipo === 'punto') {
        ctx.fillStyle = t.color ?? COLOR_PUNTO; ctx.beginPath(); ctx.arc(t.x, t.y, pr(RADIOS_PUNTO[t.grosor ?? 1]), 0, Math.PI * 2); ctx.fill()
      } else if (t.tipo === 'linea') {
        const mL = herramienta === 'angulo-lineas' || herramienta === 'longitud'
        const eS = herramienta === 'angulo-lineas' && lineasSel.some(s => s.idx === i)
        const eH = mL && lineaHover === i && !eS
        const cL = t.color ?? COLOR_LINEA
        ctx.strokeStyle = (eS || eH) ? COLOR_ANGULO : cL; ctx.fillStyle = (eS || eH) ? COLOR_ANGULO : cL
        const gL = GROSORES_LINEA[t.grosor ?? 1]
        ctx.lineWidth = lw(eS ? gL * 1.8 : eH ? gL * 1.4 : gL); ctx.globalAlpha = eH ? 0.65 : 1
        ctx.beginPath(); ctx.moveTo(t.x1, t.y1); ctx.lineTo(t.x2, t.y2); ctx.stroke()
        ctx.beginPath(); ctx.arc(t.x1, t.y1, pr(3), 0, Math.PI * 2); ctx.fill()
        ctx.beginPath(); ctx.arc(t.x2, t.y2, pr(3), 0, Math.PI * 2); ctx.fill()
        ctx.globalAlpha = 1; ctx.lineWidth = lw(gL)
      } else if (t.tipo === 'angulo') {
        ctx.strokeStyle = COLOR_ANGULO; ctx.fillStyle = COLOR_ANGULO; ctx.lineWidth = lw(2)
        ctx.beginPath(); ctx.moveTo(t.vx, t.vy); ctx.lineTo(t.ax1, t.ay1); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(t.vx, t.vy); ctx.lineTo(t.ax2, t.ay2); ctx.stroke()
        ctx.beginPath(); ctx.arc(t.vx, t.vy, pr(4), 0, Math.PI * 2); ctx.fill()
        const { midA, r } = dibujarArco(ctx, t.vx, t.vy, t.ax1, t.ay1, t.ax2, t.ay2)
        dibujarEtiqueta(ctx, `${t.grados.toFixed(1)}°`, t.vx + (r + 35) * Math.cos(midA) - 14, t.vy + (r + 35) * Math.sin(midA) + 5,
          { ocupadas: etiquetas, dir: { x: Math.cos(midA), y: Math.sin(midA) }, ancla: { x: t.vx, y: t.vy } })
      } else if (t.tipo === 'angulo-lineas') {
        ctx.strokeStyle = COLOR_ANGULO; ctx.fillStyle = COLOR_ANGULO; ctx.lineWidth = lw(2)
        const fa1 = anguloHaciaLinea(t.ix, t.iy, t.a1, t.mid1x, t.mid1y)
        const fa2 = anguloHaciaLinea(t.ix, t.iy, t.a2, t.mid2x, t.mid2y)
        const arm1x = t.ix + 50 * Math.cos(fa1), arm1y = t.iy + 50 * Math.sin(fa1)
        const arm2x = t.ix + 50 * Math.cos(fa2), arm2y = t.iy + 50 * Math.sin(fa2)
        ctx.beginPath(); ctx.arc(t.ix, t.iy, pr(4), 0, Math.PI * 2); ctx.fill()
        const { midA, r } = dibujarArco(ctx, t.ix, t.iy, arm1x, arm1y, arm2x, arm2y)
        dibujarEtiqueta(ctx, `${t.grados.toFixed(1)}°`, t.ix + (r + 35) * Math.cos(midA) - 14, t.iy + (r + 35) * Math.sin(midA) + 5,
          { ocupadas: etiquetas, dir: { x: Math.cos(midA), y: Math.sin(midA) }, ancla: { x: t.ix, y: t.iy } })
      } else if (t.tipo === 'longitud') {
        nLong++
        const dx = t.x2 - t.x1, dy = t.y2 - t.y1, len = Math.hypot(dx, dy)
        if (len === 0) continue
        const nx = -dy / len, ny = dx / len
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = lw(2)
        const drawTick = (x, y) => { ctx.beginPath(); ctx.moveTo(x + nx * 7, y + ny * 7); ctx.lineTo(x - nx * 7, y - ny * 7); ctx.stroke() }
        drawTick(t.x1, t.y1); drawTick(t.x2, t.y2); ctx.lineWidth = lw(2)
        const label = `L${nLong}: ${t.mm.toFixed(1)} mm`
        const mx = (t.x1 + t.x2) / 2 + nx * 22, my = (t.y1 + t.y2) / 2 + ny * 22
        dibujarEtiqueta(ctx, label, mx - label.length * 4, my + 5,
          { ocupadas: etiquetas, dir: { x: nx, y: ny }, ancla: { x: (t.x1 + t.x2) / 2, y: (t.y1 + t.y2) / 2 } })
      } else if (t.tipo === 'circulo') {
        ctx.strokeStyle = t.color ?? COLOR_LINEA; ctx.fillStyle = t.color ?? COLOR_LINEA; ctx.lineWidth = lw(GROSORES_LINEA[t.grosor ?? 1]); ctx.globalAlpha = 1
        ctx.beginPath(); ctx.arc(t.cx, t.cy, t.r, 0, Math.PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.arc(t.cx, t.cy, pr(3), 0, Math.PI * 2); ctx.fill()
      } else if (t.tipo === 'cuadrado') {
        ctx.strokeStyle = t.color ?? COLOR_LINEA; ctx.lineWidth = lw(GROSORES_LINEA[t.grosor ?? 1]); ctx.globalAlpha = 1
        ctx.strokeRect(t.x1, t.y1, t.x2 - t.x1, t.y2 - t.y1)
      }
    }
    if (herramienta === 'linea' && primerPunto) {
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw(GROSORES_LINEA[grosor])
      ctx.beginPath(); ctx.arc(primerPunto.x, primerPunto.y, pr(RADIOS_PUNTO[1]), 0, Math.PI * 2); ctx.fill()
      if (mouse) { ctx.beginPath(); ctx.moveTo(primerPunto.x, primerPunto.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); ctx.beginPath(); ctx.arc(mouse.x, mouse.y, pr(3), 0, Math.PI * 2); ctx.fill() }
    }
    if (herramienta === 'calibrar' && primerPunto) {
      const CAL = '#f59e0b'
      ctx.strokeStyle = CAL; ctx.fillStyle = CAL; ctx.lineWidth = lw(2)
      ctx.setLineDash([5, 4])
      ctx.beginPath(); ctx.arc(primerPunto.x, primerPunto.y, pr(RADIOS_PUNTO[1]), 0, Math.PI * 2); ctx.fill()
      if (mouse) { ctx.beginPath(); ctx.moveTo(primerPunto.x, primerPunto.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); ctx.beginPath(); ctx.arc(mouse.x, mouse.y, pr(3), 0, Math.PI * 2); ctx.fill() }
      ctx.setLineDash([])
    }
    if (herramienta === 'circulo' && primerPunto && mouse) {
      const r = Math.hypot(mouse.x - primerPunto.x, mouse.y - primerPunto.y)
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw(GROSORES_LINEA[grosor])
      ctx.beginPath(); ctx.arc(primerPunto.x, primerPunto.y, r, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(primerPunto.x, primerPunto.y, pr(3), 0, Math.PI * 2); ctx.fill()
    }
    if (herramienta === 'cuadrado' && primerPunto && mouse) {
      ctx.strokeStyle = color; ctx.lineWidth = lw(GROSORES_LINEA[grosor])
      ctx.strokeRect(primerPunto.x, primerPunto.y, mouse.x - primerPunto.x, mouse.y - primerPunto.y)
    }
    if (herramienta === 'borrar' && borrarHover !== -1 && trazos[borrarHover]) {
      const t = trazos[borrarHover]
      ctx.save(); ctx.strokeStyle = 'rgba(239,68,68,0.85)'; ctx.fillStyle = 'rgba(239,68,68,0.85)'; ctx.lineCap = 'round'
      if (t.tipo === 'punto') { ctx.lineWidth = lw(3); ctx.beginPath(); ctx.arc(t.x, t.y, pr((RADIOS_PUNTO[t.grosor ?? 1] ?? 2) + 5), 0, Math.PI * 2); ctx.stroke() }
      else if (t.tipo === 'linea' || t.tipo === 'longitud') { ctx.lineWidth = lw(7); ctx.beginPath(); ctx.moveTo(t.x1, t.y1); ctx.lineTo(t.x2, t.y2); ctx.stroke() }
      else if (t.tipo === 'angulo') { ctx.lineWidth = lw(3); ctx.beginPath(); ctx.arc(t.vx, t.vy, pr(12), 0, Math.PI * 2); ctx.stroke() }
      else if (t.tipo === 'angulo-lineas') { ctx.lineWidth = lw(3); ctx.beginPath(); ctx.arc(t.ix, t.iy, pr(12), 0, Math.PI * 2); ctx.stroke() }
      else if (t.tipo === 'circulo') { ctx.lineWidth = lw(8); ctx.beginPath(); ctx.arc(t.cx, t.cy, t.r, 0, Math.PI * 2); ctx.stroke() }
      else if (t.tipo === 'cuadrado') { ctx.lineWidth = lw(6); ctx.strokeRect(Math.min(t.x1, t.x2), Math.min(t.y1, t.y2), Math.abs(t.x2 - t.x1), Math.abs(t.y2 - t.y1)) }
      ctx.restore()
    }
  }, [trazos, primerPunto, mouse, herramienta, lineasSel, lineaHover, borrarHover, color, zoom])

  useEffect(() => { redibujar() }, [redibujar])
  useEffect(() => {
    if (!imagen) return
    const container = containerRef.current; if (!container) return
    const observer = new ResizeObserver(() => {
      const canvas = canvasRef.current; if (!canvas) return
      // Sólo redimensionar el buffer interno del canvas cuando estamos en zoom 1 (fit-to-container).
      // Si estamos zoomeados, el container cambia de tamaño por el scrollbar y no queremos perder los trazos.
      if (zoomRef.current === 1) {
        canvas.width = container.clientWidth; canvas.height = container.clientHeight
      }
      if (pendingNormRef.current) {
        skipSaveRef.current = true
        setTrazos(desnormalizarTrazos(pendingNormRef.current, canvas.width, canvas.height, escala))
        pendingNormRef.current = null
      }
      redibujar()
    })
    observer.observe(container); return () => observer.disconnect()
  }, [imagen, redibujar, escala])

  useEffect(() => {
    if (!estudioId || !canvasRef.current) return
    if (skipSaveRef.current) { skipSaveRef.current = false; return }
    if (debounceRef.current) clearTimeout(debounceRef.current)
    setEstadoGuardado('guardando')
    const canvas = canvasRef.current
    debounceRef.current = setTimeout(async () => {
      await apiFetch(`/estudios/${estudioId}`, {
        method: 'PUT',
        body: JSON.stringify({ trazos: normalizarTrazos(trazos, canvas.width, canvas.height), escala, pacienteId: pacienteIdInicial ?? null, descripcion: latestRef.current.descripcion ?? '' })
      })
      setEstadoGuardado('guardado')
    }, 600)
  }, [trazos]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    latestRef.current = { trazos, escala, descripcion, estudioId }
  })

  useEffect(() => {
    if (!estudioId || !canvasRef.current) return
    if (descDebounceRef.current) clearTimeout(descDebounceRef.current)
    setEstadoGuardado('guardando')
    const canvas = canvasRef.current
    descDebounceRef.current = setTimeout(async () => {
      const { trazos: t, escala: esc } = latestRef.current
      await apiFetch(`/estudios/${estudioId}`, {
        method: 'PUT',
        body: JSON.stringify({ trazos: normalizarTrazos(t, canvas.width, canvas.height), escala: esc, pacienteId: pacienteIdInicial ?? null, descripcion })
      })
      setEstadoGuardado('guardado')
    }, 800)
  }, [descripcion]) // eslint-disable-line react-hooks/exhaustive-deps

  function getCoordsFromEvent(e) {
    const canvas = canvasRef.current
    const r = canvas.getBoundingClientRect()
    // Mapear coords del mouse del espacio visual (que incluye el zoom CSS) al espacio interno del canvas.
    const scaleX = canvas.width  / r.width
    const scaleY = canvas.height / r.height
    return { x: (e.clientX - r.left) * scaleX, y: (e.clientY - r.top) * scaleY }
  }
  function lineaCercana(x, y, excluir = []) {
    let best = -1, bestDist = 10
    trazos.forEach((t, i) => { if (t.tipo !== 'linea' || excluir.some(s => (typeof s === 'object' ? s.idx : s) === i)) return; const d = distPuntoSegmento(x, y, t.x1, t.y1, t.x2, t.y2); if (d < bestDist) { bestDist = d; best = i } })
    return best
  }
  function handleCanvasClick(e) {
    const { x, y } = getCoordsFromEvent(e)
    // Helper: oculta el banner cuando se completa la operación. El user puede volver a clickear
    // la herramienta en el toolbar para que reaparezca.
    const completar = () => setHerramientaUserSelected(null)
    if (herramienta === 'punto') { setTrazos(prev => [...prev, { tipo: 'punto', x, y, grosor, color }]); completar() }
    else if (herramienta === 'linea') {
      if (!primerPunto) setPrimerPunto({ x, y })
      else { setTrazos(prev => [...prev, { tipo: 'linea', x1: primerPunto.x, y1: primerPunto.y, x2: x, y2: y, color, grosor }]); setPrimerPunto(null); completar() }
    } else if (herramienta === 'longitud') {
      const idx = lineaCercana(x, y); if (idx === -1) return
      const t = trazos[idx]; const px = Math.hypot(t.x2 - t.x1, t.y2 - t.y1)
      setTrazos(prev => [...prev, { tipo: 'longitud', x1: t.x1, y1: t.y1, x2: t.x2, y2: t.y2, px, mm: px / escala }])
      completar()
    } else if (herramienta === 'angulo-lineas') {
      const idx = lineaCercana(x, y, lineasSel); if (idx === -1) return
      const nuevasSel = [...lineasSel, { idx, cx: x, cy: y }]
      if (nuevasSel.length === 2) {
        const t1 = trazos[nuevasSel[0].idx], t2 = trazos[nuevasSel[1].idx]
        const inter = interseccionLineas(t1, t2); if (!inter) { setLineasSel([]); return }
        const a1 = Math.atan2(t1.y2 - t1.y1, t1.x2 - t1.x1), a2 = Math.atan2(t2.y2 - t2.y1, t2.x2 - t2.x1)
        const fa1 = anguloHaciaLinea(inter.ix, inter.iy, a1, nuevasSel[0].cx, nuevasSel[0].cy)
        const fa2 = anguloHaciaLinea(inter.ix, inter.iy, a2, nuevasSel[1].cx, nuevasSel[1].cy)
        let diff = fa2 - fa1
        if (diff > Math.PI) diff -= 2 * Math.PI
        if (diff < -Math.PI) diff += 2 * Math.PI
        diff = Math.abs(diff) * 180 / Math.PI
        setTrazos(prev => [...prev, { tipo: 'angulo-lineas', ix: inter.ix, iy: inter.iy, a1, a2, mid1x: nuevasSel[0].cx, mid1y: nuevasSel[0].cy, mid2x: nuevasSel[1].cx, mid2y: nuevasSel[1].cy, grados: diff }])
        setLineasSel([])
        completar()
      } else setLineasSel(nuevasSel)
    } else if (herramienta === 'circulo') {
      if (!primerPunto) setPrimerPunto({ x, y })
      else { const r = Math.hypot(x-primerPunto.x, y-primerPunto.y); setTrazos(prev => [...prev, { tipo: 'circulo', cx: primerPunto.x, cy: primerPunto.y, rx: x, ry: y, r, color, grosor }]); setPrimerPunto(null); completar() }
    } else if (herramienta === 'cuadrado') {
      if (!primerPunto) setPrimerPunto({ x, y })
      else { setTrazos(prev => [...prev, { tipo: 'cuadrado', x1: primerPunto.x, y1: primerPunto.y, x2: x, y2: y, color, grosor }]); setPrimerPunto(null); completar() }
    } else if (herramienta === 'borrar') {
      const idx = trazoCercanoParaBorrar(x, y, trazos); if (idx === -1) return
      setTrazos(prev => prev.filter((_, i) => i !== idx)); setBorrarHover(-1)
      completar()
    } else if (herramienta === 'calibrar') {
      // Obligamos zoom >= 1.5x antes de aceptar clicks de calibrado — sin zoom, la precisión al
      // marcar las marcas del reglero es pobre y la escala queda inexacta. El banner del paso 1
      // sigue visible hasta que el user ajuste el zoom.
      if (zoom < 1.5) return
      if (!primerPunto) { setPrimerPunto({ x, y }) }
      else {
        const px = Math.hypot(x - primerPunto.x, y - primerPunto.y)
        const nuevaEscala = parseFloat((px / 10).toFixed(4))
        setEscala(nuevaEscala)
        setCalibrado(true)
        setPrimerPunto(null)
        setHerramienta('longitud')
        completar()
        // Persistimos la calibración de inmediato — el autosave debounced sólo escucha
        // cambios de `trazos` y `descripcion`, así que sin este PUT explícito la escala se
        // perdería si el usuario vuelve atrás sin hacer otra acción.
        if (estudioId && canvasRef.current) {
          const canvas = canvasRef.current
          if (debounceRef.current) { clearTimeout(debounceRef.current); debounceRef.current = null }
          setEstadoGuardado('guardando')
          apiFetch(`/estudios/${estudioId}`, {
            method: 'PUT',
            body: JSON.stringify({
              trazos: normalizarTrazos(trazos, canvas.width, canvas.height),
              escala: nuevaEscala,
              pacienteId: pacienteIdInicial ?? null,
              descripcion,
            }),
          }).then(res => setEstadoGuardado(res?.ok ? 'guardado' : null))
        }
      }
    }
  }
  function handleMouseMove(e) {
    const pos = getCoordsFromEvent(e); setMouse(pos)
    if (herramienta === 'angulo-lineas') setLineaHover(lineaCercana(pos.x, pos.y, lineasSel))
    else if (herramienta === 'longitud') setLineaHover(lineaCercana(pos.x, pos.y))
    else setLineaHover(-1)
    if (herramienta === 'borrar') setBorrarHover(trazoCercanoParaBorrar(pos.x, pos.y, trazos))
    else setBorrarHover(-1)
  }
  function resetInProgress() { setPrimerPunto(null); setLineasSel([]); setLineaHover(-1); setBorrarHover(-1) }
  function handleDeshacer() {
    if (herramienta === 'angulo-lineas' && lineasSel.length > 0) { setLineasSel([]); return }
    if (primerPunto) { setPrimerPunto(null); return }
    setTrazos(prev => prev.slice(0, -1))
  }

  const sinAcciones = trazos.length === 0 && !primerPunto && lineasSel.length === 0
  // Instrucciones contextuales por herramienta + estado. Render como banner destacado arriba del
  // canvas (no como hint chiquito en el toolbar). { titulo, detalle, paso?, total? }.
  const stepInfo = (() => {
    if (herramienta === 'calibrar' && zoom < 1.5 && !primerPunto) return { titulo: 'Calibrá el estudio',     detalle: 'Encontrá el reglero en la imagen y hacé zoom para verlo grande (mínimo 150%). Más zoom = mediciones más precisas.', paso: 1, total: 3 }
    if (herramienta === 'calibrar' && zoom >= 1.5 && !primerPunto) return { titulo: 'Calibrá el estudio',    detalle: 'Hacé click sobre una marca larga del reglero',                                                                       paso: 2, total: 3, calibrarMarca: 1 }
    if (herramienta === 'calibrar' &&  primerPunto)                return { titulo: 'Seguí calibrando',      detalle: 'Hacé click sobre la siguiente marca larga (separada 10 mm)',                                                          paso: 3, total: 3, calibrarMarca: 2 }
    if (herramienta === 'longitud')                  return { titulo: 'Medí una línea',             detalle: 'Hacé click sobre cualquier línea que hayas trazado para medirla' }
    if (herramienta === 'angulo-lineas' && lineasSel.length === 0) return { titulo: 'Medí un ángulo', detalle: 'Hacé click sobre la primera línea',  paso: 1, total: 2 }
    if (herramienta === 'angulo-lineas' && lineasSel.length === 1) return { titulo: 'Medí un ángulo', detalle: 'Hacé click sobre la segunda línea',  paso: 2, total: 2 }
    if (herramienta === 'linea'   &&  primerPunto)   return { titulo: 'Trazá la línea',             detalle: 'Hacé click para fijar el segundo punto',                          paso: 2, total: 2 }
    if (herramienta === 'linea'   && !primerPunto)   return { titulo: 'Trazá una línea',            detalle: 'Hacé click para fijar el primer punto',                           paso: 1, total: 2 }
    if (herramienta === 'circulo' && !primerPunto)   return { titulo: 'Dibujá un círculo',          detalle: 'Hacé click para fijar el centro',                                  paso: 1, total: 2 }
    if (herramienta === 'circulo' &&  primerPunto)   return { titulo: 'Dibujá un círculo',          detalle: 'Hacé click para fijar el radio',                                   paso: 2, total: 2 }
    if (herramienta === 'cuadrado' && !primerPunto)  return { titulo: 'Dibujá un cuadrado',         detalle: 'Hacé click para fijar la primera esquina',                         paso: 1, total: 2 }
    if (herramienta === 'cuadrado' &&  primerPunto)  return { titulo: 'Dibujá un cuadrado',         detalle: 'Hacé click para fijar la esquina opuesta',                         paso: 2, total: 2 }
    if (herramienta === 'borrar')                    return { titulo: 'Borrar trazo',               detalle: 'Hacé click sobre un trazo para eliminarlo' }
    return null
  })()
  const ERASER_CURSOR = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><path d="M3 19 L8 19 L19 8 L14 3 L3 14 Z" fill="white" stroke="#444" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 14 L8 9 L13 14 L8 19 L3 19 Z" fill="#fca5a5" stroke="#444" stroke-width="1.5" stroke-linejoin="round"/></svg>')}") 3 19, crosshair`
  // Lapicito SVG con la punta en (1, 21). Hotspot en la punta para que el trazo arranque exactamente
  // donde el usuario apunta. Fallback a crosshair si el navegador no acepta el url().
  const PENCIL_CURSOR = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><path d="M1 21 L4.5 17.5 L4.5 19.5 L2.5 21.5 Z" fill="#1f2937"/><path d="M4.5 17.5 L7 15 L9 17 L6.5 19.5 Z" fill="#fbbf24" stroke="#1f2937" stroke-width="0.6"/><path d="M7 15 L16 6 L18.5 8.5 L9 18 Z" fill="#fcd34d" stroke="#1f2937" stroke-width="0.8" stroke-linejoin="round"/><path d="M16 6 L18 4 L20.5 6.5 L18.5 8.5 Z" fill="#f87171" stroke="#1f2937" stroke-width="0.6" stroke-linejoin="round"/></svg>')}") 1 21, crosshair`
  // Lapicito blanco con contorno oscuro fino — visible sobre fondos claros y oscuros (radiografías).
  // La punta queda en negro sólido para que se note exactamente dónde apunta.
  // Hotspot en (1,21).
  const PENCIL_CURSOR_V2 = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><path d="M1 21 L4.5 17.5 L4.5 19.5 L2.5 21.5 Z" fill="#111827"/><path d="M4.5 17.5 L7 15 L9 17 L6.5 19.5 Z" fill="#ffffff" stroke="#111827" stroke-width="0.7"/><path d="M7 15 L16 6 L18.5 8.5 L9 18 Z" fill="#ffffff" stroke="#111827" stroke-width="0.7" stroke-linejoin="round"/><path d="M16 6 L18 4 L20.5 6.5 L18.5 8.5 Z" fill="#ffffff" stroke="#111827" stroke-width="0.7" stroke-linejoin="round"/></svg>')}") 1 21, crosshair`
  const canvasCursor = herramienta === 'borrar' ? ERASER_CURSOR : (herramienta === 'angulo-lineas' || herramienta === 'longitud') ? (lineaHover !== -1 ? 'pointer' : 'default') : PENCIL_CURSOR_V2

  // ── CARGANDO estudio existente ──
  if (sub === 'cargando') return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <PageBar>
        <BackBtn onClick={onVolver} />
        <PageTitle>Cargando estudio…</PageTitle>
      </PageBar>
      <Cargando />
    </div>
  )

  // ── UPLOAD ──
  if (sub === 'upload') return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <PageBar>
        <BackBtn onClick={onVolver ?? (() => setSub('lista'))} />
        <PageTitle>Nuevo estudio</PageTitle>
      </PageBar>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Upload size={40} strokeWidth={1} color={T.gray5} />
        <span style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, fontFamily: T.font }}>
          Seleccioná una imagen radiográfica para comenzar
        </span>
        {errSubida && (
          <span style={{ fontSize: 12, color: T.red, fontFamily: T.font, maxWidth: 320, textAlign: 'center' }}>{errSubida}</span>
        )}
        <Btn onClick={() => { setErrSubida(null); inputRef.current?.click() }} disabled={subiendo}>
          {subiendo ? 'Subiendo…' : 'Seleccionar imagen'}
        </Btn>
        <input ref={inputRef} type="file" accept="image/*" onChange={e => seleccionarArchivo(e.target.files[0])} style={{ display: 'none' }} />
      </div>

      {pendingFile && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={e => { if (e.target === e.currentTarget) setPendingFile(null) }}>
          <div style={{ background: T.white, padding: 28, width: 380, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <span style={{ fontSize: 13, fontFamily: T.font, fontWeight: 500, letterSpacing: '0.06em', color: T.black }}>Nombre del estudio</span>
            <div>
              <FieldLabel>Nombre *</FieldLabel>
              <Input
                autoFocus
                value={nombrePendiente}
                onChange={e => setNombrePendiente(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && nombrePendiente.trim()) procesarArchivo(pendingFile, nombrePendiente.trim()) }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Btn variant="outline" onClick={() => { setPendingFile(null); if (inputRef.current) inputRef.current.value = '' }}>Cancelar</Btn>
              <Btn disabled={!nombrePendiente.trim() || subiendo} onClick={() => procesarArchivo(pendingFile, nombrePendiente.trim())}>
                {subiendo ? 'Subiendo…' : 'Continuar'}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  // ── NUEVO PACIENTE (desde modal asignar o desde "Nuevo estudio") ──
  if (sub === 'nuevo-paciente') {
    return (
      <VistaNuevoPaciente
        apiFetch={apiFetch}
        onVolver={() => {
          // Si veníamos del flow "Nuevo estudio", al cancelar volvemos al modal de selección de paciente.
          if (intencionPostNuevo === 'upload') { setSub('lista'); setModalPacUpload(true) }
          else setSub('lista')
        }}
        onCreado={async (id) => {
          const rp = await apiFetch('/pacientes?size=200')
          if (rp?.ok) { const dp = await rp.json(); setPacientesOpts(Array.isArray(dp) ? dp : (dp.content ?? [])) }
          if (intencionPostNuevo === 'upload') {
            setPacIdUpload(id)
            setSub('upload')
          } else {
            setPacSelId(id)
            setSub('lista')
          }
        }}
      />
    )
  }

  // ── LISTA ──
  if (sub === 'lista') return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
      <PageBar>
        <PageTitle>Estudios</PageTitle>
        {!readOnly && <Btn onClick={abrirNuevoEstudio}>+ Nuevo estudio</Btn>}
      </PageBar>
      <div style={{ flex: 1, overflow: 'hidden', padding: '16px 24px 24px', display: 'flex', flexDirection: 'column' }}>

        <div style={{ padding: '4px 0 12px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', border: `1px solid ${T.gray1}`, height: 36, paddingLeft: 12, flex: 1, maxWidth: 360, borderRadius: 8, background: T.white }}>
            <span style={{ fontSize: 14, color: T.gray3, marginRight: 6, lineHeight: 1 }}>⌕</span>
            <input
              value={buscarEst} onChange={e => setBuscarEst(e.target.value)}
              placeholder="Buscar por nombre o paciente…"
              style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 13, fontFamily: T.font, color: T.black, letterSpacing: '0.04em', width: '100%' }}
            />
          </div>
          {metaEst && <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.06em', whiteSpace: 'nowrap', marginLeft: 'auto' }}>{metaEst.totalElements} estudios</span>}
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {cargandoLista ? (
            <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
          ) : lista.length === 0 ? (
            <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>{buscarEst ? 'Sin resultados' : 'No hay estudios guardados'}</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lista.map(a => (
                <EstudioCard key={a.id} a={a}
                  onAbrir={() => cargarEstudio(a.id)}
                  onEliminar={readOnly ? null : () => handleEliminar(a.id)}
                  onAsignar={readOnly || a.pacienteApellido ? null : () => abrirAsignacion(a.id)} />
              ))}
            </div>
          )}
          {!cargandoLista && !metaEst?.last && lista.length > 0 && (
            <div style={{ padding: '16px 0', display: 'flex', justifyContent: 'center' }}>
              <Btn variant="outline" onClick={() => cargarLista(buscarEst, (metaEst?.number ?? 0) + 1)} disabled={cargandoMasEst}>
                {cargandoMasEst ? 'Cargando…' : 'Cargar más'}
              </Btn>
            </div>
          )}
        </div>

      </div>

      {/* Modal nombre estudio */}
      {pendingFile && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={e => { if (e.target === e.currentTarget) setPendingFile(null) }}>
          <div style={{ background: T.white, padding: 28, width: 380, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <span style={{ fontSize: 13, fontFamily: T.font, fontWeight: 500, letterSpacing: '0.06em', color: T.black }}>Nombre del estudio</span>
            <div>
              <FieldLabel>Nombre *</FieldLabel>
              <Input
                autoFocus
                value={nombrePendiente}
                onChange={e => setNombrePendiente(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && nombrePendiente.trim()) procesarArchivo(pendingFile, nombrePendiente.trim()) }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Btn variant="outline" onClick={() => { setPendingFile(null); if (inputRef.current) inputRef.current.value = '' }}>Cancelar</Btn>
              <Btn disabled={!nombrePendiente.trim() || subiendo} onClick={() => procesarArchivo(pendingFile, nombrePendiente.trim())}>
                {subiendo ? 'Subiendo…' : 'Continuar'}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Modal asignar paciente (estudios legacy sin paciente) */}
      {asignandoId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={e => { if (e.target === e.currentTarget) setAsignandoId(null) }}>
          <div style={{ background: T.white, borderRadius: 12, padding: '28px 32px', width: 420, display: 'flex', flexDirection: 'column', gap: 20, boxShadow: '0 8px 32px rgba(0,0,0,0.14)' }}>
            <span style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, letterSpacing: '-0.02em', color: T.black }}>Asignar paciente</span>
            <div>
              <FieldLabel>Paciente</FieldLabel>
              <PacientePicker pacientes={pacientesOpts} value={pacSelId} onChange={setPacSelId} placeholder="Buscar por nombre o DNI…" />
            </div>
            <button
              onClick={() => { setIntencionPostNuevo('asignar'); setSub('nuevo-paciente') }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray4, textAlign: 'left', padding: 0, textDecoration: 'underline' }}
            >
              + Agregar nuevo paciente
            </button>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Btn variant="outline" onClick={() => setAsignandoId(null)}>Cancelar</Btn>
              <Btn onClick={confirmarAsignacion} disabled={!pacSelId}>Asignar</Btn>
            </div>
          </div>
        </div>
      )}

      {/* Modal seleccionar paciente para "Nuevo estudio" */}
      {modalPacUpload && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={e => { if (e.target === e.currentTarget) setModalPacUpload(false) }}>
          <div style={{ background: T.white, borderRadius: 12, padding: '28px 32px', width: 420, display: 'flex', flexDirection: 'column', gap: 20, boxShadow: '0 8px 32px rgba(0,0,0,0.14)' }}>
            <span style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, letterSpacing: '-0.02em', color: T.black }}>Seleccionar paciente</span>
            <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, lineHeight: 1.5 }}>Cada estudio queda asociado a un paciente. Elegí uno existente o cargá uno nuevo.</span>
            <div>
              <FieldLabel>Paciente</FieldLabel>
              <PacientePicker pacientes={pacientesOpts} value={pacSelTempUpload} onChange={setPacSelTempUpload} placeholder="Buscar por nombre o DNI…" />
            </div>
            <button
              onClick={() => { setIntencionPostNuevo('upload'); setModalPacUpload(false); setSub('nuevo-paciente') }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray4, textAlign: 'left', padding: 0, textDecoration: 'underline' }}
            >
              + Agregar nuevo paciente
            </button>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Btn variant="outline" onClick={() => setModalPacUpload(false)}>Cancelar</Btn>
              <Btn onClick={confirmarPacienteUpload} disabled={!pacSelTempUpload}>Continuar</Btn>
            </div>
          </div>
        </div>
      )}
      {confirmDialog}
    </div>
  )

  // ── EDITOR ──
  // ── Mobile: read-only, solo imagen + trazos guardados ───────────
  if (isMobile) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.black }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '0 12px', height: 44, gap: 8, flexShrink: 0, background: T.white, borderBottom: `1px solid ${T.gray1}` }}>
          <BackBtn onClick={() => { if (onVolver) { onVolver() } else { setSub('lista'); setImagen(null); setTrazos([]); resetInProgress() } }} />
          <span style={{ flex: 1, fontFamily: T.font, fontSize: 13, fontWeight: 500, color: T.black, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '0.02em' }}>{nombre}</span>
        </div>
        <div ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden', background: T.black }}>
          <div style={{ position: 'absolute', inset: 0 }}>
            <img src={imagen} alt={nombre} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', pointerEvents: 'none', userSelect: 'none' }} />
            <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Barra superior */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '0 12px', height: 44, borderBottom: `1px solid ${T.gray1}`, gap: 8, flexShrink: 0 }}>
        <BackBtn onClick={() => { if (onVolver) { onVolver() } else { setSub('lista'); setImagen(null); setTrazos([]); resetInProgress() } }} />
        <span style={{ flex: 1, fontFamily: T.font, fontSize: 12, fontWeight: 500, color: T.black, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '0.02em' }}>{nombre}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {estadoGuardado === 'guardando' && <span style={{ fontSize: 12, color: T.gray4, fontFamily: T.font, letterSpacing: '0.04em' }}>Guardando…</span>}
          {estadoGuardado === 'guardado'  && <span style={{ fontSize: 12, color: T.gray4, fontFamily: T.font, letterSpacing: '0.04em' }}>✓ Guardado</span>}
          <Btn variant="outline" size="sm" onClick={handleDescargar}>Descargar PNG</Btn>
        </div>
      </div>

      {/* Área principal: tres card panels */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', background: T.gray2, padding: '16px 20px', gap: 12 }}>

        {/* Card herramientas */}
        <div style={{ width: 168, flexShrink: 0, background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '14px 14px 6px', fontSize: 12, fontFamily: T.font, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontWeight: 600 }}>Herramientas</div>

          {/* ── Grupo Dibujar ── */}
          <SideSection label="Dibujar" />
          {HERRAMIENTAS_DIBUJAR.map(({ key, label, Ico }) => (
            <SideToolGroup key={key}>
              <SideToolBtn active={herramienta === key} onClick={() => { resetInProgress(); setHerramienta(key); setHerramientaUserSelected(key) }}>
                <Ico />{label}
              </SideToolBtn>
            </SideToolGroup>
          ))}

          {/* Grosor + Color — herramientas de dibujo */}
          {['punto', 'linea', 'circulo', 'cuadrado'].includes(herramienta) && (
            <div style={{ padding: '4px 14px 10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div>
                <span style={{ fontSize: 12, fontFamily: T.font, color: T.gray4, letterSpacing: '0.08em', textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>Grosor</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {[1, 2, 3].map(g => (
                    <button key={g} onClick={() => setGrosor(g)}
                      style={{ width: 34, height: 22, fontSize: 12, fontFamily: T.font, fontWeight: 600, border: `1px solid ${grosor === g ? T.black : T.gray2}`, background: grosor === g ? T.black : T.white, color: grosor === g ? T.white : T.gray4, cursor: 'pointer', borderRadius: 2 }}>
                      {GROSOR_LABELS[g]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span style={{ fontSize: 12, fontFamily: T.font, color: T.gray4, letterSpacing: '0.08em', textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>Color</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {COLORES_PRESET.map(c => (
                    <button key={c} onClick={() => setColor(c)}
                      style={{ width: 22, height: 22, background: c, border: color === c ? `2px solid ${T.black}` : `1px solid ${T.gray2}`, borderRadius: 3, cursor: 'pointer', outline: color === c ? '1px solid #888' : 'none', outlineOffset: 1 }} />
                  ))}
                  <label style={{ width: 22, height: 22, cursor: 'pointer', position: 'relative', border: `1px solid ${T.gray2}`, borderRadius: 3, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'conic-gradient(red,yellow,lime,aqua,blue,magenta,red)' }}>
                    <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ opacity: 0, position: 'absolute', inset: 0, width: '100%', height: '100%', cursor: 'pointer' }} />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ── Grupo Medir ── */}
          <SideSection label="Medir" top />
          {HERRAMIENTAS_MEDIR.map(({ key, label, Ico }) => {
            const efectivo = key === 'longitud' && !calibrado ? 'calibrar' : key
            return (
              <SideToolGroup key={key}>
                <SideToolBtn
                  active={herramienta === key}
                  onClick={() => { resetInProgress(); setHerramienta(efectivo); setHerramientaUserSelected(efectivo) }}
                  title={key === 'longitud' && !calibrado ? 'Calibrá primero la imagen' : key === 'calibrar' ? (calibrado ? 'Estudio calibrado · Click para recalibrar' : 'Estudio sin calibrar') : undefined}
                >
                  <Ico />{label}
                  {key === 'longitud' && !calibrado && <span style={{ marginLeft: 'auto', color: '#f59e0b', fontSize: 12, lineHeight: 1 }}>⚠</span>}
                  {key === 'calibrar' && (
                    <span style={{ marginLeft: 'auto', color: calibrado ? '#16a34a' : '#dc2626', fontSize: 13, lineHeight: 1, fontWeight: 700 }}>
                      {calibrado ? '✓' : '✗'}
                    </span>
                  )}
                </SideToolBtn>
                {key === 'calibrar' && calibrado && (
                  <div style={{ padding: '2px 14px 6px 36px', fontSize: 12, fontFamily: T.font, color: T.gray4, letterSpacing: '0.04em' }}>
                    Calibrado en: {escala.toFixed(2)} px/mm
                  </div>
                )}
              </SideToolGroup>
            )
          })}

          {/* ── Grupo Acciones ── */}
          <SideSection label="Acciones" top />
          <SideToolBtn active={false} onClick={handleDeshacer} disabled={sinAcciones}>
            ↩ Deshacer
          </SideToolBtn>
          <SideToolBtn active={false} onClick={() => { setTrazos([]); resetInProgress() }} disabled={sinAcciones}>
            ✕ Limpiar
          </SideToolBtn>

          {/* ── Preferencias ── */}
          <SideSection label="Preferencias" top />
          <div style={{ padding: '4px 14px 12px' }}>
            <button
              type="button"
              onClick={() => setMostrarIndicaciones(!mostrarIndicaciones)}
              title={mostrarIndicaciones ? 'Ocultar el banner de indicaciones' : 'Mostrar el banner de indicaciones'}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: T.gray4, fontFamily: T.font, fontSize: 12, textAlign: 'left' }}
            >
              <span style={{
                position: 'relative', flexShrink: 0,
                width: 28, height: 16, borderRadius: 100,
                background: mostrarIndicaciones ? T.black : T.gray1,
                transition: 'background 0.15s',
              }}>
                <span style={{
                  position: 'absolute', top: 2, left: mostrarIndicaciones ? 14 : 2,
                  width: 12, height: 12, borderRadius: '50%', background: T.white,
                  transition: 'left 0.15s',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                }} />
              </span>
              <span style={{ color: mostrarIndicaciones ? T.black : T.gray4, fontWeight: 500, lineHeight: 1.3 }}>
                Mostrar indicaciones
              </span>
            </button>
          </div>

        </div>

        {/* Card imagen / canvas — wrapper externo para overlays no-scrolleables */}
        <div style={{ flex: 1, position: 'relative', background: T.black, borderRadius: 12, overflow: 'hidden' }}>
          {/* Banner contextual de instrucción — fijo en la parte superior del canvas, fuera del
              scroll del contenido. Solo aparece si el user seleccionó manualmente la herramienta
              (no en auto-switches internos como calibrar → longitud). */}
          {mostrarIndicaciones && stepInfo && herramientaUserSelected === herramienta && (
            <div style={{
              position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
              background: 'rgba(17,17,17,0.92)', border: '1px solid rgba(255,255,255,0.18)',
              borderRadius: 10, padding: '10px 16px', zIndex: 10,
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)', maxWidth: 'calc(100% - 24px)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%' }}>
                {stepInfo.paso && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: '50%', background: T.white, color: T.black, fontFamily: T.mono, fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
                    {stepInfo.paso}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
                  <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.white, letterSpacing: '-0.005em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {stepInfo.titulo}
                  </span>
                  <span style={{ fontFamily: T.font, fontSize: 12, color: 'rgba(255,255,255,0.72)', lineHeight: 1.4 }}>
                    {stepInfo.detalle}
                  </span>
                </div>
                {stepInfo.total && (
                  <span style={{ fontFamily: T.mono, fontSize: 12, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.08em', paddingLeft: 4, borderLeft: '1px solid rgba(255,255,255,0.18)', whiteSpace: 'nowrap' }}>
                    {stepInfo.paso}/{stepInfo.total}
                  </span>
                )}
              </div>
              {stepInfo.calibrarMarca && (
                <ReglaIlustrativa marca={stepInfo.calibrarMarca} />
              )}
            </div>
          )}
          {/* Scroll container — se hace scrolleable cuando zoom > 1 */}
          <div
            ref={containerRef}
            style={{ width: '100%', height: '100%', overflow: zoom === 1 ? 'hidden' : 'auto', scrollbarGutter: 'stable' }}
          >
            {/* Wrapper escalable: a zoom 1 ocupa 100% (fit); a zoom > 1 crece y dispara scroll */}
            <div style={{ width: `${100 * zoom}%`, height: `${100 * zoom}%`, position: 'relative', minWidth: '100%', minHeight: '100%' }}>
              <img src={imagen} alt={nombre} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', pointerEvents: 'none', userSelect: 'none' }} />
              <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', cursor: canvasCursor }} onClick={handleCanvasClick} onMouseMove={handleMouseMove} onMouseLeave={() => { setMouse(null); setLineaHover(-1); setBorrarHover(-1) }} />
            </div>
          </div>

          {/* Overlays absolutos al wrapper externo — no se mueven con el scroll del contenido */}
          <div style={{ position: 'absolute', left: 12, bottom: 12, display: 'inline-flex', alignItems: 'center', gap: 0, background: 'rgba(17,17,17,0.85)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: 2, zIndex: 5 }}>
            <button onClick={() => setZoom(z => Math.max(0.5, +(z - 0.25).toFixed(2)))} disabled={zoom <= 0.5}
              style={{ width: 28, height: 26, background: 'none', border: 'none', color: zoom <= 0.5 ? 'rgba(255,255,255,0.3)' : T.white, cursor: zoom <= 0.5 ? 'default' : 'pointer', fontSize: 16, fontFamily: T.font, lineHeight: 1 }}>−</button>
            <button onClick={() => setZoom(1)}
              style={{ minWidth: 44, height: 26, padding: '0 8px', background: 'none', border: 'none', color: T.white, cursor: 'pointer', fontSize: 12, fontFamily: T.mono, letterSpacing: '0.05em' }}>{Math.round(zoom * 100)}%</button>
            <button onClick={() => setZoom(z => Math.min(5, +(z + 0.25).toFixed(2)))} disabled={zoom >= 5}
              style={{ width: 28, height: 26, background: 'none', border: 'none', color: zoom >= 5 ? 'rgba(255,255,255,0.3)' : T.white, cursor: zoom >= 5 ? 'default' : 'pointer', fontSize: 16, fontFamily: T.font, lineHeight: 1 }}>+</button>
          </div>

          <span style={{ position: 'absolute', bottom: 12, right: 16, fontSize: 12, color: 'rgba(255,255,255,0.4)', fontFamily: T.font, pointerEvents: 'none' }}>{nombre}</span>
        </div>

        {confirmDialog}

        {/* Card descripción / análisis */}
        <div style={{ width: 260, flexShrink: 0, background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 14px 8px', fontSize: 12, fontFamily: T.font, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontWeight: 600, borderBottom: `1px solid ${T.gray1}`, flexShrink: 0 }}>
            Descripción / Análisis
          </div>
          <textarea
            value={descripcion}
            onChange={e => setDescripcion(e.target.value)}
            placeholder="Escribí tus notas, hallazgos o diagnóstico sobre este estudio…"
            style={{
              flex: 1, resize: 'none', border: 'none', outline: 'none',
              padding: '12px 14px', fontFamily: T.font, fontSize: 12,
              color: T.black, lineHeight: 1.6, letterSpacing: '0.02em',
              background: T.white,
            }}
          />
        </div>
      </div>
    </div>
  )
}

export function SideSection({ label, top }) {
  return (
    <div style={{ padding: top ? '12px 14px 4px' : '4px 14px', fontSize: 12, fontFamily: 'var(--font, system-ui)', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, borderTop: top ? '1px solid #f3f4f6' : 'none', marginTop: top ? 6 : 0 }}>
      {label}
    </div>
  )
}

export function SideToolGroup({ children }) {
  return <div>{children}</div>
}

export function SideToolBtn({ active, onClick, title, disabled, children }) {
  const [hov, setHov] = useState(false)
  return (
    <button
      onClick={disabled ? undefined : onClick} title={title} disabled={disabled}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', height: 34, padding: '0 14px', border: 'none', background: active ? '#111' : hov && !disabled ? '#f3f4f6' : 'transparent', color: active ? '#fff' : disabled ? '#d1d5db' : hov ? '#111' : '#6b7280', cursor: disabled ? 'default' : 'pointer', fontFamily: 'system-ui, sans-serif', fontSize: 12, fontWeight: 500, letterSpacing: '0.02em', textAlign: 'left', transition: 'background 0.1s, color 0.1s' }}
    >
      {children}
    </button>
  )
}

export function EstudioFila({ a, onClick, onEliminar, onAsignar }) {
  const [hov, setHov] = useState(false)
  const [hovT, setHovT] = useState(false)
  return (
    <div
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 40px', padding: '0 24px', minHeight: 50, alignItems: 'center', borderBottom: `1px solid ${T.gray2}`, background: hov ? T.gray2 : T.white, transition: 'background 0.1s', cursor: 'pointer' }}
      onClick={onClick}
    >
      <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 500, color: T.black, letterSpacing: '0.02em' }}>{a.nombre}</span>
      <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4 }}>
        {a.pacienteApellido
          ? `${capitalizar(a.pacienteApellido)}, ${capitalizar(a.pacienteNombre)}`
          : onAsignar
            ? <button onClick={e => { e.stopPropagation(); onAsignar() }}
                style={{ background: 'none', border: `1px solid ${T.gray2}`, borderRadius: 2, padding: '2px 8px', fontFamily: T.font, fontSize: 12, color: T.gray4, cursor: 'pointer', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                + Asignar
              </button>
            : '—'}
      </span>
      <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4 }}>{a.cantidadTrazos} trazos</span>
      <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray3, letterSpacing: '0.04em' }}>{fmtFecha(a.dateCreated)}</span>
      <button onClick={e => { e.stopPropagation(); onEliminar() }}
        onMouseEnter={() => setHovT(true)} onMouseLeave={() => setHovT(false)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: hovT ? T.red : T.gray6, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'color 0.15s' }}>✕</button>
    </div>
  )
}

export function MovimientoCard({ m, onEliminar, onIrAConsulta }) {
  const [hov, setHov] = useState(false)
  const esIngreso = m.tipo === 'ingreso'
  const pendiente = m.tipo === 'pendiente'
  const esCobroOs = m.origen === 'cobro_os'
  const [y, mo, d] = (m.fecha || '').split('-')
  const fechaFmt = m.fecha ? `${d}/${mo}/${y}` : '—'
  // Los cobros de OS no se eliminan desde acá — el flow vivo está en la pestaña "Cobros"
  // (que confirma con el usuario que los ingresos vuelven a pendiente).
  const eliminable = m.id != null && m.origen !== 'consulta' && !esCobroOs
  const irAConsulta = pendiente && m.origen === 'consulta' && m.consultaId != null && onIrAConsulta
  const signo = esIngreso || pendiente ? '+' : '−'
  const borderLeftColor = pendiente ? '#b45309' : esIngreso ? (hov ? T.black : T.gray1) : '#9b1c1c'
  return (
    <div
      onClick={irAConsulta ? () => onIrAConsulta(m.consultaId, m.pacienteId) : undefined}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ width: '100%', boxSizing: 'border-box', borderTop: hov ? `1px solid ${T.black}` : `1px solid ${T.gray1}`, borderRight: hov ? `1px solid ${T.black}` : `1px solid ${T.gray1}`, borderBottom: hov ? `1px solid ${T.black}` : `1px solid ${T.gray1}`, borderLeft: `3px solid ${borderLeftColor}`, background: T.white, padding: 14, display: 'grid', gridTemplateColumns: '1fr auto 32px', columnGap: 12, alignItems: 'center', transition: 'border-color 0.15s, box-shadow 0.15s', borderRadius: 8, boxShadow: hov ? '0 2px 12px rgba(0,0,0,0.07)' : '0 1px 3px rgba(0,0,0,0.04)', cursor: irAConsulta ? 'pointer' : 'default' }}
    >
      {/* Col 1: Descripción + fecha. Para filas pendientes de OS, sufijamos el nombre de la OS
          (la descripción base "Consulta · X" no lo trae). Si ya está en la descripción, no lo duplicamos. */}
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontFamily: T.font, fontSize: 14, color: T.black, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
          {m.descripcion}
          {pendiente && m.obraSocialNombre && !m.descripcion?.includes(m.obraSocialNombre) ? ` · ${m.obraSocialNombre}` : ''}
        </span>
        <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.04em' }}>{fechaFmt}</span>
      </div>
      {/* Col 2: Monto con signo */}
      {pendiente && m.monto == null
        ? <span style={{ fontFamily: T.mono, fontSize: 12, color: '#b45309', letterSpacing: '0.06em', textTransform: 'uppercase', textAlign: 'right' }}>Cobro pendiente</span>
        : (
          <div style={{ minWidth: 0, textAlign: 'right' }}>
            <span style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, color: T.black, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', display: 'block' }}>{signo}{fmtPesos(m.monto)}</span>
            {pendiente && (
              <span style={{ fontFamily: T.mono, fontSize: 12, color: '#b45309', letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: 2, display: 'block', whiteSpace: 'nowrap' }}>Cobro pendiente</span>
            )}
            {m.cobroObraSocialId && !esCobroOs && (
              <span title={m.cobroObraSocialFecha ? `Cobrada el ${m.cobroObraSocialFecha} dentro de un pago de obra social` : 'Esta consulta fue cobrada dentro de un pago de obra social'}
                style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: 2, display: 'inline-block', whiteSpace: 'nowrap', background: T.gray2, border: `1px solid ${T.gray1}`, borderRadius: 4, padding: '2px 6px' }}>
                Cobrada por OS
              </span>
            )}
          </div>
        )
      }
      {/* Col 3: Eliminar o chevron de "ir a consulta" */}
      {eliminable ? (
        <button onClick={e => { e.stopPropagation(); onEliminar() }}
          title={`Eliminar ${m.origen === 'egreso' ? 'egreso' : 'ingreso'}`}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: T.gray5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onMouseEnter={e => e.currentTarget.style.color = T.red}
          onMouseLeave={e => e.currentTarget.style.color = T.gray5}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
        </button>
      ) : irAConsulta ? (
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.gray4, fontSize: 18, fontFamily: T.mono, lineHeight: 1 }}>›</span>
      ) : <span />}
    </div>
  )
}

export function EstudioCard({ a, onAbrir, onEliminar, onAsignar }) {
  const [hov, setHov] = useState(false)
  const tienePaciente = !!a.pacienteApellido
  return (
    <div
      onClick={onAbrir}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ width: '100%', boxSizing: 'border-box', border: `1px solid ${hov ? T.black : T.gray1}`, background: T.white, padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, transition: 'border-color 0.15s, box-shadow 0.15s', borderRadius: 14, boxShadow: hov ? '0 4px 16px rgba(0,0,0,0.05)' : '0 1px 3px rgba(0,0,0,0.04)', cursor: 'pointer' }}
    >
      {/* Izquierda: título + meta */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: T.black, fontFamily: T.font, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.nombre}</div>
        <div style={{ marginTop: 5, fontSize: 12, fontFamily: T.font, color: T.gray5 }}>
          {a.cantidadTrazos} {a.cantidadTrazos === 1 ? 'trazo' : 'trazos'}
          {tienePaciente && ` · ${capitalizar(a.pacienteApellido)}, ${capitalizar(a.pacienteNombre)}`}
        </div>
        {!tienePaciente && onAsignar && (
          <button onClick={e => { e.stopPropagation(); onAsignar() }}
            style={{ marginTop: 6, background: 'none', border: `1px solid ${T.gray1}`, borderRadius: 4, padding: '3px 10px', fontFamily: T.mono, fontSize: 12, color: T.gray4, cursor: 'pointer', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            + Asignar paciente
          </button>
        )}
      </div>

      {/* Derecha: fecha + botón eliminar (solo en hover) */}
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontFamily: T.mono, fontSize: 13, color: T.gray5 }}>{fmtFecha(a.lastUpdated || a.dateCreated)}</span>
        {onEliminar && (
          <button onClick={e => { e.stopPropagation(); onEliminar() }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: T.gray6, display: hov ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center' }}
            onMouseEnter={e => e.currentTarget.style.color = T.red}
            onMouseLeave={e => e.currentTarget.style.color = T.gray6}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </button>
        )}
      </div>
    </div>
  )
}

export function EstudioFilaPaciente({ a, onAbrir, onEliminar }) {
  const [hov, setHov] = useState(false)
  const [hovX, setHovX] = useState(false)
  return (
    <div
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: `1px solid ${T.gray7}`, background: hov ? T.gray2 : 'none', transition: 'background 0.1s', marginLeft: -8, marginRight: -8, paddingLeft: 8, paddingRight: 8, borderRadius: 2 }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <span style={{ fontFamily: T.font, fontSize: 12, fontWeight: 500, color: T.black, letterSpacing: '0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.nombre}</span>
        <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, letterSpacing: '0.04em' }}>
          {a.cantidadTrazos} trazos · {fmtFecha(a.lastUpdated)}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <Btn size="sm" variant="outline" onClick={onAbrir}>Abrir</Btn>
        <button
          onClick={onEliminar}
          onMouseEnter={() => setHovX(true)} onMouseLeave={() => setHovX(false)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: hovX ? T.red : T.gray6, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'color 0.15s' }}>✕</button>
      </div>
    </div>
  )
}

/* ─── odontograma (standalone, sin nav) ─────────────────────── */
