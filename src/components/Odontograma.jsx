import { T } from '../lib/theme.js'
import { useCallback, useEffect, useState } from 'react'
import { useConfirm } from './ui.jsx'
import { fmtFecha } from '../lib/format.js'
export const TS = 38, TG = 3, ML = 22

export const Q1 = [18, 17, 16, 15, 14, 13, 12, 11]

export const Q2 = [21, 22, 23, 24, 25, 26, 27, 28]

export const Q3 = [31, 32, 33, 34, 35, 36, 37, 38]

export const Q4 = [48, 47, 46, 45, 44, 43, 42, 41]

export const CONDICIONES = [
  { key: 'sano',       label: 'Sano',                 color: T.white },
  { key: 'caries',     label: 'Caries',               color: '#ef4444' },
  { key: 'arreglo',    label: 'Arreglo / Obturación', color: '#3b82f6' },
  { key: 'corona',     label: 'Corona',               color: '#f59e0b' },
  { key: 'extraccion', label: 'Extracción indicada',  color: T.gray4  },
  { key: 'ausente',    label: 'Ausente',              color: T.gray1  },
]

export const COLOR_COND = Object.fromEntries(CONDICIONES.map(c => [c.key, c.color]))

export function Diente({ numero, superficies, onClickSuperficie }) {
  const [hov, setHov] = useState(null)
  const s = TS, o = Math.round(s * 0.26)
  const fill = sup => { const c = superficies[sup] || 'sano'; return c !== 'sano' ? COLOR_COND[c] : hov === sup ? T.gray2 : T.white }
  const poly = (key, pts) => <polygon key={key} points={pts} fill={fill(key)} stroke="#444" strokeWidth={0.8} style={{ cursor: 'pointer' }} onClick={e => onClickSuperficie(numero, key, e)} onMouseEnter={() => setHov(key)} onMouseLeave={() => setHov(null)} />
  return (
    <svg width={s} height={s} style={{ display: 'block', flexShrink: 0 }}>
      {poly('v', `0,0 ${s},0 ${s-o},${o} ${o},${o}`)}
      {poly('d', `${s},0 ${s},${s} ${s-o},${s-o} ${s-o},${o}`)}
      {poly('l', `${s},${s} 0,${s} ${o},${s-o} ${s-o},${s-o}`)}
      {poly('m', `0,0 ${o},${o} ${o},${s-o} 0,${s}`)}
      <rect x={o} y={o} width={s-2*o} height={s-2*o} fill={fill('o')} stroke="#444" strokeWidth={0.8} style={{ cursor: 'pointer' }} onClick={e => onClickSuperficie(numero, 'o', e)} onMouseEnter={() => setHov('o')} onMouseLeave={() => setHov(null)} />
    </svg>
  )
}

export function MenuCondicion({ x, y, onSelect }) {
  return (
    <div style={{ position: 'fixed', left: x + 10, top: y + 10, background: T.white, border: `1px solid ${T.black}`, zIndex: 100, minWidth: 180, boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: T.font }} onClick={e => e.stopPropagation()}>
      {CONDICIONES.map((c, i) => (
        <button key={c.key} onClick={() => onSelect(c.key)}
          style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '8px 12px', background: 'none', border: 'none', borderBottom: i < CONDICIONES.length - 1 ? `1px solid ${T.gray2}` : 'none', cursor: 'pointer', textAlign: 'left', fontSize: 12, color: T.gray4, fontFamily: T.font }}
          onMouseEnter={e => e.currentTarget.style.background = T.gray2} onMouseLeave={e => e.currentTarget.style.background = 'none'}>
          <div style={{ width: 12, height: 12, background: c.color, border: `1px solid ${T.gray1}`, flexShrink: 0 }} />
          {c.label}
        </button>
      ))}
    </div>
  )
}

/* ─── Odontograma ────────────────────────────────────────────── */

