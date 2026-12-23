import { T } from '../lib/theme.js'
import { capitalizar, fmtMonto, nombrePaciente } from '../lib/format.js'
import { useIsMobile } from '../lib/hooks.js'
import { useEffect, useRef, useState } from 'react'
import { Btn } from '../components/ui.jsx'
import { BtnRecordarWhatsApp } from '../components/whatsapp.jsx'
export function DashRow({ label, value, alert, muted }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: `1px solid ${T.gray1}` }}>
      <span style={{ fontFamily: T.font, fontSize: 12, color: muted ? T.gray4 : T.gray5 }}>{label}</span>
      <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: alert ? '#b45309' : T.black }}>{value ?? '—'}</span>
    </div>
  )
}

export function DashBlock({ title, children }) {
  return (
    <div style={{ background: T.white, borderRadius: 10, border: `1px solid ${T.gray1}`, padding: '14px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, display: 'block', marginBottom: 8 }}>{title}</span>
      {children}
    </div>
  )
}

export function DashStatCard({ label, value, sub, dark }) {
  return (
    <div style={{ flex: 1, background: dark ? T.black : T.white, borderRadius: 10, border: `1px solid ${dark ? T.black : T.gray1}`, padding: '14px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', minWidth: 0 }}>
      <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: dark ? 'rgba(255,255,255,0.55)' : T.gray4, display: 'block', marginBottom: 6 }}>{label}</span>
      <span style={{ fontFamily: T.font, fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', color: dark ? T.white : T.black, lineHeight: 1, display: 'block' }}>{value ?? '—'}</span>
      {sub && <span style={{ fontFamily: T.mono, fontSize: 12, color: dark ? 'rgba(255,255,255,0.45)' : T.gray5, letterSpacing: '0.08em', marginTop: 4, display: 'block' }}>{sub}</span>}
    </div>
  )
}

export function DashBarChart({ datos, isMobile, titulo = 'Ingresos últimos 12 meses', valorField = 'total', resumenTipo = 'suma' }) {
  if (!datos || datos.length === 0) {
    return (
      <div style={{ background: T.white, borderRadius: 10, border: `1px solid ${T.gray1}`, padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, display: 'block', marginBottom: 12 }}>{titulo}</span>
        <div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: T.gray4, fontFamily: T.font }}>Sin datos</div>
      </div>
    )
  }
  const MESES_LETRA = ['E','F','M','A','M','J','J','A','S','O','N','D']
  const max = Math.max(...datos.map(d => Number(d[valorField]) || 0), 1)
  const fmtCorto = n => {
    const v = Number(n) || 0
    if (v === 0) return '$0'
    if (v >= 1_000_000) return `$${(v/1_000_000).toFixed(1)}M`
    if (v >= 1_000)     return `$${Math.round(v/1_000)}K`
    return `$${Math.round(v)}`
  }
  const fmtFull = n => fmtMonto(n || 0)

  let resumenLabel = 'Total'
  let resumenValor = 0
  if (resumenTipo === 'promedio') {
    const conValor = datos.filter(d => Number(d[valorField]) > 0)
    resumenLabel = 'Promedio'
    resumenValor = conValor.length > 0
      ? conValor.reduce((s, d) => s + Number(d[valorField]), 0) / conValor.length
      : 0
  } else {
    resumenValor = datos.reduce((s, d) => s + (Number(d[valorField]) || 0), 0)
  }

  return (
    <div style={{ background: T.white, borderRadius: 10, border: `1px solid ${T.gray1}`, padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>{titulo}</span>
        <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray5 }}>{resumenLabel}: <span style={{ color: T.black, fontWeight: 600 }}>{fmtFull(resumenValor)}</span></span>
      </div>
      <div style={{ display: 'flex', height: 140, gap: isMobile ? 4 : 8 }}>
        {datos.map((d, i) => {
          const v = Number(d[valorField]) || 0
          const h = max > 0 ? (v / max) * 100 : 0
          return (
            <div key={`${d.año}-${d.mes}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', width: '100%' }}>
                <div title={`${MESES_LETRA[d.mes-1]} ${String(d.año).slice(2)} — ${fmtFull(v)}`}
                     style={{ width: '100%', height: `${Math.max(h, v > 0 ? 2 : 0)}%`, background: T.black, borderRadius: '3px 3px 0 0', transition: 'height 0.3s' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, marginTop: 6 }}>
                <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, lineHeight: 1 }}>{MESES_LETRA[d.mes-1]}</span>
                {!isMobile && <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray3, lineHeight: 1 }}>{fmtCorto(v)}</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** sinFinanzas: plan Inicial — no se muestra plata (ingresos del mes ni cobros pendientes). */
export function VistaDashboard({ apiFetch, usuario, setVista, setTurnosFechaInicial, sinFinanzas = false }) {
  const isMobile     = useIsMobile()

  function irATurnosManana() {
    const manana = new Date(); manana.setDate(manana.getDate() + 1); manana.setHours(0, 0, 0, 0)
    setTurnosFechaInicial?.(manana)
    setVista?.('turnos')
  }
  // "Jue 24/12 10:30"
  const diaHoraCorto = iso => {
    const d = new Date(iso), p2 = n => String(n).padStart(2, '0')
    return `${['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d.getDay()]} ${p2(d.getDate())}/${p2(d.getMonth() + 1)} ${p2(d.getHours())}:${p2(d.getMinutes())}`
  }
  const [dash,        setDash]        = useState(null)
  const [turnosHoy,   setTurnosHoy]   = useState([])
  const [pendientes7, setPendientes7] = useState([]) // sin confirmar, de mañana a 7 días: para recordar por WhatsApp
  const [cargando,    setCargando]    = useState(true)  // carga inicial: oculta widgets
  const [cargandoMes, setCargandoMes] = useState(false) // cambio de mes: solo afecta métricas
  const cargadoRef = useRef(false)
  const [mesSel, setMesSel] = useState(() => {
    const d = new Date()
    return { año: d.getFullYear(), mes: d.getMonth() + 1 }
  })

  const pad = n => String(n).padStart(2, '0')

  useEffect(() => {
    const fmt = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T00:00:00`
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
    const manana = new Date(hoy); manana.setDate(manana.getDate() + 1)

    apiFetch(`/turnos?desde=${encodeURIComponent(fmt(hoy))}&hasta=${encodeURIComponent(fmt(manana))}`).then(async (resHoy) => {
      if (resHoy?.ok) {
        const data = await resHoy.json()
        setTurnosHoy(data.sort((a, b) => new Date(a.fechaHora) - new Date(b.fechaHora)))
      }
    })
    const en8 = new Date(hoy); en8.setDate(en8.getDate() + 8)
    apiFetch(`/turnos?desde=${encodeURIComponent(fmt(manana))}&hasta=${encodeURIComponent(fmt(en8))}`).then(async (res) => {
      if (res?.ok) {
        const data = await res.json()
        setPendientes7(data.filter(t => t.estado === 'PENDIENTE').sort((a, b) => new Date(a.fechaHora) - new Date(b.fechaHora)))
      }
    })
  }, [apiFetch])

  useEffect(() => {
    if (!cargadoRef.current) setCargando(true)
    else setCargandoMes(true)
    const mesParam = `${mesSel.año}-${pad(mesSel.mes)}`
    apiFetch(`/dashboard?mes=${mesParam}`).then(async (res) => {
      if (res?.ok) { setDash(await res.json()); cargadoRef.current = true }
      setCargando(false)
      setCargandoMes(false)
    })
  }, [apiFetch, mesSel])

  const mesNombre = new Date(mesSel.año, mesSel.mes - 1, 1)
    .toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })

  function prevMes() {
    setMesSel(m => {
      const d = new Date(m.año, m.mes - 2, 1)
      return { año: d.getFullYear(), mes: d.getMonth() + 1 }
    })
  }
  function nextMes() {
    setMesSel(m => {
      const d = new Date(m.año, m.mes, 1)
      return { año: d.getFullYear(), mes: d.getMonth() + 1 }
    })
  }
  const esMesActual = (() => { const n = new Date(); return mesSel.año === n.getFullYear() && mesSel.mes === n.getMonth() + 1 })()
  const mesAnteriorNombre = new Date(mesSel.año, mesSel.mes - 2, 1).toLocaleDateString('es-AR', { month: 'long' })

  // Formatos
  const fmtPesos = n => `$${Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
  const DIAS = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado']
  const MESES_LARGO = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
  const hoy = new Date()
  const fechaHoyStr = `${DIAS[hoy.getDay()]} ${hoy.getDate()} DE ${MESES_LARGO[hoy.getMonth()].toUpperCase()}`
  const saludo = (() => {
    const h = hoy.getHours()
    if (h < 12) return 'Buen día'
    if (h < 20) return 'Buenas tardes'
    return 'Buenas noches'
  })()

  // Turnos de hoy: identificar el próximo (primer PENDIENTE/CONFIRMADO cuya hora es >= ahora)
  const nowMs = Date.now()
  const proximoIdx = turnosHoy.findIndex(t => new Date(t.fechaHora).getTime() >= nowMs)
  const fmtHora = iso => {
    const d = new Date(iso)
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`
  }
  const proximoTexto = proximoIdx >= 0 ? fmtHora(turnosHoy[proximoIdx].fechaHora) : '—'

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto', background: T.gray2 }}>

      {/* ── Header: saludo + fecha ── */}
      <div style={{ padding: isMobile ? '20px 16px 8px' : '32px 32px 12px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontFamily: T.font, fontSize: isMobile ? 24 : 30, fontWeight: 700, letterSpacing: '-0.02em', color: T.black, lineHeight: 1.15 }}>
            {saludo}, {capitalizar(usuario?.nombre)}
          </div>
          <div style={{ fontFamily: T.font, fontSize: 14, color: T.gray4, marginTop: 6 }}>
            Esto es lo que tenés hoy.
          </div>
        </div>
        <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', color: T.gray4, textTransform: 'uppercase', marginTop: 8 }}>
          {fechaHoyStr}
        </span>
      </div>

      <div style={{ padding: isMobile ? '0 16px 24px' : '0 32px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* ── Card negro grande: TU AGENDA DE HOY ── */}
        <div style={{ background: T.black, borderRadius: 16, padding: isMobile ? '18px 16px' : '24px 28px', boxShadow: '0 6px 30px rgba(0,0,0,0.14)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.45)' }}>
              Tu agenda de <span style={{ color: T.white, fontWeight: 700 }}>hoy</span>
            </span>
            <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', color: 'rgba(255,255,255,0.55)' }}>
              {turnosHoy.length} turnos · próximo {proximoTexto}
            </span>
          </div>
          {turnosHoy.length === 0 ? (
            <div style={{ padding: '32px 8px', textAlign: 'center', fontFamily: T.font, fontSize: 13, color: 'rgba(255,255,255,0.55)' }}>
              No tenés turnos programados para hoy.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {turnosHoy.map((t, i) => {
                const esProximo = i === proximoIdx
                const nombre = t.pacienteNombre && t.pacienteApellido
                  ? `${capitalizar(t.pacienteNombre)} ${capitalizar(t.pacienteApellido)}`
                  : (capitalizar(t.nombrePacienteLibre) || '—')
                const partes = []
                if (t.motivo) partes.push(t.motivo)
                if (t.obraSocialNombre) partes.push(t.obraSocialNombre)
                else if (t.tipoPago === 'PARTICULAR') partes.push('Particular')
                if (t.consultorioNombre) partes.push(capitalizar(t.consultorioNombre))
                const descripcion = partes.join(' · ')
                // Mismas palabras que en Turnos. "Próximo" no es un estado: se marca aparte, arriba del nombre.
                const confirmado = t.estado === 'CONFIRMADO'
                const estado = confirmado ? 'CONFIRMADO' : 'PENDIENTE'
                const estadoColor = esProximo ? (confirmado ? '#1a5c38' : '#6b5c0a') : (confirmado ? '#4ade80' : '#facc15')
                const estadoBg = esProximo ? (confirmado ? '#d4f0e0' : '#fdf8d0') : (confirmado ? 'rgba(74,222,128,0.12)' : 'rgba(250,204,21,0.14)')
                const estadoBorde = esProximo ? (confirmado ? '#7dd8a0' : '#d4c45a') : `${estadoColor}30`
                // En celular va debajo del nombre, para dejarle lugar al nombre y al botón de WhatsApp.
                const etiqueta = (
                  <span style={{
                    fontFamily: T.mono, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
                    background: estadoBg,
                    color: estadoColor,
                    border: `1px solid ${estadoBorde}`,
                    padding: isMobile ? '3px 10px' : '5px 12px', borderRadius: 100, whiteSpace: 'nowrap', flexShrink: 0,
                    display: 'inline-block', marginTop: isMobile ? 8 : 0,
                  }}>
                    {estado}
                  </span>
                )
                return (
                  <div key={t.id} onClick={() => setVista?.('turnos')}
                    style={{
                      background: esProximo ? T.white : 'rgba(255,255,255,0.04)',
                      border: esProximo ? 'none' : '1px solid rgba(255,255,255,0.08)',
                      borderRadius: 12, padding: isMobile ? '12px 14px' : '16px 20px',
                      display: 'flex', alignItems: 'center', gap: isMobile ? 14 : 20, cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontFamily: T.font, fontSize: isMobile ? 20 : 22, fontWeight: 700, color: esProximo ? T.black : T.white, letterSpacing: '-0.02em', minWidth: 64, flexShrink: 0 }}>
                      {fmtHora(t.fechaHora)}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {esProximo && (
                        <div style={{ fontFamily: T.mono, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.gray3, marginBottom: 3 }}>Próximo turno</div>
                      )}
                      <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: esProximo ? T.black : T.white, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {nombre}
                      </div>
                      {descripcion && (
                        <div style={{ fontFamily: T.font, fontSize: 12.5, color: esProximo ? T.gray4 : 'rgba(255,255,255,0.55)', marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {descripcion}
                        </div>
                      )}
                      {isMobile && etiqueta}
                    </div>
                    {!isMobile && etiqueta}
                    <BtnRecordarWhatsApp turno={t} usuario={usuario} compacto />
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ── Alertas: turnos próximos 7 días + cobros históricos OS ── */}
        {!cargando && dash != null && (dash.turnosPendientesManana > 0 || (!sinFinanzas && dash.cobrosPendientesCantidad > 0)) && (
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: 20 }}>
            {dash.turnosPendientesManana > 0 && (
              <div style={{ background: T.white, border: `1px solid ${T.gray1}`, borderLeft: '4px solid #d97742', borderRadius: 16, padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
                <button onClick={irATurnosManana} style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 18 }}>
                  <span style={{ fontFamily: T.font, fontSize: 42, fontWeight: 800, color: T.black, letterSpacing: '-0.04em', lineHeight: 1, minWidth: 44, textAlign: 'center' }}>
                    {dash.turnosPendientesManana}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, letterSpacing: '-0.01em' }}>
                      {dash.turnosPendientesManana === 1 ? 'Turno pendiente' : 'Turnos pendientes'}
                    </div>
                    <div style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, marginTop: 3 }}>
                      Todavía sin confirmar: enviá un recordatorio a tu paciente
                    </div>
                    <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, marginTop: 6 }}>
                      Próximos 7 días · independiente del mes
                    </div>
                  </div>
                  <span style={{ fontSize: 18, color: T.gray3 }}>→</span>
                </button>
                {pendientes7.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', borderTop: `1px solid ${T.gray7}` }}>
                    {pendientes7.slice(0, 5).map(t => (
                      <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: `1px solid ${T.gray7}` }}>
                        <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray3, whiteSpace: 'nowrap', minWidth: 92 }}>{diaHoraCorto(t.fechaHora)}</span>
                        <span style={{ flex: 1, minWidth: 0, fontFamily: T.font, fontSize: 14, fontWeight: 600, color: T.black, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombrePaciente(t)}</span>
                        <BtnRecordarWhatsApp turno={t} usuario={usuario} compacto />
                      </div>
                    ))}
                    {pendientes7.length > 5 && (
                      <button onClick={irATurnosManana} style={{ all: 'unset', cursor: 'pointer', fontFamily: T.font, fontSize: 13, color: T.gray4, paddingTop: 10 }}>
                        y {pendientes7.length - 5} más →
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            {!sinFinanzas && dash.cobrosPendientesCantidad > 0 && (
              <button onClick={() => setVista?.('finanzas')}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 20px rgba(17,17,17,.07)'; e.currentTarget.style.transform = 'translateY(-1px)' }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'translateY(0)' }}
                style={{ all: 'unset', cursor: 'pointer', background: T.white, border: '1px solid #e0e0dc', borderLeft: '4px solid #d97742', borderRadius: 16, padding: '22px 26px', display: 'flex', alignItems: 'flex-start', gap: '1.4rem', transition: 'all .15s' }}>
                <span style={{ fontFamily: T.font, fontSize: '2.8rem', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, color: T.black, flexShrink: 0, minWidth: 44 }}>
                  {dash.cobrosPendientesCantidad}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, marginBottom: '0.35rem' }}>
                    Cobros pendientes
                  </div>
                  {(() => {
                    const entries = Object.entries(dash.pendientesOsNombres ?? {}).sort((a, b) => b[1] - a[1])
                    return (<>
                      <div style={{ fontFamily: T.mono, fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b6b6b', marginBottom: entries.length > 0 ? '0.85rem' : 0 }}>
                        Total histórico · independiente del mes
                      </div>
                      {entries.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                          {entries.map(([nombre, cant], i) => {
                            const paleta = ['#4a90d9', '#5baee0', '#7ec2e8', '#2e7fd6', '#3b6ea8']
                            const color = nombre === 'Particular' ? '#111' : paleta[i % paleta.length]
                            return (
                              <div key={nombre} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div style={{ width: 8, height: 8, borderRadius: 3, background: color, flexShrink: 0 }} />
                                <span style={{ fontFamily: T.font, fontSize: '0.88rem', fontWeight: 700, color: '#111' }}>{cant}</span>
                                <span style={{ fontFamily: T.font, fontSize: '0.85rem', color: '#555' }}>{nombre}</span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </>)
                  })()}
                </div>
                <span style={{ color: '#6b6b6b', fontSize: '1.3rem', marginTop: '0.2rem', flexShrink: 0 }}>→</span>
              </button>
            )}
          </div>
        )}

        {/* ── Widget del mes: selector + 4 KPIs ── */}
        <div style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 20, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.35rem 1.75rem', borderBottom: `1px solid #f0f0ec` }}>
            <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>Tu mes</span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: `1px solid ${T.gray1}`, borderRadius: 100, padding: '4px 6px', background: '#fafafa' }}>
              <button onClick={prevMes} style={{ all: 'unset', cursor: 'pointer', width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.gray4, fontFamily: T.mono, fontSize: 14 }}>‹</button>
              <span style={{ fontFamily: T.mono, fontSize: 12, fontWeight: 500, letterSpacing: '0.06em', padding: '0 8px', color: T.black, minWidth: 88, textAlign: 'center', textTransform: 'uppercase' }}>
                {new Date(mesSel.año, mesSel.mes - 1, 1).toLocaleDateString('es-AR', { month: 'short' })} {mesSel.año}
              </span>
              <button onClick={nextMes} disabled={esMesActual} style={{ all: 'unset', cursor: esMesActual ? 'default' : 'pointer', width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: esMesActual ? T.gray2 : T.gray4, fontFamily: T.mono, fontSize: 14 }}>›</button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : `repeat(${sinFinanzas ? 3 : 4}, 1fr)`, padding: isMobile ? '1.25rem' : '1.5rem 1.75rem', gap: isMobile ? '1.25rem' : 0 }}>
            {!sinFinanzas && <div style={{ padding: isMobile ? 0 : '0 1.5rem 0 0', borderRight: isMobile ? 'none' : `1px solid #f0f0ec` }}>
              <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, marginBottom: 10 }}>Ingresos</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
                <span style={{ fontFamily: T.font, fontSize: 18, fontWeight: 300, color: T.gray3, letterSpacing: '-0.02em', lineHeight: 1 }}>$</span>
                <span style={{ fontFamily: T.font, fontSize: 32, fontWeight: 800, color: T.black, letterSpacing: '-0.03em', lineHeight: 1 }}>
                  {(cargando || cargandoMes) ? '—' : fmtPesos(dash?.facturadoMes || 0).replace('$', '').trim()}
                </span>
              </div>
              <span style={{ fontFamily: T.font, fontSize: 12, color: '#16a34a', fontWeight: 700, marginTop: 6, display: 'inline-block' }}>↑ vs {mesAnteriorNombre}</span>
            </div>}
            <div style={{ padding: isMobile ? 0 : (sinFinanzas ? '0 1.5rem 0 0' : '0 1.5rem'), borderRight: isMobile ? 'none' : `1px solid #f0f0ec` }}>
              <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, marginBottom: 10 }}>Consultas</div>
              <div style={{ fontFamily: T.font, fontSize: 32, fontWeight: 800, color: T.black, letterSpacing: '-0.03em', lineHeight: 1 }}>
                {(cargando || cargandoMes) ? '—' : (dash?.consultasMes ?? 0)}
              </div>
              <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, marginTop: 6, display: 'inline-block' }}>este mes</span>
            </div>
            <div style={{ padding: isMobile ? 0 : '0 1.5rem', borderRight: isMobile ? 'none' : `1px solid #f0f0ec` }}>
              <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, marginBottom: 10 }}>Promedio x día</div>
              <div style={{ fontFamily: T.font, fontSize: 32, fontWeight: 800, color: T.black, letterSpacing: '-0.03em', lineHeight: 1 }}>
                {(cargando || cargandoMes) ? '—' : (dash?.promedioConsultasPorDia != null ? dash.promedioConsultasPorDia.toFixed(1).replace('.', ',') : '—')}
              </div>
              <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, marginTop: 6, display: 'inline-block' }}>consultas</span>
            </div>
            <div style={{ padding: isMobile ? 0 : '0 0 0 1.5rem' }}>
              <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, marginBottom: 10 }}>Pacientes</div>
              <div style={{ fontFamily: T.font, fontSize: 32, fontWeight: 800, color: T.black, letterSpacing: '-0.03em', lineHeight: 1 }}>
                {(cargando || cargandoMes) ? '—' : (dash?.pacientesTotal ?? 0)}
              </div>
              <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, marginTop: 6, display: 'inline-block' }}>activos</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}

