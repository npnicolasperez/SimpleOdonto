import { useEffect, useRef, useState } from 'react'
import { T } from '../lib/theme.js'
import { LayoutGrid, LayoutList } from 'lucide-react'
import { useIsMobile } from '../lib/hooks.js'
import { fmtPesos } from '../lib/format.js'
/**
 * FAB (Floating Action Button) con speed dial. Pensado para mobile.
 * Recibe un array de acciones; si hay 1, click directo dispara el onClick.
 * Si hay >1, click expande un menú vertical sobre el FAB con cada acción.
 *
 *   acciones: [{ label: string, onClick: () => void, variant?: 'primary'|'outline' }]
 */
export function FabAcciones({ acciones = [] }) {
  const [open, setOpen] = useState(false)
  if (!acciones.length) return null
  const fabSize = 56
  const handleClick = () => {
    if (acciones.length === 1) acciones[0].onClick()
    else setOpen(o => !o)
  }
  return (
    <>
      {/* backdrop invisible para cerrar al tocar fuera */}
      {open && (
        <div onClick={() => setOpen(false)}
             style={{ position: 'fixed', inset: 0, zIndex: 998 }} />
      )}
      <div style={{ position: 'fixed', bottom: 24, right: 20, zIndex: 999, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
        {/* Sub-acciones, aparecen sobre el FAB principal cuando open */}
        {open && acciones.map((a, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, animation: `so-fab-in 160ms ease-out ${i * 30}ms backwards` }}>
            <span style={{ background: T.black, color: T.white, fontFamily: T.font, fontSize: 12, fontWeight: 500, padding: '6px 12px', borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
              {a.label}
            </span>
            <button
              onClick={() => { a.onClick(); setOpen(false) }}
              aria-label={a.label}
              style={{
                width: 44, height: 44, borderRadius: '50%',
                background: a.variant === 'outline' ? T.white : T.black,
                color:      a.variant === 'outline' ? T.black : T.white,
                border:     a.variant === 'outline' ? `1px solid ${T.gray1}` : 'none',
                boxShadow: '0 4px 12px rgba(0,0,0,0.18)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, fontWeight: 300,
              }}
            >+</button>
          </div>
        ))}
        {/* FAB principal */}
        <button
          onClick={handleClick}
          aria-label={acciones.length === 1 ? acciones[0].label : (open ? 'Cerrar' : 'Agregar')}
          style={{
            width: fabSize, height: fabSize, borderRadius: '50%',
            background: T.black, color: T.white, border: 'none',
            boxShadow: '0 6px 16px rgba(0,0,0,0.22)', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'transform 200ms ease', transform: open ? 'rotate(45deg)' : 'rotate(0)',
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 200, lineHeight: 1 }}>+</span>
        </button>
      </div>
      <style>{`@keyframes so-fab-in { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: translateY(0) } }`}</style>
    </>
  )
}

export function Btn({ variant = 'default', size = 'default', fullWidth = false, disabled = false, onClick, type = 'button', children }) {
  const [hov, setHov] = useState(false)

  const h  = size === 'sm' ? 32 : size === 'lg' ? 44 : 36
  const px = size === 'sm' ? 16 : size === 'lg' ? 32 : 20
  const fs = 12

  const styles = {
    default:     { bg: hov ? T.white : T.black,  color: hov ? T.black : T.white,  border: T.black  },
    destructive: { bg: hov ? T.white : T.red,    color: hov ? T.red   : T.white,  border: T.red    },
    outline:     { bg: hov ? T.black : T.white,  color: hov ? T.white : T.black,  border: T.black  },
    ghost:       { bg: 'none',                   color: hov ? T.black : T.gray4,  border: 'transparent' },
  }

  const s = styles[variant] || styles.default

  return (
    <button
      type={type} onClick={onClick} disabled={disabled}
      onMouseEnter={() => !disabled && setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        height: h, padding: `0 ${px}px`,
        fontSize: fs, fontFamily: T.font, fontWeight: 600,
        letterSpacing: '0.06em', textTransform: 'uppercase',
        background: disabled ? T.gray7 : s.bg,
        color: disabled ? T.gray3 : s.color,
        border: `1px solid ${disabled ? T.gray1 : s.border}`,
        borderRadius: 100,
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.15s',
        width: fullWidth ? '100%' : undefined,
        whiteSpace: 'nowrap',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {children}
    </button>
  )
}

/* ─── shared badge ───────────────────────────────────────────── */

export function Badge({ variant = 'default', children }) {
  const styles = {
    default:  { bg: T.black,  color: T.white, border: T.black  },
    outline:  { bg: 'transparent', color: T.black, border: T.gray1 },
    muted:    { bg: T.gray2,  color: T.gray4, border: T.gray1  },
  }
  const s = styles[variant] || styles.default
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 10px', fontSize: 12, fontFamily: T.mono, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 100 }}>
      {children}
    </span>
  )
}

/* ─── shared input ───────────────────────────────────────────── */

export function Input({ style: extraStyle, ...props }) {
  const [foc, setFoc] = useState(false)
  return (
    <input
      {...props}
      onFocus={e => { setFoc(true); props.onFocus?.(e) }}
      onBlur={e  => { setFoc(false); props.onBlur?.(e) }}
      style={{
        width: '100%', padding: '13px 16px',
        border: `1px solid ${foc ? T.black : '#e0e0dc'}`,
        outline: 'none', background: T.white,
        fontSize: 15, fontFamily: T.font, color: T.black,
        borderRadius: 10,
        boxSizing: 'border-box',
        transition: 'border-color 0.15s',
        ...extraStyle,
      }}
    />
  )
}

export function Textarea({ style: extraStyle, ...props }) {
  const [foc, setFoc] = useState(false)
  return (
    <textarea
      {...props}
      onFocus={e => { setFoc(true); props.onFocus?.(e) }}
      onBlur={e  => { setFoc(false); props.onBlur?.(e) }}
      style={{
        width: '100%', padding: '13px 16px',
        border: `1px solid ${foc ? T.black : '#e0e0dc'}`,
        outline: 'none', background: T.white,
        fontSize: 15, fontFamily: T.font, color: T.black,
        borderRadius: 10,
        boxSizing: 'border-box', resize: 'vertical', lineHeight: 1.5,
        transition: 'border-color 0.15s',
        ...extraStyle,
      }}
    />
  )
}

/**
 * Input de fecha tipeable con auto-formato DD/MM/AAAA + botón de calendar picker al costado.
 *
 * API compatible con <Input type="date">: recibe `value` en formato ISO (YYYY-MM-DD) y emite
 * `onChange({ target: { name, value } })` con ISO. Emite '' cuando el texto no es una fecha
 * válida completa, para que el form padre no persista datos parciales.
 *
 * Auto-formatea mientras tipeás dígitos (inserta '/' en las posiciones 2 y 4) y valida en blur
 * — rango razonable: 1900 hasta hoy por default (pensado para fechas de nacimiento; se puede
 * ampliar con las props `min`/`max` en ISO).
 */
export function FechaInput({ value, onChange, name, min = '1900-01-01', max = '2100-12-31', style: extraStyle, placeholder = 'DD/MM/AAAA', ...rest }) {
  const [foc, setFoc]       = useState(false)
  // Arranca mostrando el valor inicial (antes quedaba vacío aunque el formulario ya tuviera fecha).
  const [texto, setTexto]   = useState(() => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : '' })
  const [error, setError]   = useState(false)
  const hiddenDateRef       = useRef(null)
  const lastEmittedRef      = useRef(value ?? '')

  const parsearAISO = (t) => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t)
    if (!m) return null
    const dd = +m[1], mm = +m[2], yyyy = +m[3]
    const minYear = +min.slice(0, 4)
    const maxYear = +max.slice(0, 4)
    if (yyyy < minYear || yyyy > maxYear) return null
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null
    // Valida día real: si Date normaliza (ej. 31/02 → 03/03), fecha inválida
    const d = new Date(yyyy, mm - 1, dd)
    if (d.getDate() !== dd || d.getMonth() !== mm - 1 || d.getFullYear() !== yyyy) return null
    const iso = `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
    if (iso < min || iso > max) return null
    return iso
  }

  const isoAtexto = (iso) => {
    if (!iso) return ''
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
    return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
  }

  // Sync value externo → texto interno. Skip cuando el value entrante coincide con lo que
  // acabamos de emitir (evita pisar lo que el usuario está tipeando por el re-render del padre).
  useEffect(() => {
    if (value === lastEmittedRef.current) return
    lastEmittedRef.current = value ?? ''
    setTexto(isoAtexto(value))
    setError(false)
  }, [value])

  const emitir = (iso) => {
    lastEmittedRef.current = iso ?? ''
    onChange?.({ target: { name, value: iso ?? '' } })
  }

  const onChangeTexto = (e) => {
    const soloDigitos = e.target.value.replace(/\D/g, '').slice(0, 8)
    let out = soloDigitos
    if (soloDigitos.length > 4)      out = soloDigitos.slice(0, 2) + '/' + soloDigitos.slice(2, 4) + '/' + soloDigitos.slice(4)
    else if (soloDigitos.length > 2) out = soloDigitos.slice(0, 2) + '/' + soloDigitos.slice(2)
    setTexto(out)
    setError(false)
    emitir(parsearAISO(out))
  }

  const onBlurCheck = () => {
    setFoc(false)
    if (!texto) { setError(false); return }
    setError(parsearAISO(texto) === null)
  }

  const onPickerChange = (e) => {
    const iso = e.target.value
    if (!iso) { setTexto(''); setError(false); emitir(''); return }
    setTexto(isoAtexto(iso))
    setError(false)
    emitir(iso)
  }

  const abrirPicker = () => {
    const el = hiddenDateRef.current
    if (!el) return
    if (typeof el.showPicker === 'function') { try { el.showPicker() } catch { el.click() } }
    else el.click()
  }

  const borderColor = error ? T.red : (foc ? T.black : '#e0e0dc')

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <input
        {...rest}
        type="text"
        inputMode="numeric"
        value={texto}
        onChange={onChangeTexto}
        onFocus={() => setFoc(true)}
        onBlur={onBlurCheck}
        placeholder={placeholder}
        maxLength={10}
        style={{
          width: '100%', padding: '13px 16px',
          outline: 'none', background: T.white,
          fontSize: 15, fontFamily: T.font, color: T.black,
          borderRadius: 10, boxSizing: 'border-box',
          transition: 'border-color 0.15s',
          ...extraStyle,
          border: `1px solid ${borderColor}`,
          paddingRight: 40,
        }}
      />
      <button type="button" onClick={abrirPicker} aria-label="Abrir calendario"
        style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 6, display: 'flex', alignItems: 'center', color: '#6b6b6b' }}
        onMouseEnter={e => e.currentTarget.style.color = T.black}
        onMouseLeave={e => e.currentTarget.style.color = '#888'}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <path d="M16 2v4M8 2v4M3 10h18"/>
        </svg>
      </button>
      <input ref={hiddenDateRef} type="date" value={value || ''} onChange={onPickerChange}
        min={min} max={max} tabIndex={-1}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none', border: 0, padding: 0, margin: 0, left: 0, top: 0 }} />
      {error && <div style={{ fontSize: 12, color: T.red, marginTop: 4, fontFamily: T.font }}>Fecha inválida — usá DD/MM/AAAA</div>}
    </div>
  )
}

/**
 * Input de monto en pesos con auto-formato AR (dots = miles, coma = decimal).
 *
 * Existe para evitar el bug clásico de `<input type="number">` donde el usuario tipea "50.000"
 * pensando "cincuenta mil" pero JavaScript lo interpreta como Number("50.000") = 50, guardando
 * silenciosamente $50 en lugar de $50.000.
 *
 * Solución: al usuario le es IMPOSIBLE tipear el punto — solo puede tipear dígitos y coma. Los
 * puntos aparecen automáticamente como separador de miles al display. El componente emite el
 * valor en formato canónico JS (dot como decimal, sin thousand seps), así `Number(form.monto)`
 * en el submit sigue funcionando sin tocar nada del backend.
 *
 * Paste: si pegan "50.000,50" (AR) o "50,000.50" (US) detectamos que el último separador es el
 * decimal — los anteriores son thousand seps y se strippean. Cubre el 99% de los formatos que
 * la gente copia de un WhatsApp/mail.
 *
 * API compatible con `<Input type="number">`: recibe `value` y emite
 * `onChange({ target: { name, value } })`.
 */
export function MontoInput({ value, onChange, name, style: extraStyle, placeholder = '0', ...rest }) {
  const canonicalToDisplay = (v) => {
    if (v === '' || v == null) return ''
    const s = String(v)
    const [intPart, decPart] = s.split('.')
    const withThousandSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    return decPart != null ? `${withThousandSep},${decPart}` : withThousandSep
  }

  // Paste inteligente: normaliza cualquier formato razonable a display AR "50.000,50"
  const normalizarPaste = (raw) => {
    const soloValidos = raw.replace(/[^\d.,]/g, '')
    if (!soloValidos) return ''
    const lastDot   = soloValidos.lastIndexOf('.')
    const lastComma = soloValidos.lastIndexOf(',')
    let decimalSep, thousandSep
    if (lastDot === -1 && lastComma === -1) return soloValidos
    if (lastDot === -1)   { decimalSep = ','; thousandSep = '.' }
    else if (lastComma === -1) {
      // Solo dots: ambiguo. Si hay UN solo dot con 1-2 dígitos después → interpretación US decimal.
      // Sino → interpretación AR thousand seps (que es la que evita el bug).
      const parts = soloValidos.split('.')
      if (parts.length === 2 && (parts[1].length === 1 || parts[1].length === 2)) {
        decimalSep = '.'; thousandSep = ','
      } else {
        decimalSep = ','; thousandSep = '.'
      }
    }
    else if (lastDot > lastComma) { decimalSep = '.'; thousandSep = ',' }
    else                          { decimalSep = ','; thousandSep = '.' }
    // Devuelve en formato display AR: strippea thousand seps, convierte decimal a coma
    const sinThousands = soloValidos.split(thousandSep).join('')
    return sinThousands.replace(decimalSep, ',')
  }

  const [foc, setFoc]      = useState(false)
  const [texto, setTexto]  = useState(() => canonicalToDisplay(value))
  const lastEmittedRef     = useRef(String(value ?? ''))

  useEffect(() => {
    const s = String(value ?? '')
    if (s === lastEmittedRef.current) return
    lastEmittedRef.current = s
    setTexto(canonicalToDisplay(s))
  }, [value])

  const procesarInput = (raw) => {
    // Solo dígitos y coma. El punto se ignora — solo aparece como thousand sep del display.
    let cleaned = raw.replace(/[^\d,]/g, '')
    // Solo permitir UNA coma (segunda y siguientes se strippean)
    const firstComma = cleaned.indexOf(',')
    if (firstComma !== -1) {
      cleaned = cleaned.slice(0, firstComma + 1) + cleaned.slice(firstComma + 1).replace(/,/g, '')
    }
    const [intRaw, decRaw] = cleaned.split(',')
    // Strip leading zeros (excepto el único "0")
    const intClean = intRaw.replace(/^0+(\d)/, '$1')
    const decClean = decRaw != null ? decRaw.slice(0, 2) : null   // max 2 decimales
    // Si solo tipearon coma o ",5", asumimos 0 como parte entera
    const parteEntera = (intClean === '' && decClean != null) ? '0' : intClean

    const withThousandSep = parteEntera.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    const display   = decClean != null ? `${withThousandSep},${decClean}` : withThousandSep
    const canonical = decClean != null ? `${parteEntera}.${decClean}` : parteEntera

    setTexto(display)
    lastEmittedRef.current = canonical
    onChange?.({ target: { name, value: canonical } })
  }

  const onChangeInput = (e) => procesarInput(e.target.value)

  const onPaste = (e) => {
    e.preventDefault()
    const pegado = e.clipboardData?.getData('text') ?? ''
    procesarInput(normalizarPaste(pegado))
  }

  const borderColor = foc ? T.black : '#e0e0dc'

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#6b6b6b', fontSize: 14, pointerEvents: 'none', fontFamily: T.font, userSelect: 'none' }}>$</span>
      <input
        {...rest}
        type="text"
        inputMode="decimal"
        value={texto}
        onChange={onChangeInput}
        onPaste={onPaste}
        onFocus={() => setFoc(true)}
        onBlur={() => setFoc(false)}
        placeholder={placeholder}
        style={{
          width: '100%', padding: '13px 16px',
          background: T.white, outline: 'none',
          fontSize: 15, fontFamily: T.font, color: T.black,
          borderRadius: 10, boxSizing: 'border-box',
          transition: 'border-color 0.15s',
          ...extraStyle,
          border: `1px solid ${borderColor}`,
          paddingLeft: 28,
        }}
      />
    </div>
  )
}

export function FieldLabel({ children }) {
  return (
    <label style={{ fontSize: 13, fontWeight: 600, fontFamily: T.font, color: '#555', display: 'block', marginBottom: 7 }}>
      {children}
    </label>
  )
}

export function SectionTitle({ children }) {
  return (
    <p style={{ margin: '0 0 16px', fontSize: 12, fontFamily: T.mono, fontWeight: 400, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, borderBottom: `1px solid ${T.gray1}`, paddingBottom: 8 }}>
      {children}
    </p>
  )
}

export function ErrorMsg({ children }) {
  if (!children) return null
  return (
    <p style={{ margin: 0, fontSize: 12, fontFamily: T.font, color: T.red, letterSpacing: '0.02em' }}>
      {children}
    </p>
  )
}

/* ─── page header (top bar inside a view) ────────────────────── */

export function PageBar({ children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '0 24px', height: 52, borderBottom: `1px solid ${T.gray1}`, flexShrink: 0, gap: 12 }}>
      {children}
    </div>
  )
}

export function PageTitle({ children }) {
  return (
    <span style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', color: T.black, flex: 1 }}>
      {children}
    </span>
  )
}

/* ─── FilterBar (secondary bar below PageBar) ────────────────── */

export function FilterBar({ children }) {
  return (
    <div style={{ padding: '10px 24px', borderBottom: `1px solid ${T.gray1}`, display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
      {children}
    </div>
  )
}

/* ─── ViewToggle ─────────────────────────────────────────────── */

export function ViewToggle({ vista, onToggle }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', border: `1px solid ${T.gray1}`, flexShrink: 0, borderRadius: 6, overflow: 'hidden' }}>
      {[
        { key: 'list', Icon: LayoutList, title: 'Vista lista' },
        { key: 'grid', Icon: LayoutGrid, title: 'Vista tarjetas' },
      ].map(({ key, Icon, title }, i) => (
        <button
          key={key}
          onClick={() => onToggle(key)}
          title={title}
          style={{
            width: 32, height: 32,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: vista === key ? T.black : T.white,
            color: vista === key ? T.white : T.gray3,
            border: 'none',
            borderLeft: i > 0 ? `1px solid ${T.gray1}` : 'none',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          <Icon size={14} />
        </button>
      ))}
    </div>
  )
}

/* ─── SidePanel (drawer from right) ─────────────────────────── */

export function SidePanel({ open, onClose, title, width = 520, footer, children }) {
  const isMobile = useIsMobile()
  const effectiveWidth = isMobile ? '100vw' : width
  const slideOff = isMobile ? '100vw' : `${width}px`
  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 40,
          background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
          transition: 'opacity 0.3s',
        }}
      />
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0,
        width: effectiveWidth, zIndex: 50,
        background: T.white,
        borderLeft: `1px solid ${T.gray1}`,
        display: 'flex', flexDirection: 'column',
        transform: open ? 'translateX(0)' : `translateX(${slideOff})`,
        transition: 'transform 0.3s ease',
        boxShadow: '-8px 0 32px rgba(0,0,0,0.08)',
        borderRadius: '12px 0 0 12px',
      }}>
        <div style={{ padding: '20px 24px', borderBottom: `1px solid ${T.gray1}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 600, color: T.black }}>{title}</span>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.gray3, display: 'flex', alignItems: 'center', padding: 4, fontSize: 22, lineHeight: 1 }}
            onMouseEnter={e => e.currentTarget.style.color = T.black}
            onMouseLeave={e => e.currentTarget.style.color = T.gray3}
          >×</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </div>
        {footer && (
          <div style={{ padding: '16px 24px', borderTop: `1px solid ${T.gray1}`, display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0 }}>
            {footer}
          </div>
        )}
      </div>
    </>
  )
}

