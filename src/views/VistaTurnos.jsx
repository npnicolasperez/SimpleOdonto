import { T } from '../lib/theme.js'
import { DIAS_SEMANA_LABELS, MESES_CORTO, MESES_LABEL, addDays, capitalizar, consultorioHabitual, formatFechaHoraInput, formatHora, nombrePaciente, recordarConsultorio, startOfWeek, toLocalISOString } from '../lib/format.js'
import { MOBILE_BREAKPOINT, useIsMobile } from '../lib/hooks.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Btn, ErrorMsg, FabAcciones, Input, PageBar, PageTitle, Textarea, useConfirm } from '../components/ui.jsx'
import { PacientePicker } from './VistaPacientes.jsx'
import { AyudaTelefono, BtnRecordarWhatsApp } from '../components/whatsapp.jsx'
import { puedeRecordar } from '../lib/whatsapp.js'
export function GoogleCalendarIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
      <rect x="1.5" y="2.5" width="15" height="14" rx="2" fill="white" stroke="#dadce0" strokeWidth="0.8"/>
      <rect x="1.5" y="2.5" width="15" height="4.5" rx="2" fill="#4285F4"/>
      <rect x="1.5" y="5" width="15" height="2" fill="#4285F4"/>
      <rect x="5.25" y="0.5" width="1.5" height="4" rx="0.75" fill="#4285F4"/>
      <rect x="11.25" y="0.5" width="1.5" height="4" rx="0.75" fill="#4285F4"/>
      <circle cx="6" cy="13" r="1.1" fill="#EA4335"/>
      <circle cx="9" cy="13" r="1.1" fill="#FBBC04"/>
      <circle cx="12" cy="13" r="1.1" fill="#34A853"/>
    </svg>
  )
}

export const ESTADO_TURNO_COLORS = {
  PENDIENTE:  { bg: '#fdf8d0', border: '#d4c45a', text: '#6b5c0a' },
  CONFIRMADO: { bg: '#d4f0e0', border: '#7dd8a0', text: '#1a5c38' },
  CANCELADO:  { bg: '#fde8e8', border: '#e8a0a0', text: '#7a1a1a' },
}

export const VACÍO_TURNO = {
  pacienteId: '',
  nombrePacienteLibre: '',
  nombreLib: '',
  apellidoLib: '',
  telefonoLib: '',
  consultorioId: '',
  fechaHora: '',
  duracionMinutos: 30,
  motivo: '',
  estado: 'PENDIENTE',
}

/**
 * Para una lista de turnos del mismo día, devuelve un Map { id -> { col, totalCols } }
 * que indica la columna horizontal y cuántas columnas totales usar. Turnos que se solapan
 * en el tiempo se dividen el ancho de la grilla. Usa union-find para agrupar clusters de
 * solapamiento transitivo y asigna columnas greedy dentro de cada cluster.
 */
export function calcularColumnasTurnos(turnos) {
  const n = turnos.length
  if (n === 0) return new Map()
  const data = turnos.map(t => {
    const start = new Date(t.fechaHora).getTime()
    return { id: t.id, start, end: start + (t.duracionMinutos || 30) * 60_000 }
  })
  data.sort((a, b) => a.start - b.start)

  const parent = data.map((_, i) => i)
  const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]))
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (data[j].start >= data[i].end) break
      if (data[i].end > data[j].start && data[j].end > data[i].start) union(i, j)
    }
  }

  const clusters = new Map()
  for (let i = 0; i < n; i++) {
    const r = find(i)
    if (!clusters.has(r)) clusters.set(r, [])
    clusters.get(r).push(i)
  }

  const out = new Map()
  for (const cluster of clusters.values()) {
    cluster.sort((a, b) => data[a].start - data[b].start)
    const colEnds = []
    const cols = new Map()
    for (const i of cluster) {
      let col = 0
      while (col < colEnds.length && colEnds[col] > data[i].start) col++
      cols.set(i, col)
      colEnds[col] = data[i].end
    }
    const total = colEnds.length
    for (const i of cluster) {
      out.set(data[i].id, { col: cols.get(i), totalCols: total })
    }
  }
  return out
}