/* ─── VistaPlaceholder ───────────────────────────────────────── */

export function VistaPlaceholder({ titulo }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <span style={{ fontFamily: T.font, fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em', color: T.black }}>{titulo}</span>
      <span style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.mono }}>Próximamente</span>
    </div>
  )
}

export function VistaDesktopOnly({ titulo, onVolver }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '24px 28px', textAlign: 'center', background: T.gray2 }}>
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden>
        <rect x="6" y="11" width="44" height="28" rx="2" stroke={T.gray3} strokeWidth="2" />
        <path d="M22 45 L34 45" stroke={T.gray3} strokeWidth="2" strokeLinecap="round" />
        <path d="M28 39 L28 45" stroke={T.gray3} strokeWidth="2" />
      </svg>
      <div>
        <div style={{ fontFamily: T.font, fontSize: 16, fontWeight: 600, color: T.black, letterSpacing: '-0.01em' }}>{titulo}</div>
        <div style={{ fontFamily: T.font, fontSize: 13, color: T.gray4, marginTop: 6, lineHeight: 1.5, maxWidth: 280 }}>
          Esta sección está optimizada para escritorio. Accedé desde una pantalla más grande para ver y gestionar.
        </div>
      </div>
      {onVolver && <Btn variant="outline" size="sm" onClick={onVolver}>Volver al inicio</Btn>}
    </div>
  )
}

/* ─── VistaAjustes + VistaABMSimple ────────────────────────────── */