/* ─── ConfirmDialog + useConfirm ─────────────────────────────── */

export function ConfirmDialog({ message, onConfirm, onCancel, confirmLabel = 'Eliminar', confirmVariant = 'destructive', cancelLabel = 'Cancelar' }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      onClick={onCancel}>
      <div style={{ background: T.white, border: `1px solid ${T.gray1}`, padding: '28px clamp(20px, 6vw, 32px)', maxWidth: 380, width: '90%', display: 'flex', flexDirection: 'column', gap: 20, borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}
        onClick={e => e.stopPropagation()}>
        <span style={{ fontFamily: T.font, fontSize: 14, color: T.black, lineHeight: 1.5 }}>{message}</span>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Btn variant="outline" onClick={onCancel}>{cancelLabel}</Btn>
          <Btn variant={confirmVariant} onClick={onConfirm}>{confirmLabel}</Btn>
        </div>
      </div>
    </div>
  )
}

export function useConfirm() {
  const [cfg, setCfg] = useState(null)
  const resolveRef = useRef(null)

  // openConfirm acepta opcionalmente { confirmLabel, confirmVariant } para customizar el botón
  // de confirmación. Por default es destructivo ("Eliminar") porque la mayoría son acciones de borrado.
  function openConfirm(message, opts = {}) {
    return new Promise(resolve => {
      resolveRef.current = resolve
      setCfg({ message, ...opts })
    })
  }

  function handleConfirm() { resolveRef.current?.(true);  setCfg(null) }
  function handleCancel()  { resolveRef.current?.(false); setCfg(null) }

  const dialog = cfg
    ? <ConfirmDialog message={cfg.message} onConfirm={handleConfirm} onCancel={handleCancel}
        confirmLabel={cfg.confirmLabel} confirmVariant={cfg.confirmVariant} cancelLabel={cfg.cancelLabel} />
    : null

  return { openConfirm, dialog }
}