export function Odontograma({ apiFetch, pacienteId }) {
  const [historiales,  setHistoriales]  = useState([])
  const [superficies,  setSuperficies]  = useState({})
  const [selId,        setSelId]        = useState(null)
  const [cargando,     setCargando]     = useState(true)
  const [guardando,    setGuardando]    = useState(false)
  const [menu,         setMenu]         = useState(null)
  const { openConfirm, dialog }         = useConfirm()

  const cargarTodos = useCallback(async () => {
    const r = await apiFetch(`/pacientes/${pacienteId}/odontogramas`)
    if (r?.ok) {
      const lista = await r.json()
      setHistoriales(lista)
      if (lista.length > 0) setSuperficies(lista[0].superficies || {})
    }
    setCargando(false)
  }, [apiFetch, pacienteId])

  useEffect(() => { cargarTodos() }, [cargarTodos])

  const modoHistorial = selId !== null
  const sups = modoHistorial
    ? (historiales.find(h => h.id === selId)?.superficies || {})
    : superficies

  function handleClickSuperficie(numero, sup, e) {
    if (modoHistorial) return
    e.stopPropagation()
    setMenu({ numero, superficie: sup, x: e.clientX, y: e.clientY })
  }

  async function handleSelect(condicion) {
    if (!menu) return
    const key  = `${menu.numero}_${menu.superficie}`
    const next = { ...superficies, [key]: condicion }
    setSuperficies(next); setMenu(null); setGuardando(true)
    await apiFetch(`/pacientes/${pacienteId}/odontograma`, { method: 'POST', body: JSON.stringify({ superficies: next }) })
    setGuardando(false)
  }

  async function handleNuevo(e) {
    e.stopPropagation()
    if (!await openConfirm('Se creará un odontograma nuevo en blanco. El actual quedará guardado en el historial. ¿Continuar?', { confirmLabel: 'Continuar', confirmVariant: 'default' })) return
    setGuardando(true)
    const r = await apiFetch(`/pacientes/${pacienteId}/odontogramas`, { method: 'POST' })
    if (r?.ok) { await cargarTodos(); setSelId(null) }
    setGuardando(false)
  }

  function dienteSups(n) {
    const r = {}
    ;['v', 'd', 'l', 'm', 'o'].forEach(s => { r[s] = sups[`${n}_${s}`] || 'sano' })
    return r
  }

  if (cargando) return <div style={{ padding: '2rem', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando odontograma…</div>

  const filaDientes = (nums, labelAbajo = false) => (
    <div style={{ display: 'flex', gap: TG }}>
      {nums.map(n => (
        <div key={n} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          {!labelAbajo && <span style={{ fontSize: 12, color: T.gray3, fontFamily: T.font }}>{n}</span>}
          <Diente numero={n} superficies={dienteSups(n)} onClickSuperficie={handleClickSuperficie} />
          {labelAbajo  && <span style={{ fontSize: 12, color: T.gray3, fontFamily: T.font }}>{n}</span>}
        </div>
      ))}
    </div>
  )

  const btnVer = (label, id) => {
    const activo = id === null ? selId === null : selId === id
    return (
      <button key={id ?? 'actual'} type="button" onClick={() => setSelId(id)}
        style={{ height: 26, padding: '0 10px', border: `1px solid ${activo ? T.black : T.gray1}`, borderRadius: 4, background: activo ? T.black : T.white, cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: activo ? T.white : T.gray4, letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
        {label}
      </button>
    )
  }

  return (
    <div onClick={() => setMenu(null)} style={{ position: 'relative', userSelect: 'none' }}>

      {/* ── selector de versiones ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {btnVer('Actual', null)}
          {historiales.slice(1).map(h => btnVer(fmtFecha(h.dateCreated), h.id))}
        </div>
        {!modoHistorial && (
          <button type="button" onClick={handleNuevo} disabled={guardando}
            style={{ height: 26, padding: '0 10px', border: `1px solid ${T.gray1}`, borderRadius: 4, background: T.white, cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray4, letterSpacing: '0.04em' }}>
            + Nuevo odontograma
          </button>
        )}
      </div>

      {modoHistorial && (
        <div style={{ marginBottom: 12, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 10px', background: '#fff7e6', border: '1px solid #fde68a', borderRadius: 4 }}>
          <span style={{ fontSize: 12, fontFamily: T.font, color: '#92400e', letterSpacing: '0.06em' }}>
            Solo lectura — {fmtFecha(historiales.find(h => h.id === selId)?.dateCreated)}
          </span>
        </div>
      )}

      {guardando && <span style={{ position: 'absolute', top: 0, right: 0, fontSize: 12, color: T.gray5, fontFamily: T.font, letterSpacing: '0.08em' }}>Guardando…</span>}

      {/* Scroll horizontal cuando el odontograma no entra en la pantalla — keeps el contenido completo accesible */}
      <div style={{ overflowX: 'auto', overflowY: 'visible', margin: '0 -16px', padding: '0 16px' }}>
        <div style={{ minWidth: 'max-content', margin: '0 auto', width: 'fit-content' }}>
          <div style={{ display: 'flex', gap: TG * 4, marginBottom: ML }}>
            {filaDientes(Q1, false)}
            <div style={{ width: 1, background: T.gray1, alignSelf: 'stretch', margin: `0 ${TG * 2}px` }} />
            {filaDientes(Q2, false)}
          </div>

          <div style={{ display: 'flex', gap: TG * 4 }}>
            {filaDientes(Q4, true)}
            <div style={{ width: 1, background: T.gray1, alignSelf: 'stretch', margin: `0 ${TG * 2}px` }} />
            {filaDientes(Q3, true)}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20, display: 'flex', gap: 20, justifyContent: 'center', flexWrap: 'wrap' }}>
        {CONDICIONES.map(c => (
          <div key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 12, height: 12, background: c.color, border: `1px solid ${T.gray1}`, flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontFamily: T.font, color: T.gray4, letterSpacing: '0.06em' }}>{c.label}</span>
          </div>
        ))}
      </div>

      {menu && <MenuCondicion x={menu.x} y={menu.y} onSelect={handleSelect} />}
      {dialog}
    </div>
  )
}

/* ─── VistaTurnos ────────────────────────────────────────────── */