export function TurnosHoyPanel({ turnos, onClickTurno }) {
  const hoy = new Date()
  return (
    <div style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
      <div style={{ padding: '14px 18px 10px', borderBottom: `1px solid ${T.gray1}`, flexShrink: 0 }}>
        <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, letterSpacing: '-0.02em', display: 'block' }}>
          Turnos de hoy
        </span>
        <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>
          {DIAS_SEMANA_LABELS[hoy.getDay() === 0 ? 6 : hoy.getDay() - 1]} {hoy.getDate()} {MESES_CORTO[hoy.getMonth()]}
        </span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {turnos.length === 0 ? (
          <div style={{ padding: '28px 18px', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>
            Sin turnos hoy
          </div>
        ) : (
          turnos.map(t => {
            const col = ESTADO_TURNO_COLORS[t.estado] ?? ESTADO_TURNO_COLORS.PENDIENTE
            return (
              <div key={t.id} onClick={() => onClickTurno?.(t)}
                style={{ padding: '12px 18px', borderBottom: `1px solid ${T.gray1}`, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 3 }}
                onMouseEnter={e => e.currentTarget.style.background = T.gray2}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.black }}>{formatHora(t.fechaHora)}</span>
                  <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', background: col.bg, color: col.text, border: `1px solid ${col.border}`, padding: '1px 6px', borderRadius: 3 }}>{t.estado}</span>
                </div>
                <span style={{ fontFamily: T.font, fontSize: 12, color: T.black, fontWeight: 500 }}>{nombrePaciente(t)}</span>
                {t.consultorioNombre && <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4 }}>{capitalizar(t.consultorioNombre)}</span>}
                {t.motivo && <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, fontStyle: 'italic' }}>{t.motivo}</span>}
                <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray5, letterSpacing: '0.06em' }}>{t.duracionMinutos} min</span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export function VistaTurnos({ apiFetch, fechaInicial, usuario }) {
  const isMobile = useIsMobile()
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)

  // Grilla 24h scrolleable. Mobile y desktop tienen distinto alto por hora pero mismo rango.
  const HORA_INICIO_GRILLA = 0
  const HORA_FIN_GRILLA    = 24
  const ALTO_HORA_MOBILE   = 64
  const ALTO_HORA_DESKTOP  = 80

  // Ref al contenedor scrolleable de la grilla — usado para centrar la línea "ahora" al abrir.
  const scrollGridRef = useRef(null)

  // Centra la grilla en la hora actual al terminar de cargar, cambiar de día o cambiar de modo.
  // Deps explícitas para NO re-scrollear cada vez que se actualiza `ahora`.

  const [modoVista,       setModoVista]       = useState(() => {
    const m = localStorage.getItem('turnos-modo')
    return ['dia', 'semana', 'mes'].includes(m) ? m : 'semana'
  })
  const cantDiasRango     = { dia: 1, semana: 7, mes: 7 }[modoVista]
  const [rangoInicio,     setRangoInicio]     = useState(() => {
    if (fechaInicial) { const d = new Date(fechaInicial); d.setHours(0,0,0,0); return d }
    const d = new Date(); d.setHours(0,0,0,0)
    if (window.innerWidth < MOBILE_BREAKPOINT) return d
    const m = localStorage.getItem('turnos-modo') ?? 'semana'
    if (m === 'semana' || m === 'mes') return startOfWeek(new Date())
    return d
  })
  const [ahora,           setAhora]           = useState(() => new Date())
  const [turnos,          setTurnos]          = useState([])
  const [cargando,        setCargando]        = useState(true)
  const [calConectado,    setCalConectado]    = useState(null)
  const [modalOpen,       setModalOpen]       = useState(false)
  const [form,            setForm]            = useState(VACÍO_TURNO)
  const [editId,          setEditId]          = useState(null)
  const [turnoEditando,   setTurnoEditando]   = useState(null) // para el botón de WhatsApp en el modal
  const [guardando,       setGuardando]       = useState(false)
  const [formErr,         setFormErr]         = useState(null)
  const [pacientes,       setPacientes]       = useState([])
  const [consultorios,    setConsultorios]    = useState([])
  const [usarPacienteLib, setUsarPacienteLib] = useState(false)
  const { openConfirm, dialog: confirmDialog } = useConfirm()
  const [popupTurno, setPopupTurno] = useState(null)
  const [popupPos,   setPopupPos]   = useState({ x: 0, y: 0 })
  const [cancelando, setCancelando] = useState(false)

  // Centra la grilla en la hora actual al terminar de cargar, al cambiar de día o cambiar de modo.
  useEffect(() => {
    if (cargando) return
    const el = scrollGridRef.current
    if (!el) return
    const now = new Date()
    const horaActual = now.getHours() + now.getMinutes() / 60
    const alto = isMobile ? ALTO_HORA_MOBILE : ALTO_HORA_DESKTOP
    const top  = (horaActual - HORA_INICIO_GRILLA) * alto
    el.scrollTop = Math.max(0, top - el.clientHeight / 2)
  }, [cargando, isMobile, modoVista, rangoInicio.getTime()])

  const rangoFin = addDays(rangoInicio, cantDiasRango - 1)

  // Cambio de modoVista: ajustar rangoInicio para mantener "hoy" visible cuando sea posible.
  function cambiarModoVista(nuevo) {
    setModoVista(nuevo)
    localStorage.setItem('turnos-modo', nuevo)
    if (nuevo === 'semana' || nuevo === 'mes') {
      setRangoInicio(startOfWeek(new Date()))
    } else {
      const d = new Date(); d.setHours(0,0,0,0)
      setRangoInicio(d)
    }
  }

  // Para vista mes: calcular el rango (lunes anterior al primer día → domingo posterior al último día).
  function rangoMes(refDate) {
    const primero = new Date(refDate.getFullYear(), refDate.getMonth(), 1)
    const inicio  = startOfWeek(primero)
    const ultimo  = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0)
    const fin     = startOfWeek(ultimo); fin.setDate(fin.getDate() + 6)
    const dias    = []
    for (let d = new Date(inicio); d <= fin; d.setDate(d.getDate() + 1)) dias.push(new Date(d))
    return { inicio, fin, dias, mesRef: refDate }
  }
  // mesAncla: Date de referencia para vista mes (cualquier día dentro del mes).
  const [mesAncla, setMesAncla] = useState(() => new Date())
  const datosMes = modoVista === 'mes' ? rangoMes(mesAncla) : null

  // Tick cada 60s para actualizar la línea de hora actual.
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  const cargarTurnos = useCallback(async () => {
    setCargando(true)
    let desdeDate, hastaDate
    if (modoVista === 'mes') {
      const r = rangoMes(mesAncla)
      desdeDate = r.inicio
      hastaDate = addDays(r.fin, 1)
    } else {
      desdeDate = rangoInicio
      hastaDate = addDays(rangoInicio, cantDiasRango)
    }
    const desde = toLocalISOString(desdeDate)
    const hasta = toLocalISOString(hastaDate)
    const res = await apiFetch(`/turnos?desde=${encodeURIComponent(desde)}&hasta=${encodeURIComponent(hasta)}`)
    if (res?.ok) setTurnos(await res.json())
    setCargando(false)
  }, [apiFetch, rangoInicio, cantDiasRango, modoVista, mesAncla])

  const cargarEstadoCal = useCallback(async () => {
    const res = await apiFetch('/calendar/status')
    if (res?.ok) {
      const data = await res.json()
      setCalConectado(data.conectado)
    }
  }, [apiFetch])

  useEffect(() => { cargarTurnos() }, [cargarTurnos])
  useEffect(() => { cargarEstadoCal() }, [cargarEstadoCal])

  // Google se autoriza en otra pestaña: al volver a ésta, revalidar para que el punto pase a
  // verde (y se vean los turnos que hayan cambiado) sin tener que recargar.
  useEffect(() => {
    if (calConectado !== false) return
    async function revalidar() {
      const res = await apiFetch('/calendar/status')
      if (!res?.ok) return
      const data = await res.json()
      if (data.conectado) { setCalConectado(true); cargarTurnos() }
    }
    window.addEventListener('focus', revalidar)
    return () => window.removeEventListener('focus', revalidar)
  }, [calConectado, apiFetch, cargarTurnos])

  async function cargarFormDeps(esNuevo = false) {
    apiFetch('/pacientes?size=200').then(r => r?.ok && r.json().then(d => setPacientes(Array.isArray(d) ? d : (d.content ?? []))))
    apiFetch('/consultorios').then(r => r?.ok && r.json().then(d => {
      setConsultorios(d)
      if (esNuevo) setForm(f => f.consultorioId ? f : { ...f, consultorioId: consultorioHabitual(d) })
    }))
  }

  /**
   * Variante de abrirNuevo que primero revalida el estado de Google Calendar contra el back.
   * Si HABÍA conexión activa y se detecta que se cayó (token revocado entre la carga de la vista
   * y este click), ofrece reconectar (mismo flow que el botón "Conectar" del header). Si el
   * usuario opta por no reconectar, abre el modal igual (el turno se guarda sin sincronizar).
   * Si nunca conectó, abre el modal directamente.
   */
  async function abrirNuevoConChequeoCal(diaDate, hora) {
    const estabaConectado = calConectado === true
    if (estabaConectado) {
      const res = await apiFetch('/calendar/status')
      if (res?.ok) {
        const data = await res.json()
        setCalConectado(data.conectado)
        if (!data.conectado) {
          const reconectar = await openConfirm('Google Calendar se desconectó. ¿Querés reconectarlo ahora? Se abrirá Google en una nueva pestaña para que autorices el acceso.', { confirmLabel: 'Reconectar', confirmVariant: 'primary' })
          if (reconectar) {
            conectarCalendar()
            return
          }
        }
      }
    }
    abrirNuevo(diaDate, hora)
  }

  function abrirNuevo(diaDate, hora) {
    // Sin hora elegida (botón "+ Nuevo turno"): 9 h, o la próxima hora en punto si hoy ya pasaron las 9.
    if (hora == null) {
      const ahora = new Date()
      const esHoy = new Date(diaDate).toDateString() === ahora.toDateString()
      hora = esHoy && ahora.getHours() >= 9 ? Math.min(ahora.getHours() + 1, 23) : 9
    }
    const d = new Date(diaDate)
    d.setHours(hora, 0, 0, 0)
    const pad = n => String(n).padStart(2, '0')
    const fh = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hora)}:00`
    setForm({ ...VACÍO_TURNO, fechaHora: fh })
    setEditId(null)
    setUsarPacienteLib(false)
    setFormErr(null)
    setModalOpen(true)
    cargarFormDeps(true)
  }

  function abrirEditar(turno) {
    const esLib = !turno.pacienteId && !!turno.nombrePacienteLibre
    setForm({
      pacienteId:          turno.pacienteId ?? '',
      nombrePacienteLibre: turno.nombrePacienteLibre ?? '',
      nombreLib:           esLib ? (turno.nombrePacienteLibre ?? '') : '',
      apellidoLib:         '',
      telefonoLib:         '',
      consultorioId:       turno.consultorioId ?? '',
      fechaHora:           formatFechaHoraInput(turno.fechaHora),
      duracionMinutos:     turno.duracionMinutos ?? 30,
      motivo:              turno.motivo ?? '',
      estado:              turno.estado ?? 'PENDIENTE',
    })
    setUsarPacienteLib(esLib)
    setEditId(turno.id)
    setTurnoEditando(turno)
    setFormErr(null)
    setModalOpen(true)
    cargarFormDeps()
  }

  function cerrarModal() { setModalOpen(false); setForm(VACÍO_TURNO); setEditId(null); setTurnoEditando(null); setFormErr(null) }

  function handleChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: name === 'duracionMinutos' ? Number(value) : value }))
  }

  async function handleGuardar(e) {
    e.preventDefault()
    const nombreLibCombinado = usarPacienteLib
      ? [form.apellidoLib.trim(), form.nombreLib.trim()].filter(Boolean).join(', ') || null
      : null
    if (usarPacienteLib && !form.nombreLib.trim()) {
      setFormErr('Ingresá el nombre del paciente'); return
    }
    // Turno nuevo con "Nuevo paciente": se crea el paciente (así queda su celular para el
    // recordatorio). Al editar un turno viejo sin paciente (ej. venido de Google Calendar) no.
    const crearPaciente = usarPacienteLib && !editId
    if (crearPaciente && !form.apellidoLib.trim()) {
      setFormErr('Ingresá el apellido del paciente'); return
    }
    if (!usarPacienteLib && !form.pacienteId) {
      setFormErr('Seleccioná un paciente'); return
    }
    if (!form.fechaHora) { setFormErr('Ingresá fecha y hora'); return }
    if (!form.consultorioId) { setFormErr('Seleccioná un consultorio'); return }
    setFormErr(null); setGuardando(true)

    let pacienteNuevoId = null
    if (crearPaciente) {
      const resPac = await apiFetch('/pacientes', { method: 'POST', body: JSON.stringify({
        nombre: form.nombreLib.trim(), apellido: form.apellidoLib.trim(), telefono: form.telefonoLib.trim() || null, obrasSociales: [],
      }) })
      if (!resPac) { setGuardando(false); return }
      if (!resPac.ok) {
        const err = await resPac.json().catch(() => null)
        setFormErr(err?.error || 'No se pudo crear el paciente'); setGuardando(false); return
      }
      pacienteNuevoId = (await resPac.json()).id
    }

    const body = {
      pacienteId:          crearPaciente ? pacienteNuevoId : usarPacienteLib ? null : (form.pacienteId ? Number(form.pacienteId) : null),
      nombrePacienteLibre: crearPaciente ? null : nombreLibCombinado,
      consultorioId:       form.consultorioId ? Number(form.consultorioId) : null,
      fechaHora:           form.fechaHora + ':00',
      duracionMinutos:     Number(form.duracionMinutos),
      motivo:              form.motivo || null,
      estado:              form.estado,
    }

    const res = editId
      ? await apiFetch(`/turnos/${editId}`, { method: 'PUT',  body: JSON.stringify(body) })
      : await apiFetch('/turnos',            { method: 'POST', body: JSON.stringify(body) })

    if (!res) { setGuardando(false); return }
    if (res.ok) { recordarConsultorio(form.consultorioId); cerrarModal(); cargarTurnos() }
    else { const err = await res.json().catch(() => null); setFormErr(err?.error || 'Error al guardar') }
    setGuardando(false)
  }

  async function handleEliminar() {
    if (!editId) return
    setGuardando(true)
    const res = await apiFetch(`/turnos/${editId}`, { method: 'DELETE' })
    if (res?.ok || res?.status === 204) { cerrarModal(); cargarTurnos() }
    else setFormErr('Error al eliminar')
    setGuardando(false)
  }

  async function conectarCalendar() {
    const res = await apiFetch('/calendar/auth-url')
    if (!res?.ok) return
    const { url } = await res.json()
    window.open(url, '_blank')
  }

  async function desconectarCalendar() {
    const res = await apiFetch('/calendar/desconectar', { method: 'DELETE' })
    if (res?.ok || res?.status === 204) setCalConectado(false)
  }

  function mostrarPopup(e, t) {
    e.stopPropagation()
    setPopupTurno(t)
    setPopupPos({ x: e.clientX, y: e.clientY })
  }
  function cerrarPopup() { setPopupTurno(null) }
  async function handleConfirmarDesdePopup() {
    if (!popupTurno) return
    setCancelando(true)
    const t = popupTurno
    const body = {
      pacienteId:          t.pacienteId || null,
      nombrePacienteLibre: t.nombrePacienteLibre || null,
      consultorioId:       t.consultorioId || null,
      fechaHora:           t.fechaHora,
      duracionMinutos:     t.duracionMinutos || 30,
      motivo:              t.motivo || null,
      estado:              'CONFIRMADO',
    }
    const res = await apiFetch(`/turnos/${t.id}`, { method: 'PUT', body: JSON.stringify(body) })
    if (res?.ok) { cerrarPopup(); cargarTurnos() }
    setCancelando(false)
  }
  async function handleCancelarDesdePopup() {
    if (!popupTurno) return
    const t = popupTurno
    cerrarPopup()
    // Cancelar borra el turno: lo confirmamos antes (antes se borraba con un solo clic).
    const d = new Date(t.fechaHora), p2 = n => String(n).padStart(2, '0')
    const ok = await openConfirm(
      `¿Cancelar el turno de ${nombrePaciente(t)} del ${p2(d.getDate())}/${p2(d.getMonth() + 1)} a las ${formatHora(t.fechaHora)}? Se borra de la agenda.`,
      { confirmLabel: 'Sí, cancelar turno', cancelLabel: 'Volver' })
    if (!ok) return
    setCancelando(true)
    const res = await apiFetch(`/turnos/${t.id}`, { method: 'DELETE' })
    if (res?.ok || res?.status === 204) cargarTurnos()
    setCancelando(false)
  }

  const diasRango = Array.from({ length: cantDiasRango }, (_, i) => addDays(rangoInicio, i))

  const esHoyEnVista = (() => {
    if (modoVista === 'mes') return mesAncla.getFullYear() === hoy.getFullYear() && mesAncla.getMonth() === hoy.getMonth()
    return rangoInicio.getTime() <= hoy.getTime() && hoy.getTime() <= addDays(rangoInicio, cantDiasRango - 1).getTime()
  })()
  function turnosDelDia(dia) {
    return turnos.filter(t => {
      const td = new Date(t.fechaHora)
      return td.getFullYear() === dia.getFullYear() &&
             td.getMonth()    === dia.getMonth()    &&
             td.getDate()     === dia.getDate()
    }).sort((a, b) => new Date(a.fechaHora) - new Date(b.fechaHora))
  }

  const fmtRango = () => {
    const d1 = diasRango[0], dN = diasRango[diasRango.length - 1]
    if (diasRango.length === 1) {
      return `${d1.getDate()} ${MESES_CORTO[d1.getMonth()]} ${d1.getFullYear()}`
    }
    if (d1.getMonth() === dN.getMonth() && d1.getFullYear() === dN.getFullYear()) {
      return `${d1.getDate()} – ${dN.getDate()} ${MESES_CORTO[d1.getMonth()]} ${d1.getFullYear()}`
    }
    return `${d1.getDate()} ${MESES_CORTO[d1.getMonth()]} – ${dN.getDate()} ${MESES_CORTO[dN.getMonth()]} ${dN.getFullYear()}`
  }

  const selectStyle = {
    width: '100%', padding: '13px 16px',
    border: '1px solid #e0e0dc', borderRadius: 10,
    fontFamily: T.font, fontSize: 15, color: T.black,
    background: T.white, outline: 'none', appearance: 'none',
  }

  // ── Mobile: vista día (default) o semana (con scroll horizontal). En mobile no exponemos Mes ───
  if (isMobile) {
    const HORA_INICIO_M = HORA_INICIO_GRILLA, HORA_FIN_M = HORA_FIN_GRILLA, ALTO_HORA_M = ALTO_HORA_MOBILE
    const horasM = Array.from({ length: HORA_FIN_M - HORA_INICIO_M }, (_, i) => HORA_INICIO_M + i)
    const diaActual = diasRango[0]
    const esHoyDiaActual = diaActual.getFullYear() === hoy.getFullYear() && diaActual.getMonth() === hoy.getMonth() && diaActual.getDate() === hoy.getDate()
    const fmtFechaDia = diaActual.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
    const nowTopM = esHoyDiaActual ? (ahora.getHours() - HORA_INICIO_M + ahora.getMinutes() / 60) * ALTO_HORA_M : null
    const mostrarLineaAhoraM = modoVista === 'dia' && esHoyDiaActual && nowTopM != null && nowTopM >= 0 && nowTopM <= (HORA_FIN_M - HORA_INICIO_M) * ALTO_HORA_M
    const turnosDelDiaActual = modoVista === 'dia' ? turnosDelDia(diaActual) : []
    const subtituloHeader = modoVista === 'semana'
      ? `${MESES_LABEL[(diasRango[Math.floor(diasRango.length / 2)] || rangoInicio).getMonth()]} de ${(diasRango[Math.floor(diasRango.length / 2)] || rangoInicio).getFullYear()}`
      : fmtFechaDia

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.white }}>
        {/* header con fecha */}
        <div style={{ padding: '14px 16px 12px', flexShrink: 0, borderBottom: `1px solid ${T.gray1}` }}>
          <div style={{ fontFamily: T.font, fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em', color: T.black }}>Turnos</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <span style={{ fontFamily: T.font, fontSize: 13, color: T.gray4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subtituloHeader.charAt(0).toLocaleUpperCase('es') + subtituloHeader.slice(1)}</span>
            {modoVista === 'dia' && esHoyDiaActual && <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', background: T.black, color: T.white, padding: '2px 6px', borderRadius: 3 }}>Hoy</span>}
          </div>
        </div>

        {/* franja Google Calendar */}
        <div style={{ padding: '8px 16px', flexShrink: 0, borderBottom: `1px solid ${T.gray1}`, display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <img src="/google_calendar_icon.png" alt="" style={{ width: 18, height: 18, display: 'block' }} />
            {calConectado != null && (
              <div style={{ position: 'absolute', bottom: -2, right: -2, width: 8, height: 8, borderRadius: '50%', background: calConectado ? '#16a34a' : '#dc2626', border: `1.5px solid ${T.white}` }} />
            )}
          </div>
          <span style={{ flex: 1, fontFamily: T.font, fontSize: 12, color: calConectado ? T.gray4 : '#dc2626', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {calConectado == null ? '…' : calConectado ? 'Google Calendar conectado' : 'Google Calendar no conectado'}
          </span>
          {calConectado != null && (
            calConectado
              ? <Btn size="sm" variant="ghost" onClick={desconectarCalendar}>Desconectar</Btn>
              : <Btn size="sm" variant="ghost" onClick={conectarCalendar}>Conectar</Btn>
          )}
        </div>

        {/* navegación: ‹ Hoy › + selector Día/Semana */}
        <div style={{ padding: '8px 16px', flexShrink: 0, borderBottom: `1px solid ${T.gray1}`, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => {
              if (modoVista === 'semana') setRangoInicio(s => addDays(s, -7))
              else setRangoInicio(s => addDays(s, -1))
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: T.gray4 }}>‹</button>
          <button onClick={() => {
              if (modoVista === 'semana') setRangoInicio(startOfWeek(new Date()))
              else { const d = new Date(); d.setHours(0,0,0,0); setRangoInicio(d) }
            }}
            disabled={esHoyEnVista}
            style={{ background: T.white, border: `1px solid ${esHoyEnVista ? T.gray2 : T.gray1}`, cursor: esHoyEnVista ? 'default' : 'pointer', height: 32, padding: '0 14px', fontFamily: T.font, fontSize: 12, fontWeight: 500, color: esHoyEnVista ? T.gray3 : T.black, borderRadius: 100 }}>
            Hoy
          </button>
          <button onClick={() => {
              if (modoVista === 'semana') setRangoInicio(s => addDays(s, 7))
              else setRangoInicio(s => addDays(s, 1))
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: T.gray4 }}>›</button>
          <div style={{ flex: 1 }} />
          <div style={{ position: 'relative' }}>
            <select value={modoVista} onChange={e => cambiarModoVista(e.target.value)}
              style={{ height: 32, border: `1px solid ${T.gray1}`, borderRadius: 100, background: T.white, padding: '0 28px 0 14px', fontFamily: T.font, fontSize: 12, color: T.black, cursor: 'pointer', appearance: 'none', outline: 'none' }}>
              <option value="dia">Día</option>
              <option value="semana">Semana</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: T.gray5, fontSize: 12 }}>▼</span>
          </div>
        </div>

        {/* grilla SEMANA mobile: 7 columnas estrechas con scroll horizontal */}
        {modoVista === 'semana' && (cargando ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
        ) : (
          <div ref={scrollGridRef} style={{ flex: 1, overflow: 'auto' }}>
            {(() => {
              const COL_WIDTH = 96  // ancho por columna día
              const totalWidth = 48 + COL_WIDTH * diasRango.length
              return (
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: totalWidth }}>
                  {/* headers de días sticky */}
                  <div style={{ display: 'flex', flexShrink: 0, background: T.white, position: 'sticky', top: 0, zIndex: 3 }}>
                    <div style={{ width: 48, flexShrink: 0 }} />
                    {diasRango.map((dia, i) => {
                      const esHoy = dia.getFullYear() === hoy.getFullYear() && dia.getMonth() === hoy.getMonth() && dia.getDate() === hoy.getDate()
                      const labelIdx = (dia.getDay() + 6) % 7
                      return (
                        <div key={i} style={{ width: COL_WIDTH, flexShrink: 0, padding: '6px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                          <span style={{ fontSize: 12, fontFamily: T.font, letterSpacing: '0.08em', textTransform: 'uppercase', color: esHoy ? T.black : T.gray4, fontWeight: 500 }}>{DIAS_SEMANA_LABELS[labelIdx].toUpperCase()}</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: '50%', background: esHoy ? T.black : 'transparent', color: esHoy ? T.white : T.black, fontSize: 16, fontFamily: T.font, fontWeight: 400, lineHeight: 1 }}>
                            {dia.getDate()}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  {/* grilla horas */}
                  <div style={{ display: 'flex', position: 'relative', height: (HORA_FIN_M - HORA_INICIO_M) * ALTO_HORA_M, paddingBottom: 80 }}>
                    {/* eje horas sticky a la izquierda */}
                    <div style={{ width: 48, flexShrink: 0, position: 'sticky', left: 0, background: T.white, zIndex: 2 }}>
                      {horasM.map((h, i) => (
                        <div key={h} style={{ height: ALTO_HORA_M, display: 'flex', alignItems: 'flex-start', paddingTop: 4, paddingRight: 6, justifyContent: 'flex-end' }}>
                          {i > 0 && <span style={{ fontSize: 12, color: T.gray4, fontFamily: T.mono, letterSpacing: '0.04em' }}>{h}:00</span>}
                        </div>
                      ))}
                    </div>
                    {/* columnas día */}
                    {diasRango.map((dia, di) => {
                      const esHoyCol = dia.getFullYear() === hoy.getFullYear() && dia.getMonth() === hoy.getMonth() && dia.getDate() === hoy.getDate()
                      const nowTop = esHoyCol ? (ahora.getHours() - HORA_INICIO_M + ahora.getMinutes() / 60) * ALTO_HORA_M : null
                      const mostrarLineaAhora = esHoyCol && nowTop != null && nowTop >= 0 && nowTop <= (HORA_FIN_M - HORA_INICIO_M) * ALTO_HORA_M
                      const turnosCol = turnosDelDia(dia)
                      const layoutCol = calcularColumnasTurnos(turnosCol)
                      return (
                        <div key={di} style={{ width: COL_WIDTH, flexShrink: 0, position: 'relative', borderLeft: `1px solid ${T.gray1}` }}>
                          {horasM.map((h, i) => (
                            <div key={h}
                              onClick={() => abrirNuevo(dia, h)}
                              style={{ position: 'absolute', top: i * ALTO_HORA_M, left: 0, right: 0, height: ALTO_HORA_M, borderTop: `1px solid ${T.gray1}`, cursor: 'pointer', boxSizing: 'border-box' }}
                            />
                          ))}
                          {mostrarLineaAhora && (
                            <div style={{ position: 'absolute', top: nowTop - 1, left: 0, right: 0, height: 2, background: T.red, zIndex: 2, pointerEvents: 'none' }}>
                              <div style={{ position: 'absolute', left: -5, top: -4, width: 10, height: 10, borderRadius: '50%', background: T.red }} />
                            </div>
                          )}
                          {turnosCol.map(t => {
                            const d = new Date(t.fechaHora)
                            const top = (d.getHours() - HORA_INICIO_M + d.getMinutes() / 60) * ALTO_HORA_M
                            const height = Math.max((t.duracionMinutos / 60) * ALTO_HORA_M, 16)
                            const col = ESTADO_TURNO_COLORS[t.estado] ?? ESTADO_TURNO_COLORS.PENDIENTE
                            const info = layoutCol.get(t.id) ?? { col: 0, totalCols: 1 }
                            const positioning = info.totalCols === 1
                              ? { left: 3, right: 3 }
                              : { left: `calc(${info.col * (100 / info.totalCols)}% + 2px)`, width: `calc(${100 / info.totalCols}% - 3px)` }
                            return (
                              <div key={t.id}
                                onClick={e => { e.stopPropagation(); abrirEditar(t) }}
                                style={{ position: 'absolute', top, height, ...positioning, background: col.bg, border: `1px solid ${col.border}`, borderRadius: 4, padding: '2px 4px', cursor: 'pointer', overflow: 'hidden', zIndex: 1, display: 'flex', flexDirection: 'column', gap: 0, boxSizing: 'border-box' }}>
                                <span style={{ fontSize: 12, fontWeight: 700, color: col.text, fontFamily: T.font, lineHeight: 1.1 }}>{formatHora(t.fechaHora)}</span>
                                <span style={{ fontSize: 12, color: col.text, fontFamily: T.font, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombrePaciente(t)}</span>
                              </div>
                            )
                          })}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}
          </div>
        ))}

        {/* grilla 1 día */}
        {modoVista === 'dia' && (cargando ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
        ) : (
          <div ref={scrollGridRef} style={{ flex: 1, overflowY: 'auto' }}>
            <div style={{ display: 'flex', height: (HORA_FIN_M - HORA_INICIO_M) * ALTO_HORA_M, paddingBottom: 80 }}>
              {/* eje horas */}
              <div style={{ width: 48, flexShrink: 0 }}>
                {horasM.map((h, i) => (
                  <div key={h} style={{ height: ALTO_HORA_M, display: 'flex', alignItems: 'flex-start', paddingTop: 4, paddingRight: 8, justifyContent: 'flex-end' }}>
                    {i > 0 && <span style={{ fontSize: 12, color: T.gray4, fontFamily: T.mono, letterSpacing: '0.04em' }}>{h}:00</span>}
                  </div>
                ))}
              </div>
              {/* columna día */}
              <div style={{ flex: 1, position: 'relative', borderLeft: `1px solid ${T.gray1}` }}>
                {horasM.map((h, i) => (
                  <div key={h}
                    onClick={() => abrirNuevo(diaActual, h)}
                    style={{ position: 'absolute', top: i * ALTO_HORA_M, left: 0, right: 0, height: ALTO_HORA_M, borderTop: `1px solid ${T.gray1}`, cursor: 'pointer', boxSizing: 'border-box' }}
                  />
                ))}
                {/* línea hora actual */}
                {mostrarLineaAhoraM && (
                  <div style={{ position: 'absolute', top: nowTopM - 1, left: 0, right: 0, height: 2, background: T.red, zIndex: 2, pointerEvents: 'none' }}>
                    <div style={{ position: 'absolute', left: -5, top: -4, width: 10, height: 10, borderRadius: '50%', background: T.red }} />
                  </div>
                )}
                {/* turnos */}
                {(() => {
                  const layoutM = calcularColumnasTurnos(turnosDelDiaActual)
                  return turnosDelDiaActual.map(t => {
                    const d = new Date(t.fechaHora)
                    const top = (d.getHours() - HORA_INICIO_M + d.getMinutes() / 60) * ALTO_HORA_M
                    const realHeight = (t.duracionMinutos / 60) * ALTO_HORA_M
                    const height = Math.max(realHeight, 16)
                    const col = ESTADO_TURNO_COLORS[t.estado] ?? ESTADO_TURNO_COLORS.PENDIENTE
                    const info = layoutM.get(t.id) ?? { col: 0, totalCols: 1 }
                    const positioning = info.totalCols === 1
                      ? { left: 6, right: 6 }
                      : { left: `calc(${info.col * (100 / info.totalCols)}% + 4px)`, width: `calc(${100 / info.totalCols}% - 6px)` }
                    return (
                      <div key={t.id}
                        onClick={e => { e.stopPropagation(); abrirEditar(t) }}
                        style={{ position: 'absolute', top, height, ...positioning, background: col.bg, border: `1px solid ${col.border}`, borderRadius: 6, padding: '2px 8px', cursor: 'pointer', overflow: 'hidden', zIndex: 1, display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6, boxSizing: 'border-box' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: col.text, fontFamily: T.font, lineHeight: 1.1, flexShrink: 0 }}>{formatHora(t.fechaHora)}</span>
                        <span style={{ fontSize: 12, color: col.text, fontFamily: T.font, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{nombrePaciente(t)}</span>
                      </div>
                    )
                  })
                })()}
              </div>
            </div>
          </div>
        ))}

        {!modalOpen && (
          <FabAcciones acciones={[
            { label: 'Nuevo turno', onClick: () => abrirNuevoConChequeoCal(diaActual), variant: 'primary' },
          ]} />
        )}

        {turnoModal()}
        {confirmDialog}
      </div>
    )
  }

  return (
    <div onClick={cerrarPopup} style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* top bar */}
      <PageBar>
        <PageTitle>Turnos</PageTitle>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {calConectado != null && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f6f6f4', border: '1px solid #e8e8e4', borderRadius: 100, padding: '5px 14px 5px 10px' }}>
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <img src="/google_calendar_icon.png" alt="" style={{ width: 16, height: 16, display: 'block' }} />
                <div style={{ position: 'absolute', bottom: -1, right: -1, width: 7, height: 7, borderRadius: '50%', background: calConectado ? '#22c55e' : '#ef4444', border: '1.5px solid #f6f6f4' }} />
              </div>
              <span style={{ fontFamily: T.font, fontSize: 12, color: '#666' }}>
                {calConectado ? 'Sincronizado automáticamente' : 'No conectado'}
              </span>
              <button onClick={calConectado ? desconectarCalendar : conectarCalendar}
                style={{ fontFamily: T.font, fontSize: 12, color: calConectado ? '#888' : T.black, fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'underline', textUnderlineOffset: 2 }}>
                {calConectado ? 'Desconectar' : 'Conectar'}
              </button>
            </div>
          )}
          <Btn onClick={() => abrirNuevoConChequeoCal(new Date())}>+ Nuevo turno</Btn>
        </div>
      </PageBar>

      {/* body: calendar */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* toolbar: nav + período + leyenda + vista pills */}
        <div style={{ padding: '10px 24px', borderBottom: `1px solid ${T.gray1}`, display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
          {/* left: Hoy + arrows + period title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
            <button onClick={() => {
                if (modoVista === 'mes') setMesAncla(new Date())
                else if (modoVista === 'semana') setRangoInicio(startOfWeek(new Date()))
                else { const d = new Date(); d.setHours(0,0,0,0); setRangoInicio(d) }
              }}
              disabled={esHoyEnVista}
              style={{ background: T.white, border: `1px solid ${T.gray1}`, cursor: esHoyEnVista ? 'default' : 'pointer', height: 34, padding: '0 16px', fontFamily: T.font, fontSize: 13, fontWeight: 500, color: esHoyEnVista ? T.gray3 : T.black, borderRadius: 100, flexShrink: 0 }}>
              Hoy
            </button>
            <button onClick={() => {
                if (modoVista === 'mes') setMesAncla(a => new Date(a.getFullYear(), a.getMonth() - 1, 1))
                else setRangoInicio(s => addDays(s, -cantDiasRango))
              }}
              aria-label="Anterior"
              style={{ background: T.white, border: `1px solid ${T.gray1}`, cursor: 'pointer', width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: T.gray5, flexShrink: 0 }}>
              ‹
            </button>
            <button onClick={() => {
                if (modoVista === 'mes') setMesAncla(a => new Date(a.getFullYear(), a.getMonth() + 1, 1))
                else setRangoInicio(s => addDays(s, cantDiasRango))
              }}
              aria-label="Siguiente"
              style={{ background: T.white, border: `1px solid ${T.gray1}`, cursor: 'pointer', width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: T.gray5, flexShrink: 0 }}>
              ›
            </button>
            <span style={{ fontFamily: T.font, fontSize: 20, color: T.black, fontWeight: 700, letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {(() => {
                if (modoVista === 'dia') {
                  const d = diasRango[0] || rangoInicio
                  return `${d.getDate()} de ${MESES_LABEL[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`
                }
                if (modoVista === 'semana') {
                  const d1 = diasRango[0] || rangoInicio
                  return `Semana del ${d1.getDate()} de ${MESES_LABEL[d1.getMonth()].toLowerCase()} de ${d1.getFullYear()}`
                }
                return `${MESES_LABEL[mesAncla.getMonth()]} de ${mesAncla.getFullYear()}`
              })()}
            </span>
          </div>
          {/* right: legend + view pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {[['PENDIENTE','Pendiente'],['CONFIRMADO','Confirmado']].map(([estado, label]) => {
                const col = ESTADO_TURNO_COLORS[estado]
                return (
                  <div key={estado} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: col.border, flexShrink: 0 }} />
                    <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray5 }}>{label}</span>
                  </div>
                )
              })}
            </div>
            <div style={{ display: 'flex', border: `1px solid ${T.gray1}`, borderRadius: 100, overflow: 'hidden' }}>
              {[['dia','Día'],['semana','Semana'],['mes','Mes']].map(([val, label], i) => {
                const active = modoVista === val
                return (
                  <button key={val} onClick={() => cambiarModoVista(val)}
                    style={{ padding: '0 14px', height: 34, fontFamily: T.font, fontSize: 13, fontWeight: active ? 700 : 400, background: active ? T.black : T.white, color: active ? T.white : T.black, border: 'none', borderLeft: i > 0 ? `1px solid ${T.gray1}` : 'none', cursor: 'pointer', transition: 'all .15s' }}>
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

      {/* vista mes (grilla mensual) */}
      {modoVista === 'mes' && datosMes && (
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {/* headers de días de la semana */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', flexShrink: 0, borderBottom: `1px solid ${T.gray1}`, background: T.white }}>
            {DIAS_SEMANA_LABELS.map((label, i) => (
              <div key={i} style={{ padding: '8px 12px', borderLeft: i === 0 ? 'none' : `1px solid ${T.gray1}`, fontSize: 12, fontFamily: T.mono, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>
                {label}
              </div>
            ))}
          </div>
          {cargando ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
          ) : (
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gridAutoRows: 'minmax(110px, 1fr)', height: '100%' }}>
                {datosMes.dias.map((dia, idx) => {
                  const esHoy = dia.getFullYear() === hoy.getFullYear() && dia.getMonth() === hoy.getMonth() && dia.getDate() === hoy.getDate()
                  const fueraDelMes = dia.getMonth() !== mesAncla.getMonth()
                  const turnosDia = turnosDelDia(dia)
                  return (
                    <div key={idx}
                      onClick={() => abrirNuevo(dia)}
                      style={{ borderRight: `1px solid ${T.gray1}`, borderBottom: `1px solid ${T.gray1}`, padding: 6, display: 'flex', flexDirection: 'column', gap: 3, cursor: 'pointer', background: fueraDelMes ? T.gray2 : T.white, opacity: fueraDelMes ? 0.6 : 1, overflow: 'hidden' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: esHoy ? 22 : 'auto', height: esHoy ? 22 : 'auto', borderRadius: '50%', background: esHoy ? T.black : 'transparent', color: esHoy ? T.white : T.black, fontSize: 12, fontFamily: T.font, fontWeight: 600, lineHeight: 1, alignSelf: 'flex-start' }}>
                        {dia.getDate()}
                      </span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, overflow: 'hidden' }}>
                        {turnosDia.slice(0, 3).map(t => {
                          const col = ESTADO_TURNO_COLORS[t.estado] ?? ESTADO_TURNO_COLORS.PENDIENTE
                          return (
                            <div key={t.id}
                              onClick={e => mostrarPopup(e, t)}
                              style={{ background: col.bg, border: `1px solid ${col.border}`, borderRadius: 3, padding: '2px 5px', fontSize: 12, color: col.text, fontFamily: T.font, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', gap: 4, cursor: 'pointer' }}>
                              <span style={{ fontWeight: 600, flexShrink: 0 }}>{formatHora(t.fechaHora)}</span>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombrePaciente(t)}</span>
                            </div>
                          )
                        })}
                        {turnosDia.length > 3 && (
                          <span style={{ fontSize: 12, fontFamily: T.mono, color: T.gray4, letterSpacing: '0.04em', paddingLeft: 4 }}>
                            +{turnosDia.length - 3} más
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* calendar grid (día / semana) */}
      {modoVista !== 'mes' && (() => {
        const HORA_INICIO = HORA_INICIO_GRILLA, HORA_FIN = HORA_FIN_GRILLA, ALTO_HORA = ALTO_HORA_DESKTOP
        const horas = Array.from({ length: HORA_FIN - HORA_INICIO }, (_, i) => HORA_INICIO + i)
        return (
          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

            {/* sticky day headers — estilo Google Calendar: día arriba (uppercase, gris si no es hoy),
                número grande debajo. Hoy con círculo negro y número en blanco. Sin divisiones entre días
                ni fondo blanco — comparte el fondo del panel para que el header se vea como una sola pieza. */}
            <div style={{ display: 'flex', flexShrink: 0, background: 'transparent' }}>
              <div style={{ width: 52, flexShrink: 0 }} />
              {diasRango.map((dia, i) => {
                const esHoy = dia.getFullYear() === hoy.getFullYear() && dia.getMonth() === hoy.getMonth() && dia.getDate() === hoy.getDate()
                const labelIdx = (dia.getDay() + 6) % 7 // lunes = 0
                return (
                  <div key={i} style={{ flex: 1, padding: '8px 12px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontSize: 12, fontFamily: T.font, letterSpacing: '0.08em', textTransform: 'uppercase', color: esHoy ? T.black : T.gray4, fontWeight: 500 }}>{DIAS_SEMANA_LABELS[labelIdx].toUpperCase()}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: '50%', background: esHoy ? T.black : 'transparent', color: esHoy ? T.white : T.black, fontSize: 22, fontFamily: T.font, fontWeight: 400, lineHeight: 1 }}>
                      {dia.getDate()}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* scrollable time grid */}
            {cargando ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
            ) : (
              <div ref={scrollGridRef} style={{ flex: 1, overflowY: 'auto' }}>
                <div style={{ display: 'flex', height: (HORA_FIN - HORA_INICIO) * ALTO_HORA }}>

                  {/* time axis */}
                  <div style={{ width: 52, flexShrink: 0 }}>
                    {horas.map((h, i) => (
                      <div key={h} style={{ height: ALTO_HORA, display: 'flex', alignItems: 'flex-start', paddingTop: 4, paddingRight: 10, justifyContent: 'flex-end' }}>
                        {i > 0 && <span style={{ fontSize: 12, color: T.gray4, fontFamily: T.mono, letterSpacing: '0.04em' }}>{h}:00</span>}
                      </div>
                    ))}
                  </div>

                  {/* day columns */}
                  {diasRango.map((dia, di) => {
                    const esHoy = dia.getFullYear() === hoy.getFullYear() && dia.getMonth() === hoy.getMonth() && dia.getDate() === hoy.getDate()
                    const nowTop = esHoy ? (ahora.getHours() - HORA_INICIO + ahora.getMinutes() / 60) * ALTO_HORA : null
                    const mostrarLineaAhora = esHoy && nowTop != null && nowTop >= 0 && nowTop <= (HORA_FIN - HORA_INICIO) * ALTO_HORA
                    return (
                    <div key={di} style={{ flex: 1, position: 'relative', borderLeft: `1px solid ${T.gray1}` }}>
                      {/* hour slot backgrounds */}
                      {horas.map((h, i) => (
                        <div key={h}
                          onClick={() => abrirNuevo(dia, h)}
                          onMouseEnter={e => e.currentTarget.style.background = T.gray2}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                          style={{ position: 'absolute', top: i * ALTO_HORA, left: 0, right: 0, height: ALTO_HORA, borderTop: `1px solid ${T.gray1}`, cursor: 'pointer', boxSizing: 'border-box' }}
                        />
                      ))}
                      {/* línea de hora actual */}
                      {mostrarLineaAhora && (
                        <div style={{ position: 'absolute', top: nowTop - 1, left: 0, right: 0, height: 2, background: T.red, zIndex: 2, pointerEvents: 'none' }}>
                          <div style={{ position: 'absolute', left: -5, top: -4, width: 10, height: 10, borderRadius: '50%', background: T.red }} />
                        </div>
                      )}
                      {/* appointments */}
                      {(() => {
                        const turnosDia = turnosDelDia(dia)
                        const layout = calcularColumnasTurnos(turnosDia)
                        return turnosDia.map(t => {
                          const d = new Date(t.fechaHora)
                          const top = (d.getHours() - HORA_INICIO + d.getMinutes() / 60) * ALTO_HORA
                          const height = Math.max((t.duracionMinutos / 60) * ALTO_HORA, 16)
                          const col = ESTADO_TURNO_COLORS[t.estado] ?? ESTADO_TURNO_COLORS.PENDIENTE
                          const info = layout.get(t.id) ?? { col: 0, totalCols: 1 }
                          const positioning = info.totalCols === 1
                            ? { left: 4, right: 4 }
                            : { left: `calc(${info.col * (100 / info.totalCols)}% + 2px)`, width: `calc(${100 / info.totalCols}% - 4px)` }
                          return (
                            <div key={t.id}
                              onClick={e => mostrarPopup(e, t)}
                              style={{ position: 'absolute', top, height, ...positioning, background: col.bg, border: `1px solid ${col.border}`, borderRadius: 4, padding: '2px 6px', cursor: 'pointer', overflow: 'hidden', zIndex: 1, display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6, boxSizing: 'border-box' }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: col.text, fontFamily: T.mono, lineHeight: 1.1, flexShrink: 0 }}>{formatHora(t.fechaHora)}</span>
                              <span style={{ fontSize: 12, color: col.text, fontFamily: T.font, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{capitalizar(t.pacienteApellido || t.nombrePacienteLibre) || 'Sin nombre'}</span>
                            </div>
                          )
                        })
                      })()}
                    </div>
                    )
                  })}

                </div>
              </div>
            )}
          </div>
        )
      })()}
        </div> {/* fin wrapper calendario */}
      </div>   {/* fin body (panel + calendario) */}

      {turnoModal()}
      {turnoPopup()}
      {confirmDialog}
    </div>
  )

  function turnoModal() {
    if (!modalOpen) return null
    const mLbl = { display: 'block', fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555', marginBottom: 7 }
    const pacSelec = pacientes.find(p => String(p.id) === String(form.pacienteId))

    return (
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: isMobile ? 8 : 24 }}
        onClick={cerrarModal}>
        <div style={{ background: T.white, borderRadius: 20, width: 'min(560px, 100%)', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 60px rgba(17,17,17,.18)' }}
          onClick={e => e.stopPropagation()}>

          {/* ── Header ── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem 1.75rem', borderBottom: '1px solid #f0f0ec', flexShrink: 0 }}>
            <span style={{ fontFamily: T.font, fontSize: '1.1rem', fontWeight: 700, letterSpacing: '-0.01em', color: T.black }}>{editId ? 'Editar turno' : 'Nuevo turno'}</span>
            <button type="button" onClick={cerrarModal}
              style={{ width: 32, height: 32, background: '#f6f6f4', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: '1.1rem', color: '#6b6b6b', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
              ×
            </button>
          </div>

          {/* ── Body ── */}
          <form onSubmit={handleGuardar} style={{ padding: '1.5rem 1.75rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>

            {editId && turnoEditando && <BtnRecordarWhatsApp turno={turnoEditando} usuario={usuario} />}

            {/* Segmented toggle paciente */}
            <div style={{ display: 'flex', border: '1.5px solid #e0e0dc', borderRadius: 10, overflow: 'hidden' }}>
              {[{ val: false, label: 'Paciente registrado' }, { val: true, label: 'Nuevo paciente' }].map(({ val, label }, idx) => {
                const active = usarPacienteLib === val
                return (
                  <button key={label} type="button" onClick={() => setUsarPacienteLib(val)}
                    style={{ flex: 1, padding: '0.78rem 1rem', fontFamily: T.font, fontSize: '0.88rem', fontWeight: 600, cursor: 'pointer', color: active ? T.white : '#888', background: active ? T.black : T.white, border: 'none', borderRight: idx === 0 ? '1px solid #e0e0dc' : 'none', transition: 'all .15s', userSelect: 'none' }}>
                    {label}
                  </button>
                )
              })}
            </div>

            {/* Paciente registrado */}
            {!usarPacienteLib && (
              <div>
                <label style={mLbl}>Paciente <span style={{ color: '#d97742' }}>*</span></label>
                {pacSelec ? (
                  <div style={{ background: '#f6f6f4', border: '1px solid #e0e0dc', borderRadius: 10, padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: T.black, color: T.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8rem', flexShrink: 0, fontFamily: T.font }}>
                      {pacSelec.nombre?.[0]}{pacSelec.apellido?.[0]}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: T.font, fontSize: '0.92rem', fontWeight: 700, color: T.black }}>{capitalizar(pacSelec.apellido)}, {capitalizar(pacSelec.nombre)}</div>
                      <div style={{ fontFamily: T.font, fontSize: '0.75rem', color: '#6b6b6b', marginTop: 2 }}>
                        {[
                          pacSelec.fechaNac && (() => { const e = new Date().getFullYear() - new Date(pacSelec.fechaNac).getFullYear(); return `${e} años` })(),
                          pacSelec.obrasSociales?.[0]?.obraSocialNombre,
                          pacSelec.dni && `DNI ${pacSelec.dni}`,
                        ].filter(Boolean).join(' · ')}
                      </div>
                      {pacSelec.alergias && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: '#fef2f0', color: '#b91c1c', border: '1px solid #fca5a5', fontSize: '0.75rem', fontWeight: 700, padding: '0.22rem 0.55rem', borderRadius: 100, marginTop: '0.35rem', fontFamily: T.font }}>
                          ⚠ Alérgico a {pacSelec.alergias}
                        </div>
                      )}
                    </div>
                    <button type="button" onClick={() => setForm(f => ({ ...f, pacienteId: '' }))}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b6b6b', fontSize: '1.1rem', lineHeight: 1, padding: 4, flexShrink: 0 }}
                      title="Cambiar paciente">×</button>
                  </div>
                ) : (
                  <PacientePicker
                    pacientes={pacientes}
                    value={form.pacienteId}
                    onChange={id => setForm(f => ({ ...f, pacienteId: id }))}
                  />
                )}
              </div>
            )}

            {/* Nuevo paciente inline */}
            {usarPacienteLib && (
              <div style={{ background: '#fafafa', border: '1px solid #e8e8e4', borderRadius: 12, padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ fontFamily: T.font, fontSize: '0.78rem', color: '#6b6b6b' }}>
                  {editId
                    ? 'ℹ Este turno no está asociado a un paciente registrado.'
                    : 'ℹ Se creará un nuevo paciente al guardar. Podés completar sus datos después.'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={mLbl}>Nombre <span style={{ color: '#d97742' }}>*</span></label>
                    <Input value={form.nombreLib} onChange={e => setForm(f => ({ ...f, nombreLib: e.target.value }))} placeholder="Juan" />
                  </div>
                  <div>
                    <label style={mLbl}>Apellido {!editId && <span style={{ color: '#d97742' }}>*</span>}</label>
                    <Input value={form.apellidoLib} onChange={e => setForm(f => ({ ...f, apellidoLib: e.target.value }))} placeholder="López" />
                  </div>
                </div>
                {!editId && (
                  <div>
                    <label style={mLbl}>Celular / WhatsApp</label>
                    <Input value={form.telefonoLib} onChange={e => setForm(f => ({ ...f, telefonoLib: e.target.value }))} placeholder="0351 704-4827" />
                    <AyudaTelefono valor={form.telefonoLib} />
                  </div>
                )}
              </div>
            )}

            <div style={{ height: 1, background: '#f0f0ec' }} />

            {/* Fecha + Hora */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={mLbl}>Fecha <span style={{ color: '#d97742' }}>*</span></label>
                <Input type="date" value={(form.fechaHora || '').split('T')[0]} onChange={e => setForm(f => ({ ...f, fechaHora: e.target.value + 'T' + ((f.fechaHora || '').split('T')[1] || '09:00') }))} />
              </div>
              <div>
                <label style={mLbl}>Hora <span style={{ color: '#d97742' }}>*</span></label>
                <Input type="time" value={(form.fechaHora || '').split('T')[1] || ''} onChange={e => setForm(f => ({ ...f, fechaHora: ((f.fechaHora || '').split('T')[0] || '') + 'T' + e.target.value }))} />
              </div>
            </div>

            {/* Duración como pills */}
            <div>
              <label style={mLbl}>Duración</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {[30, 45, 60, 90].map(m => {
                  const active = form.duracionMinutos === m
                  return (
                    <button key={m} type="button" onClick={() => setForm(f => ({ ...f, duracionMinutos: m }))}
                      style={{ padding: '0.55rem 1rem', border: `1.5px solid ${active ? T.black : '#e0e0dc'}`, borderRadius: 100, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', color: active ? T.white : '#888', background: active ? T.black : T.white, fontFamily: T.font, transition: 'all .15s', whiteSpace: 'nowrap' }}>
                      {m} min
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Consultorio + Estado */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={mLbl}>Consultorio <span style={{ color: '#d97742' }}>*</span></label>
                <select name="consultorioId" value={form.consultorioId} onChange={handleChange} style={selectStyle}>
                  <option value="">Seleccioná...</option>
                  {consultorios.map(c => <option key={c.id} value={c.id}>{capitalizar(c.nombre)}</option>)}
                </select>
              </div>
              <div>
                <label style={mLbl}>Estado</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {[['PENDIENTE', 'Pendiente'], ['CONFIRMADO', 'Confirmado']].map(([val, label]) => {
                    const active = form.estado === val
                    return (
                      <button key={val} type="button" onClick={() => setForm(f => ({ ...f, estado: val }))}
                        style={{ padding: '0.6rem 1.1rem', border: `1.5px solid ${active ? T.black : '#e0e0dc'}`, borderRadius: 100, fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer', background: active ? T.black : T.white, color: active ? T.white : '#888', fontFamily: T.font, transition: 'all .15s', whiteSpace: 'nowrap' }}>
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Motivo */}
            <div>
              <label style={mLbl}>Motivo del turno</label>
              <Textarea name="motivo" value={form.motivo} onChange={handleChange} style={{ height: 90, resize: 'none' }} placeholder="Ej: Control, Limpieza, Dolor de muela, Primera consulta…" />
            </div>

            {formErr && <ErrorMsg>{formErr}</ErrorMsg>}
          </form>

          {/* ── Footer ── */}
          <div style={{ padding: '1.25rem 1.75rem', borderTop: '1px solid #f0f0ec', display: 'flex', justifyContent: editId ? 'space-between' : 'flex-end', alignItems: 'center', flexShrink: 0 }}>
            {editId && (
              <button type="button" onClick={handleEliminar} disabled={guardando}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: '0.85rem', fontWeight: 600, color: T.red, padding: 0 }}>
                Eliminar turno
              </button>
            )}
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" onClick={cerrarModal} disabled={guardando}
                style={{ background: T.white, border: '1.5px solid #e0e0dc', borderRadius: 100, padding: '0.82rem 1.5rem', fontFamily: T.font, fontWeight: 600, fontSize: '0.88rem', cursor: 'pointer', color: '#6b6b6b', transition: 'all .15s' }}>
                Cancelar
              </button>
              <button type="button" onClick={handleGuardar} disabled={guardando}
                style={{ background: T.black, color: T.white, border: 'none', borderRadius: 100, padding: '0.82rem 2rem', fontFamily: T.font, fontWeight: 700, fontSize: '0.88rem', cursor: guardando ? 'default' : 'pointer', opacity: guardando ? 0.7 : 1, transition: 'all .15s' }}>
                {guardando ? 'Guardando…' : editId ? 'Guardar cambios' : 'Crear turno'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  function turnoPopup() {
    if (!popupTurno) return null
    const t = popupTurno
    const col = ESTADO_TURNO_COLORS[t.estado] ?? ESTADO_TURNO_COLORS.PENDIENTE
    const iniciales = ((t.pacienteApellido || '')[0] || (t.pacienteNombre || t.nombrePacienteLibre || '')[0] || '?').toUpperCase()
    const PW = 292
    const vw = window.innerWidth, vh = window.innerHeight
    let left = popupPos.x + 16, top = popupPos.y - 16
    if (left + PW > vw - 16) left = popupPos.x - PW - 16
    if (top + 320 > vh - 16) top = vh - 336
    if (top < 8) top = 8
    function Row({ label, children }) {
      return (
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', minWidth: 50, paddingTop: 2 }}>{label}</span>
          <span style={{ fontFamily: T.font, fontSize: 13, color: T.black, wordBreak: 'break-word' }}>{children}</span>
        </div>
      )
    }
    return (
      <div onClick={cerrarPopup} style={{ position: 'fixed', inset: 0, zIndex: 300 }}>
        <div onClick={e => e.stopPropagation()} style={{
          position: 'fixed', left, top, width: PW,
          background: T.white, borderRadius: 16,
          boxShadow: '0 8px 32px rgba(0,0,0,0.18)', border: '1px solid #e8e8e4',
          padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.8rem',
        }}>
          {/* patient header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: T.black, color: T.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, fontFamily: T.font, flexShrink: 0 }}>
                {iniciales}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, color: T.black, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombrePaciente(t)}</div>
                <span style={{ display: 'inline-block', marginTop: 3, padding: '2px 8px', borderRadius: 100, fontSize: 12, fontWeight: 600, fontFamily: T.font, background: col.bg, color: col.text, border: `1px solid ${col.border}` }}>{t.estado}</span>
              </div>
            </div>
            <button onClick={cerrarPopup} style={{ width: 26, height: 26, background: '#f6f6f4', border: 'none', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem', color: '#6b6b6b', flexShrink: 0, lineHeight: 1 }}>×</button>
          </div>
          {/* details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <Row label="Hora">{formatHora(t.fechaHora)}{t.duracionMinutos ? ` · ${t.duracionMinutos} min` : ''}</Row>
            {t.consultorioNombre && <Row label="Lugar">{capitalizar(t.consultorioNombre)}</Row>}
            {t.motivo            && <Row label="Motivo">{t.motivo}</Row>}
          </div>
          {/* acciones: lo principal arriba (confirmar, recordar); editar y cancelar abajo, chicos */}
          {(t.estado === 'PENDIENTE' || puedeRecordar(t)) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', borderTop: '1px solid #f0f0ec', paddingTop: '0.85rem' }}>
              {t.estado === 'PENDIENTE' && (
                <button onClick={handleConfirmarDesdePopup} disabled={cancelando}
                  style={{ width: '100%', padding: '0.65rem 1rem', background: T.black, color: T.white, border: 'none', borderRadius: 8, fontFamily: T.font, fontWeight: 700, fontSize: 13, cursor: cancelando ? 'default' : 'pointer', opacity: cancelando ? 0.6 : 1 }}>
                  {cancelando ? 'Confirmando…' : '✓ Confirmar turno'}
                </button>
              )}
              <BtnRecordarWhatsApp turno={t} usuario={usuario} />
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f0f0ec', paddingTop: '0.7rem' }}>
            <button onClick={() => { cerrarPopup(); abrirEditar(t); cargarFormDeps() }}
              style={{ background: 'none', border: 'none', padding: '4px 0', fontFamily: T.font, fontWeight: 600, fontSize: 13, color: T.black, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
              Editar turno
            </button>
            <button onClick={handleCancelarDesdePopup} disabled={cancelando}
              style={{ background: 'none', border: 'none', padding: '4px 0', fontFamily: T.font, fontWeight: 600, fontSize: 13, color: '#c0392b', cursor: cancelando ? 'default' : 'pointer' }}>
              {cancelando ? 'Eliminando…' : t.estado === 'CANCELADO' ? 'Eliminar turno' : 'Cancelar turno'}
            </button>
          </div>
        </div>
      </div>
    )
  }
}

/* ─── helpers ────────────────────────────────────────────────── */