/* ─── AlertDialog + useAlert ─────────────────────────────────── */

export function AlertDialog({ message, title, buttonLabel = 'Entendido', onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      onClick={onClose}>
      <div style={{ background: T.white, border: `1px solid ${T.gray1}`, padding: '28px 32px', maxWidth: 380, width: '90%', display: 'flex', flexDirection: 'column', gap: 16, borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}
        onClick={e => e.stopPropagation()}>
        {title && <span style={{ fontFamily: T.font, fontSize: 14, fontWeight: 600, color: T.black, letterSpacing: '-0.01em' }}>{title}</span>}
        <span style={{ fontFamily: T.font, fontSize: 14, color: T.black, lineHeight: 1.5, whiteSpace: 'pre-line' }}>{message}</span>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Btn onClick={onClose}>{buttonLabel}</Btn>
        </div>
      </div>
    </div>
  )
}

export function useAlert() {
  const [cfg, setCfg] = useState(null)
  const resolveRef = useRef(null)

  function openAlert(message, opts = {}) {
    return new Promise(resolve => {
      resolveRef.current = resolve
      setCfg({ message, ...opts })
    })
  }

  function handleClose() { resolveRef.current?.(); setCfg(null) }

  const dialog = cfg
    ? <AlertDialog message={cfg.message} title={cfg.title} buttonLabel={cfg.buttonLabel} onClose={handleClose} />
    : null

  return { openAlert, dialog }
}

/* ─── Firma del paciente ─────────────────────────────────────── */

export function TableHead({ cols, extraCol = true, gap = 0 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `${cols.map(c => c.w || '1fr').join(' ')}${extraCol ? ' 40px' : ''}`, columnGap: gap, padding: '0 24px', height: 40, alignItems: 'center', borderBottom: `1px solid ${T.gray1}`, flexShrink: 0 }}>
      {cols.map(c => (
        <span key={c.label} style={{ fontSize: 12, fontFamily: T.mono, fontWeight: 400, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, textAlign: c.align ?? 'left' }}>{c.label}</span>
      ))}
      {extraCol && <span />}
    </div>
  )
}

/* ─── Logo wordmark ──────────────────────────────────────────── */

export function Logo({ size = 16 }) {
  const iS = Math.round(size * 1.55)
  const rS = Math.round(iS * 0.3)
  const fS = Math.round(iS * 0.56)
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: Math.round(size * 0.45), userSelect: 'none' }}>
      <div style={{ width: iS, height: iS, background: T.black, borderRadius: rS, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: fS, color: T.white, letterSpacing: '-0.02em', lineHeight: 1 }}>D</span>
      </div>
      <span style={{ fontFamily: T.font, fontSize: size, letterSpacing: '-0.03em', lineHeight: 1 }}>
        <span style={{ fontWeight: 300, color: T.gray3 }}>hola</span><span style={{ fontWeight: 700, color: T.black }}>Doc</span>
      </span>
    </div>
  )
}

/* ─── VistaLogin ─────────────────────────────────────────────── */

export function EmptyOrError({ cargando, error, empty, msg }) {
  if (cargando) return <div style={{ padding: '3rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
  if (error)    return <div style={{ padding: '2rem 24px', fontSize: 13, color: T.red, fontFamily: T.font }}>{error}</div>
  if (empty)    return <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>{msg}</div>
  return null
}

export function StatCard({ label, value, sub, inverted = false, pct = null, trend = null, bottomRight = null, bottomRightLabel = null, pendienteInfo = null, desglose = null, action = null, style: styleProp }) {
  return (
    <div style={{
      background: inverted ? T.black : T.white,
      border: `1px solid ${inverted ? T.black : T.gray1}`,
      borderRadius: 12,
      padding: '20px 24px',
      display: 'flex', flexDirection: 'column', gap: 6,
      boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      ...styleProp,
    }}>
      <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: inverted ? 'rgba(255,255,255,0.45)' : T.gray3 }}>
        {label}
      </span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontFamily: T.font, fontSize: 38, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.03em', color: inverted ? T.white : T.black }}>
          {value ?? '—'}
        </span>
        {pct && (
          <span style={{ fontFamily: T.font, fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: inverted ? 'rgba(255,255,255,0.5)' : T.gray4 }}>
            {pct}
          </span>
        )}
        {trend && (
          <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: trend.up ? (inverted ? '#4ade80' : '#16a34a') : (inverted ? '#f87171' : '#dc2626') }}>
            {trend.up ? '↑' : '↓'} {trend.label}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        {sub
          ? <span style={{ fontFamily: T.mono, fontSize: 12, color: inverted ? 'rgba(255,255,255,0.35)' : T.gray3, letterSpacing: '0.08em' }}>{sub}</span>
          : <span />
        }
        {bottomRight && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: inverted ? 'rgba(255,255,255,0.4)' : T.gray3 }}>{bottomRightLabel ?? 'balance'}</span>
            <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, letterSpacing: '-0.02em', color: inverted ? T.white : T.black }}>{bottomRight}</span>
          </div>
        )}
        {pendienteInfo && pendienteInfo.count > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: T.mono, fontSize: 12, color: 'rgba(255,255,255,0.6)', borderLeft: '2px solid #f59e0b', paddingLeft: 6, fontWeight: 600 }}>
              {pendienteInfo.count} pendiente{pendienteInfo.count !== 1 ? 's' : ''}
            </span>
            <button onClick={pendienteInfo.onVer} style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', background: 'rgba(255,255,255,0.15)', color: T.white, border: '1px solid rgba(255,255,255,0.25)', borderRadius: 20, padding: '3px 8px', cursor: 'pointer' }}>
              Ver
            </button>
          </div>
        )}
      </div>
      {desglose && desglose.length > 0 && (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${inverted ? 'rgba(255,255,255,0.12)' : T.gray1}`, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {desglose.map((d, i) => {
            const acc = d.highlight ? '#fbbf24' : null
            const clickable = typeof d.onClick === 'function'
            const Wrap = clickable ? 'button' : 'div'
            return (
              <Wrap
                key={i}
                onClick={clickable ? d.onClick : undefined}
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8,
                  background: 'none', border: 'none', padding: 0, textAlign: 'left',
                  cursor: clickable ? 'pointer' : 'default',
                  fontFamily: 'inherit', color: 'inherit',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: T.font, fontSize: 12, color: acc ?? (inverted ? 'rgba(255,255,255,0.6)' : T.gray4) }}>
                  {d.highlight && (
                    <span aria-hidden style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', background: acc, color: T.black, fontFamily: T.font, fontSize: 12, fontWeight: 700, lineHeight: 1 }}>!</span>
                  )}
                  {d.label}
                  {clickable && <span aria-hidden style={{ fontFamily: T.font, fontSize: 12, marginLeft: 2, color: acc ?? (inverted ? 'rgba(255,255,255,0.5)' : T.gray4) }}>›</span>}
                </span>
                <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: acc ?? (inverted ? T.white : T.black) }}>{d.value}</span>
              </Wrap>
            )
          })}
        </div>
      )}
      {action && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${inverted ? 'rgba(255,255,255,0.12)' : T.gray2}` }}>
          <button onClick={action.onClick}
            style={{
              width: '100%',
              fontFamily: T.font, fontSize: 12, fontWeight: 700,
              letterSpacing: '0.06em', textTransform: 'uppercase',
              background: inverted ? T.white : T.black,
              color:      inverted ? T.black : T.white,
              border: 'none', borderRadius: 100,
              padding: '12px 16px', cursor: 'pointer',
              transition: 'transform 0.15s',
              boxShadow: inverted ? 'none' : '0 2px 8px rgba(0,0,0,0.12)',
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            {action.label}
          </button>
        </div>
      )}
    </div>
  )
}

export const PIE_COLORS = ['#18181b', '#3b82f6', '#16a34a', '#d97706', '#9333ea', '#dc2626', '#0891b2', '#c2410c']

/**
 * Empty state para cards que normalmente muestran un PieChart (o gráfico chico).
 * Mini-ícono de pie chart en grises + mensaje breve.
 */
export function EmptyChart({ mensaje = 'Sin movimientos en este mes', minHeight = 110 }) {
  return (
    <div style={{ flex: 1, minHeight, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '20px 16px' }}>
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden>
        <circle cx="20" cy="20" r="14" fill="#f3f3f1" />
        <path d="M20 6 A14 14 0 0 1 33.13 14.18 L20 20 Z" fill="#e2e2df" />
        <path d="M33.13 14.18 A14 14 0 0 1 28.49 30.81 L20 20 Z" fill="#cfcfcb" />
        <circle cx="20" cy="20" r="5.5" fill={T.white} />
      </svg>
      <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, textAlign: 'center', lineHeight: 1.4, letterSpacing: '0.01em' }}>
        {mensaje}
      </span>
    </div>
  )
}

export function PieChart({ items }) {
  const total = items.reduce((s, [, d]) => s + d.total, 0)
  if (!total) return null

  const R = 56, r = 28, cx = 70, cy = 70
  let ang = -Math.PI / 2

  const slices = items.map(([label, data], idx) => {
    const fraction = data.total / total
    const sweep = fraction * 2 * Math.PI
    const start = ang
    ang += sweep
    const end = ang
    const mid = start + sweep / 2
    const large = sweep > Math.PI ? 1 : 0
    const cos1 = Math.cos(start), sin1 = Math.sin(start)
    const cos2 = Math.cos(end),   sin2 = Math.sin(end)
    const path = [
      `M ${cx + R * cos1} ${cy + R * sin1}`,
      `A ${R} ${R} 0 ${large} 1 ${cx + R * cos2} ${cy + R * sin2}`,
      `L ${cx + r * cos2} ${cy + r * sin2}`,
      `A ${r} ${r} 0 ${large} 0 ${cx + r * cos1} ${cy + r * sin1}`,
      'Z'
    ].join(' ')
    const labelR = (R + r) / 2
    return {
      label, data, path,
      color: PIE_COLORS[idx % PIE_COLORS.length],
      pct: Math.round(fraction * 100),
      lx: cx + labelR * Math.cos(mid),
      ly: cy + labelR * Math.sin(mid),
    }
  })

  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '14px 16px', gap: 14, width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      <svg width={120} height={120} viewBox="0 0 140 140" style={{ flexShrink: 0 }}>
        {slices.length === 1
          ? <>
              <circle cx={cx} cy={cy} r={R} fill={slices[0].color} />
              <circle cx={cx} cy={cy} r={r} fill="white" />
              {slices[0].pct >= 8 && (
                <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fill="white" fontSize={11} fontWeight={700}>{slices[0].pct}%</text>
              )}
            </>
          : <>
              {slices.map((s, i) => <path key={i} d={s.path} fill={s.color} stroke="white" strokeWidth={2} />)}
              {slices.map((s, i) => s.pct >= 8 && (
                <text key={i} x={s.lx} y={s.ly} textAnchor="middle" dominantBaseline="middle" fill="white" fontSize={10} fontWeight={700}>{s.pct}%</text>
              ))}
            </>
        }
      </svg>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
        {slices.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <div style={{ width: 9, height: 9, borderRadius: 2, background: s.color, flexShrink: 0 }} />
            <span style={{ fontFamily: T.font, fontSize: 13, color: T.black, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{s.label}</span>
            <span style={{ fontFamily: T.font, fontSize: 12, fontWeight: 600, color: T.black, flexShrink: 0 }}>{fmtPesos(s.data.total)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function FormSection({ titulo, children }) {
  return (
    <div>
      <SectionTitle>{titulo}</SectionTitle>
      {children}
    </div>
  )
}

export function Campo({ label, value }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 12, fontFamily: T.font, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3 }}>{label}</span>
      <span style={{ fontSize: 13, color: T.black, fontFamily: T.font }}>{value || '—'}</span>
    </div>
  )
}

/* ─── VistaNuevaConsulta ─────────────────────────────────────── */

export function SeccionLabel({ children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
      <span style={{ fontSize: 12, fontFamily: T.mono, textTransform: 'uppercase', letterSpacing: '0.08em', color: T.gray5, flexShrink: 0 }}>{children}</span>
      <div style={{ flex: 1, height: 1, background: T.gray7 }} />
    </div>
  )
}

export function SummaryRow({ icon, iconBg, iconColor, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 28, height: 28, borderRadius: 8, background: iconBg, color: iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 12, fontFamily: T.mono, textTransform: 'uppercase', letterSpacing: '0.08em', color: T.gray5, marginBottom: 2 }}>{label}</div>
        <strong style={{ fontFamily: T.font, fontSize: 12, color: T.black, fontWeight: 600 }}>{value}</strong>
      </div>
    </div>
  )
}

/** Aviso rojo de alergias, visible junto al nombre del paciente (riesgo clínico: no puede pasar desapercibido). */
export function AlertaAlergias({ alergias, style, completo = false }) {
  if (!alergias?.trim()) return null
  return (
    <div role="alert" title={`Alergias: ${alergias}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, maxWidth: '100%', background: '#fef2f2', border: '1px solid #fca5a5', color: '#b91c1c', borderRadius: 8, padding: '3px 9px', fontFamily: T.font, fontSize: 12.5, fontWeight: 700, lineHeight: 1.35, ...style }}>
      <span aria-hidden>⚠</span>
      <span style={completo ? { overflowWrap: 'anywhere' } : { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Alergias: {alergias}</span>
    </div>
  )
}

export function DatoClinico({ label, value, truncate, warning }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{ fontSize: 12, fontFamily: T.mono, textTransform: 'uppercase', letterSpacing: '0.08em', color: T.gray5 }}>{label}</span>
        {warning && value && (
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', background: '#d92d20', color: '#fff', fontSize: 12, fontWeight: 700, fontFamily: T.font, lineHeight: 1, flexShrink: 0 }}>!</span>
        )}
      </div>
      {value
        ? <span style={{ fontFamily: T.font, fontSize: 12, color: T.black, lineHeight: 1.4, ...(truncate ? { overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' } : {}) }}>{value}</span>
        : <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray3, fontStyle: 'italic' }}>—</span>
      }
    </div>
  )
}

/* ─── ObrasSocialesList (read-only display de las OS del paciente) ── */

export function BackBtn({ onClick }) {
  return (
    <button onClick={onClick} type="button"
      style={{ width: 44, height: 44, border: '1px solid #e0e0dc', borderRadius: 12, background: T.white, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 18, color: T.gray4, fontFamily: T.font, flexShrink: 0 }}>
      ←
    </button>
  )
}

export function Cargando() {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</span>
    </div>
  )
}

export function ErrorScreen({ msg, onVolver }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <span style={{ fontSize: 13, color: T.red, fontFamily: T.font }}>{msg}</span>
      <Btn variant="outline" onClick={onVolver}>← Volver</Btn>
    </div>
  )
}

/* ─── VistaFinanzas ──────────────────────────────────────────── */
