import { useCallback, useEffect, useState } from 'react'
import { calcularEdad, capitalizar, fechaCorta, fmtFecha, relativeDias } from '../lib/format.js'
import { T } from '../lib/theme.js'
import { Btn, DatoClinico, ErrorMsg, FabAcciones, FechaInput, FieldLabel, Input, PageBar, PageTitle, useAlert, useConfirm } from '../components/ui.jsx'
import { DetallePaciente } from './DetallePaciente.jsx'
import { VistaEstudios } from './VistaEstudios.jsx'
import { VistaNuevaConsulta } from './VistaNuevaConsulta.jsx'
import { useIsMobile } from '../lib/hooks.js'
export function PacientePicker({ pacientes, value, onChange, placeholder = 'Buscar por nombre o DNI…' }) {
  const [query, setQuery] = useState('')
  const selec = pacientes.find(p => String(p.id) === String(value))
  const filtrados = query.length > 0
    ? pacientes.filter(p =>
        `${p.apellido} ${p.nombre} ${p.dni ?? ''}`.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : []
  return (
    <div style={{ position: 'relative' }}>
      <input
        value={query}
        onChange={e => { setQuery(e.target.value); onChange('') }}
        onBlur={() => setTimeout(() => setQuery(''), 150)}
        placeholder={selec ? `${capitalizar(selec.apellido)}, ${capitalizar(selec.nombre)}` : placeholder}
        style={{ width: '100%', padding: '13px 16px', border: '1px solid #e0e0dc', borderRadius: 10, fontFamily: T.font, fontSize: 15, color: T.black, outline: 'none', boxSizing: 'border-box', background: T.white }}
      />
      {filtrados.length > 0 && (
        <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, background: T.white, border: '1px solid #e0e0dc', borderRadius: 10, maxHeight: 220, overflowY: 'auto', zIndex: 50, boxShadow: '0 8px 24px rgba(0,0,0,0.1)' }}>
          {filtrados.map(p => (
            <div key={p.id}
              onMouseDown={() => { onChange(p.id); setQuery('') }}
              style={{ padding: '12px 16px', cursor: 'pointer', fontSize: 14, fontFamily: T.font, color: T.black, borderBottom: '1px solid #f0f0ec' }}
              onMouseEnter={e => e.currentTarget.style.background = T.gray2}
              onMouseLeave={e => e.currentTarget.style.background = T.white}
            >
              <span style={{ fontWeight: 600 }}>{capitalizar(p.apellido)}, {capitalizar(p.nombre)}</span>
              {p.dni && <span style={{ fontSize: 12, color: T.gray4, marginLeft: 8 }}>DNI {p.dni}</span>}
            </div>
          ))}
        </div>
      )}
      {query.length > 0 && filtrados.length === 0 && (
        <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, background: T.white, border: '1px solid #e0e0dc', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: T.gray4, fontFamily: T.font, zIndex: 50 }}>
          Sin resultados
        </div>
      )}
    </div>
  )
}

export const TIPO_PAGO = {
  PARTICULAR: 'Particular',
  OBRA_SOCIAL: 'Obra social',
  OTRO: 'Otro',
}

/* ─── VistaPacientes ─────────────────────────────────────────── */

export const VACÍO_FORM = { apellido: '', nombre: '', dni: '', fechaNac: '', telefono: '', email: '', direccion: '', obrasSociales: [], ocupacion: '', grupoSanguineo: '', alergias: '', medicaciones: '', antecedentes: '', antecedentesFamiliares: '', peso: '', altura: '' }

export function buildObrasSocialesBody(lista) {
  return (lista || [])
    .filter(o => o.obraSocialId)
    .map(o => ({
      obraSocialId: Number(o.obraSocialId),
      nroAfiliado:  o.nroAfiliado || null,
      plan:         o.plan || null,
      titular:      o.titular || null,
    }))
}

export const COLS_PAC = [{ label: 'Paciente', w: '2fr' }, { label: 'DNI', w: '1fr' }, { label: 'Teléfono', w: '1fr' }, { label: 'Obra social', w: '1.5fr' }, { label: 'Registrado', w: '1fr' }]

export function VistaNuevoPaciente({ apiFetch, onVolver, onCreado }) {
  const [form,      setForm]      = useState(VACÍO_FORM)
  const [guardando, setGuardando] = useState(false)
  const [err,       setErr]       = useState(null)

  async function handleCrear(e) {
    e.preventDefault()
    if (!form.apellido.trim() || !form.nombre.trim()) { setErr('Apellido y nombre son requeridos'); return }
    setErr(null); setGuardando(true)
    const body = { nombre: form.nombre, apellido: form.apellido, dni: form.dni || null, fechaNac: form.fechaNac || null, telefono: form.telefono || null, email: form.email || null, direccion: form.direccion || null, obrasSociales: buildObrasSocialesBody(form.obrasSociales), ocupacion: form.ocupacion || null, grupoSanguineo: form.grupoSanguineo || null, alergias: form.alergias || null, medicaciones: form.medicaciones || null, antecedentes: form.antecedentes || null, antecedentesFamiliares: form.antecedentesFamiliares || null, peso: form.peso ? Number(form.peso) : null, altura: form.altura ? Number(form.altura) : null }
    const res = await apiFetch('/pacientes', { method: 'POST', body: JSON.stringify(body) })
    if (!res) { setGuardando(false); return }
    if (res.ok) {
      const d = await res.json()
      onCreado?.(d.id)
    } else {
      const e = await res.json().catch(() => null)
      setErr(e?.error || 'Error al registrar')
      setGuardando(false)
    }
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
      {/* ── Header sticky ── */}
      <div style={{ flexShrink: 0, background: T.white, borderBottom: '1px solid #e0e0dc', padding: '1rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <button type="button" onClick={onVolver}
            style={{ width: 44, height: 44, border: '1px solid #e0e0dc', borderRadius: 12, background: T.white, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 18, color: T.gray4, fontFamily: T.font }}>
            ←
          </button>
          <span style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, color: T.black }}>Nuevo paciente</span>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button type="button" onClick={onVolver} disabled={guardando}
            style={{ background: 'transparent', border: 'none', color: T.gray4, fontSize: 14, fontWeight: 600, cursor: 'pointer', padding: '10px 16px', fontFamily: T.font }}>
            Cancelar
          </button>
          <button type="submit" form="form-nuevo-paciente" disabled={guardando}
            style={{ background: T.black, color: T.white, border: 'none', borderRadius: 100, padding: '12px 28px', fontWeight: 700, fontSize: 14, cursor: guardando ? 'default' : 'pointer', fontFamily: T.font }}>
            {guardando ? 'Guardando…' : 'Guardar paciente'}
          </button>
        </div>
      </div>

      {/* ── Form body ── */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <form id="form-nuevo-paciente" onSubmit={handleCrear} style={{ maxWidth: 760, margin: '0 auto', padding: '2rem' }}>
          <p style={{ fontFamily: T.mono, fontSize: 12, color: '#6b6b6b', marginBottom: '1.5rem' }}>
            <span style={{ color: '#d97742' }}>*</span> Campo obligatorio
          </p>
          <PacienteFormFields
            form={form}
            handleChange={e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))}
            setField={(name, val) => setForm(p => ({ ...p, [name]: val }))}
            apiFetch={apiFetch}
          />
          <ErrorMsg>{err}</ErrorMsg>
        </form>
      </div>
    </div>
  )
}

export function VistaEditarPaciente({ apiFetch, id, onVolver, onGuardado }) {
  const [form,      setForm]      = useState(VACÍO_FORM)
  const [cargando,  setCargando]  = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [err,       setErr]       = useState(null)

  useEffect(() => {
    setCargando(true)
    apiFetch(`/pacientes/${id}`).then(async res => {
      if (res?.ok) {
        const p = await res.json()
        setForm({
          nombre:               p.nombre        ?? '',
          apellido:             p.apellido      ?? '',
          dni:                  p.dni           ?? '',
          fechaNac:             p.fechaNac      ?? '',
          telefono:             p.telefono      ?? '',
          email:                p.email         ?? '',
          direccion:            p.direccion     ?? '',
          obrasSociales:        (p.obrasSociales ?? []).map(o => ({
            obraSocialId: o.obraSocialId,
            nombre:       o.nombre,
            nroAfiliado:  o.nroAfiliado ?? '',
            plan:         o.plan        ?? '',
            titular:      o.titular     ?? '',
          })),
          ocupacion:            p.ocupacion            ?? '',
          grupoSanguineo:       p.grupoSanguineo       ?? '',
          alergias:             p.alergias             ?? '',
          medicaciones:         p.medicaciones         ?? '',
          antecedentes:         p.antecedentes         ?? '',
          antecedentesFamiliares: p.antecedentesFamiliares ?? '',
          peso:                 p.peso   != null ? String(p.peso)   : '',
          altura:               p.altura != null ? String(p.altura) : '',
        })
      }
      setCargando(false)
    })
  }, [apiFetch, id])

  async function handleGuardar(e) {
    e.preventDefault()
    if (!form.apellido.trim() || !form.nombre.trim()) { setErr('Apellido y nombre son requeridos'); return }
    setErr(null); setGuardando(true)
    const body = { nombre: form.nombre, apellido: form.apellido, dni: form.dni || null, fechaNac: form.fechaNac || null, telefono: form.telefono || null, email: form.email || null, direccion: form.direccion || null, obrasSociales: buildObrasSocialesBody(form.obrasSociales), ocupacion: form.ocupacion || null, grupoSanguineo: form.grupoSanguineo || null, alergias: form.alergias || null, medicaciones: form.medicaciones || null, antecedentes: form.antecedentes || null, antecedentesFamiliares: form.antecedentesFamiliares || null, peso: form.peso ? Number(form.peso) : null, altura: form.altura ? Number(form.altura) : null }
    const res = await apiFetch(`/pacientes/${id}`, { method: 'PUT', body: JSON.stringify(body) })
    if (!res) { setGuardando(false); return }
    if (res.ok) {
      onGuardado?.()
    } else {
      const e = await res.json().catch(() => null)
      setErr(e?.error || 'Error al guardar')
      setGuardando(false)
    }
  }

  if (cargando) return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.mono, fontSize: 12, color: T.gray4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
      Cargando…
    </div>
  )

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
      {/* ── Header sticky ── */}
      <div style={{ flexShrink: 0, background: T.white, borderBottom: '1px solid #e0e0dc', padding: '1rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <button type="button" onClick={onVolver}
            style={{ width: 44, height: 44, border: '1px solid #e0e0dc', borderRadius: 12, background: T.white, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 18, color: T.gray4, fontFamily: T.font }}>
            ←
          </button>
          <span style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, color: T.black }}>Editar paciente</span>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button type="button" onClick={onVolver} disabled={guardando}
            style={{ background: 'transparent', border: 'none', color: T.gray4, fontSize: 14, fontWeight: 600, cursor: 'pointer', padding: '10px 16px', fontFamily: T.font }}>
            Cancelar
          </button>
          <button type="submit" form="form-editar-paciente" disabled={guardando}
            style={{ background: T.black, color: T.white, border: 'none', borderRadius: 100, padding: '12px 28px', fontWeight: 700, fontSize: 14, cursor: guardando ? 'default' : 'pointer', fontFamily: T.font }}>
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </div>

      {/* ── Form body ── */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <form id="form-editar-paciente" onSubmit={handleGuardar} style={{ maxWidth: 760, margin: '0 auto', padding: '2rem' }}>
          <p style={{ fontFamily: T.mono, fontSize: 12, color: '#6b6b6b', marginBottom: '1.5rem' }}>
            <span style={{ color: '#d97742' }}>*</span> Campo obligatorio
          </p>
          <PacienteFormFields
            form={form}
            handleChange={e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))}
            setField={(name, val) => setForm(p => ({ ...p, [name]: val }))}
            apiFetch={apiFetch}
          />
          <ErrorMsg>{err}</ErrorMsg>
        </form>
      </div>
    </div>
  )
}

export function VistaPacientes({ apiFetch, onIrAConsultorios, usuario, sinEstudios = false }) {
  const [sub,              setSub]              = useState('lista')
  const [pacienteId,       setPacienteId]       = useState(null)
  const [estudioIdAbierto, setEstudioIdAbierto] = useState(null)
  const [consultaActual,   setConsultaActual]   = useState(null)

  function abrirDetalle(id)             { setPacienteId(id); setSub('detalle') }
  function volver()                     { setSub('lista'); setPacienteId(null) }
  function volverADetalle()             { setSub('detalle') }
  function abrirNuevoEstudio()         { setEstudioIdAbierto(null); setSub('estudios') }
  function abrirEstudioExistente(id)   { setEstudioIdAbierto(id);   setSub('estudios') }
  function abrirNuevaConsulta()        { setConsultaActual(null);   setSub('nueva-consulta') }
  function abrirEditarConsulta(c)      { setConsultaActual(c);      setSub('nueva-consulta') }
  function abrirEditarPaciente()       { setSub('editar-paciente') }

  if (sub === 'lista')            return <ListaPacientes apiFetch={apiFetch} onDetalle={abrirDetalle} onNuevo={() => setSub('nuevo')} />
  if (sub === 'nuevo')            return <VistaNuevoPaciente apiFetch={apiFetch} onVolver={() => setSub('lista')} onCreado={abrirDetalle} />
  if (sub === 'detalle')          return <DetallePaciente apiFetch={apiFetch} id={pacienteId} sinEstudios={sinEstudios} onVolver={volver} onNuevoEstudio={abrirNuevoEstudio} onAbrirEstudio={abrirEstudioExistente} onIrAConsultorios={onIrAConsultorios} onIniciarConsulta={abrirNuevaConsulta} onEditarConsulta={abrirEditarConsulta} onEditarPaciente={abrirEditarPaciente} usuario={usuario} />
  if (sub === 'editar-paciente')  return <VistaEditarPaciente apiFetch={apiFetch} id={pacienteId} onVolver={volverADetalle} onGuardado={volverADetalle} />
  if (sub === 'estudios' && !sinEstudios) return <VistaEstudios apiFetch={apiFetch} pacienteIdInicial={pacienteId} estudioIdInicial={estudioIdAbierto} onVolver={volverADetalle} />
  if (sub === 'nueva-consulta')   return <VistaNuevaConsulta apiFetch={apiFetch} pacienteId={pacienteId} onVolver={volverADetalle} usuario={usuario} consulta={consultaActual} />
  return null
}

export function ListaPacientes({ apiFetch, onDetalle, onNuevo }) {
  const isMobile = useIsMobile()
  const [buscar,      setBuscar]      = useState('')
  const [pacientes,   setPacientes]   = useState([])
  const [meta,        setMeta]        = useState(null)
  const [cargando,    setCargando]    = useState(true)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [error,       setError]       = useState(null)

  const cargar = useCallback(async (q, page = 0) => {
    if (page === 0) { setCargando(true); setError(null) }
    else setCargandoMas(true)
    const params = new URLSearchParams({ size: 50, page, sort: 'apellido,asc' })
    if (q) params.set('buscar', q)
    const res = await apiFetch(`/pacientes?${params}`)
    if (res?.ok) {
      const data = await res.json()
      setPacientes(prev => page === 0 ? data.content : [...prev, ...data.content])
      setMeta({ last: data.last, number: data.number, totalElements: data.totalElements })
    } else {
      setError('Error al cargar pacientes')
    }
    if (page === 0) setCargando(false)
    else setCargandoMas(false)
  }, [apiFetch])

  useEffect(() => {
    const t = setTimeout(() => cargar(buscar, 0), buscar ? 350 : 0)
    return () => clearTimeout(t)
  }, [buscar, cargar])

  const msgVacio = buscar ? 'Sin resultados' : 'No hay pacientes registrados'

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
      <PageBar>
        <PageTitle>Pacientes</PageTitle>
        {!isMobile && <Btn onClick={onNuevo}>+ Nuevo paciente</Btn>}
      </PageBar>

      <div style={{ flex: 1, overflow: 'hidden', padding: isMobile ? '12px 16px 96px' : '8px 32px 24px', display: 'flex', flexDirection: 'column' }}>

        {/* ── Search + count ── */}
        <div style={{ padding: '4px 0 18px', display: 'flex', alignItems: 'center', gap: 20, flexShrink: 0 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', border: `1px solid ${T.gray1}`, height: 48, paddingLeft: 18, flex: 1, borderRadius: 12, background: T.white, boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <span style={{ fontSize: 15, color: T.gray3, marginRight: 10, lineHeight: 1 }}>⌕</span>
            <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar por nombre o DNI…"
              style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 14, fontFamily: T.font, color: T.black, letterSpacing: '0.01em', width: '100%', paddingRight: 16 }} />
          </div>
          {!isMobile && meta && <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{meta.totalElements} pacientes</span>}
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {cargando ? (
            <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
          ) : error ? (
            <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, color: T.red, fontFamily: T.font }}>{error}</div>
          ) : pacientes.length === 0 ? (
            <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>{msgVacio}</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {pacientes.map(p => <PacienteCard key={p.id} paciente={p} onClick={() => onDetalle(p.id)} onEliminar={() => cargar(buscar, 0)} apiFetch={apiFetch} />)}
            </div>
          )}
          {!cargando && !error && !meta?.last && pacientes.length > 0 && (
            <div style={{ padding: '16px 0', display: 'flex', justifyContent: 'center' }}>
              <Btn variant="outline" onClick={() => cargar(buscar, (meta?.number ?? 0) + 1)} disabled={cargandoMas}>
                {cargandoMas ? 'Cargando…' : `Cargar más`}
              </Btn>
            </div>
          )}
        </div>

      </div>

      {isMobile && (
        <FabAcciones acciones={[
          { label: 'Nuevo paciente', onClick: onNuevo, variant: 'primary' },
        ]} />
      )}
    </div>
  )
}

export function PacienteCard({ paciente: p, onClick, onEliminar, apiFetch }) {
  const isMobile = useIsMobile()
  const [hov, setHov] = useState(false)
  const { openConfirm, dialog } = useConfirm()
  const { openAlert, dialog: alertDialog } = useAlert()

  async function handleEliminar(e) {
    e.stopPropagation()
    if (!await openConfirm(`¿Eliminar a ${capitalizar(p.apellido)}, ${capitalizar(p.nombre)}?`)) return
    const res = await apiFetch(`/pacientes/${p.id}`, { method: 'DELETE' })
    if (res && res.ok) { onEliminar(); return }
    const err = await res?.json().catch(() => null)
    openAlert(err?.error || 'No se pudo eliminar el paciente.', { title: 'No se puede eliminar' })
  }

  const inicial = (s) => (s ?? '').trim().charAt(0).toUpperCase()
  const iniciales = `${inicial(p.apellido)}${inicial(p.nombre)}` || '—'
  const edad      = calcularEdad(p.fechaNac)
  const ultima    = relativeDias(p.ultimaVisita)
  const proximo   = fechaCorta(p.proximoTurno)
  const osNombre  = p.obrasSociales?.[0]?.obraSocialNombre
  const osExtra   = (p.obrasSociales?.length ?? 0) > 1 ? ` +${p.obrasSociales.length - 1}` : ''

  return (
    <>
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: '100%', boxSizing: 'border-box',
        background: T.white, borderRadius: 14,
        border: `1px solid ${hov ? T.gray3 : T.gray1}`,
        padding: isMobile ? '14px 16px' : '20px 24px',
        display: 'flex', alignItems: 'center', gap: isMobile ? 14 : 20,
        cursor: 'pointer', position: 'relative',
        transition: 'border-color 0.15s, box-shadow 0.15s',
        boxShadow: hov ? '0 4px 16px rgba(0,0,0,0.06)' : '0 1px 3px rgba(0,0,0,0.03)',
      }}
    >
      {/* Avatar */}
      <div style={{
        width: isMobile ? 44 : 52, height: isMobile ? 44 : 52, borderRadius: 12,
        background: T.black, color: T.white,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: T.font, fontSize: isMobile ? 15 : 17, fontWeight: 700,
        letterSpacing: '0.02em', flexShrink: 0,
      }}>
        {iniciales}
      </div>

      {/* Center: nombre + meta */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ fontFamily: T.font, fontSize: isMobile ? 15 : 17, fontWeight: 700, color: T.black, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {capitalizar(p.apellido)}, {capitalizar(p.nombre)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          {p.dni && (
            <span style={{ fontFamily: T.font, fontSize: 12.5, color: T.gray4, letterSpacing: '0.01em' }}>
              <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray3, letterSpacing: '0.08em', marginRight: 6 }}>DNI</span>
              <span style={{ fontFamily: T.mono, fontSize: 12, color: T.black, fontWeight: 500 }}>{p.dni}</span>
            </span>
          )}
          {edad != null && (
            <span style={{ fontFamily: T.font, fontSize: 12.5, color: T.gray4 }}>{edad} años</span>
          )}
        </div>
        {osNombre && (
          <div>
            <span style={{
              display: 'inline-block',
              fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase',
              color: T.gray5, background: T.gray2,
              borderRadius: 6, padding: '3px 8px',
            }}>
              {osNombre}{osExtra}
            </span>
          </div>
        )}
      </div>

      {/* Right: última visita + próximo turno */}
      {!isMobile && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, minWidth: 140, textAlign: 'right', marginRight: 12 }}>
          <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>
            Última visita
          </span>
          <span style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, color: T.black, letterSpacing: '-0.01em' }}>
            {ultima ?? '—'}
          </span>
          {proximo && (
            <span style={{ fontFamily: T.font, fontSize: 12, color: '#16a34a', fontWeight: 600, marginTop: 2 }}>
              Próximo turno: {proximo}
            </span>
          )}
        </div>
      )}

      {/* handleEliminar queda definido arriba por si en el futuro se agrega el botón. */}
      {!isMobile && (
        <div style={{ width: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontFamily: T.font, fontSize: 18, color: T.gray3 }}>→</span>
        </div>
      )}
    </div>
    {dialog}
    {alertDialog}
    </>
  )
}

export function FilaPaciente({ paciente: p, onClick, onEliminar, apiFetch, compact = false }) {
  const [hov,  setHov]  = useState(false)
  const [hovT, setHovT] = useState(false)
  const { openConfirm, dialog } = useConfirm()
  const { openAlert, dialog: alertDialog } = useAlert()

  async function handleEliminar(e) {
    e.stopPropagation()
    if (!await openConfirm(`¿Eliminar a ${capitalizar(p.apellido)}, ${capitalizar(p.nombre)}?`)) return
    const res = await apiFetch(`/pacientes/${p.id}`, { method: 'DELETE' })
    if (res && res.ok) { onEliminar(); return }
    const err = await res?.json().catch(() => null)
    openAlert(err?.error || 'No se pudo eliminar el paciente.', { title: 'No se puede eliminar' })
  }

  if (compact) {
    return (
      <div
        onClick={onClick}
        style={{ padding: '14px 16px', minHeight: 52, display: 'flex', alignItems: 'center', borderBottom: `1px solid ${T.gray2}`, cursor: 'pointer', background: T.white }}
      >
        <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 500, color: T.black, letterSpacing: '0.01em' }}>
          {capitalizar(p.apellido)}, {capitalizar(p.nombre)}
        </span>
      </div>
    )
  }

  return (
    <>
    <div
      onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.5fr 1fr 40px', padding: '0 24px', minHeight: 50, alignItems: 'center', borderBottom: `1px solid ${T.gray2}`, background: hov ? T.gray2 : T.white, cursor: 'pointer', transition: 'background 0.1s' }}
    >
      <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 500, color: T.black, letterSpacing: '0.02em' }}>{capitalizar(p.apellido)}, {capitalizar(p.nombre)}</span>
      <span style={{ fontFamily: T.font, fontSize: 13, color: T.gray4 }}>{p.dni || '—'}</span>
      <span style={{ fontFamily: T.font, fontSize: 13, color: T.gray4 }}>{p.telefono || '—'}</span>
      <span style={{ fontFamily: T.font, fontSize: 13, color: T.gray4 }}>{p.obrasSociales?.length > 0 ? `${p.obrasSociales[0].obraSocialNombre}${p.obrasSociales.length > 1 ? ` +${p.obrasSociales.length - 1}` : ''}` : '—'}</span>
      <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray3, letterSpacing: '0.04em' }}>{fmtFecha(p.dateCreated)}</span>
      <button onClick={handleEliminar} onMouseEnter={e => { e.stopPropagation(); setHovT(true) }} onMouseLeave={() => setHovT(false)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: hovT ? T.red : T.gray6, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'color 0.15s' }}>
        ✕
      </button>
    </div>
    {dialog}
    {alertDialog}
    </>
  )
}

/* ─── DetallePaciente ────────────────────────────────────────── */

export function ObraSocialSelector({ apiFetch, value, onChange }) {
  const [obras,       setObras]       = useState([])
  const [showNew,     setShowNew]     = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [guardando,   setGuardando]   = useState(false)
  const [err,         setErr]         = useState(null)

  useEffect(() => {
    apiFetch('/obras-sociales')
      .then(r => r?.ok ? r.json() : [])
      .then(data => Array.isArray(data) ? setObras(data) : [])
      .catch(() => {})
  }, [apiFetch])

  async function handleAgregarNueva(e) {
    e.preventDefault()
    if (!nuevoNombre.trim()) { setErr('El nombre es requerido'); return }
    setErr(null); setGuardando(true)
    const res = await apiFetch('/obras-sociales', { method: 'POST', body: JSON.stringify({ nombre: nuevoNombre.trim() }) })
    if (res?.ok) {
      const nueva = await res.json()
      setObras(prev => [...prev, nueva])
      onChange({ target: { name: 'obraSocialId', value: nueva.id } })
      setNuevoNombre('')
      setShowNew(false)
    } else {
      setErr('Error al crear la obra social')
    }
    setGuardando(false)
  }

  const selectStyle = {
    flex: 1, height: 36, padding: '0 10px',
    border: `1px solid ${T.gray1}`, outline: 'none',
    background: T.white, fontSize: 13, fontFamily: T.font, color: value ? T.black : T.gray5,
    borderRadius: 6, boxSizing: 'border-box', appearance: 'none', cursor: 'pointer',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        <select name="obraSocialId" value={value} onChange={onChange} style={selectStyle}>
          <option value="">Sin obra social</option>
          {obras.map(o => <option key={o.id} value={o.id}>{o.nombre}</option>)}
        </select>
        <button
          type="button"
          onClick={() => { setShowNew(v => !v); setErr(null); setNuevoNombre('') }}
          title="Nueva obra social"
          style={{
            width: 36, height: 36, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: showNew ? T.black : T.white,
            color: showNew ? T.white : T.gray4,
            border: `1px solid ${showNew ? T.black : T.gray1}`,
            cursor: 'pointer', fontSize: 20, lineHeight: 1,
            transition: 'all 0.15s',
          }}
        >+</button>
      </div>
      {showNew && (
        <div style={{ border: `1px solid ${T.gray1}`, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, background: T.gray2, borderRadius: 8 }}>
          <FieldLabel>Nueva obra social</FieldLabel>
          <div style={{ display: 'flex', gap: 6 }}>
            <Input
              value={nuevoNombre}
              onChange={e => setNuevoNombre(e.target.value)}
              placeholder="Nombre de la obra social"
              onKeyDown={e => e.key === 'Enter' && handleAgregarNueva(e)}
              style={{ flex: 1 }}
            />
            <Btn size="sm" onClick={handleAgregarNueva} disabled={guardando}>{guardando ? '…' : 'Agregar'}</Btn>
            <Btn size="sm" variant="ghost" type="button" onClick={() => { setShowNew(false); setNuevoNombre(''); setErr(null) }}>×</Btn>
          </div>
          {err && <ErrorMsg>{err}</ErrorMsg>}
        </div>
      )}
    </div>
  )
}

/* ─── DatoClinico (read-only field for clinical tab) ─────────── */

export function ObrasSocialesList({ obrasSociales }) {
  if (!obrasSociales || obrasSociales.length === 0) {
    return <DatoClinico label="Obra social" value={null} />
  }
  const principal = obrasSociales[0]
  const extras    = obrasSociales.length - 1
  const label = extras > 0
    ? `Obra social (principal · +${extras} más)`
    : 'Obra social'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <DatoClinico label={label} value={principal.obraSocialNombre} truncate />
      {(principal.nroAfiliado || principal.plan || principal.titular) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {principal.nroAfiliado && <DatoClinico label="Nro afiliado" value={principal.nroAfiliado} />}
          {principal.plan        && <DatoClinico label="Plan"         value={principal.plan} truncate />}
          {principal.titular     && <div style={{ gridColumn: '1 / -1' }}><DatoClinico label="Titular" value={principal.titular} truncate /></div>}
        </div>
      )}
    </div>
  )
}

/* ─── ObrasSocialesEditor (lista editable de OS del paciente) ── */

export function ObrasSocialesEditor({ apiFetch, lista, onChange }) {
  function update(idx, patch) {
    onChange(lista.map((o, i) => i === idx ? { ...o, ...patch } : o))
  }
  function agregar() {
    onChange([...lista, { obraSocialId: '', nroAfiliado: '', plan: '', titular: '' }])
  }
  function quitar(idx) {
    onChange(lista.filter((_, i) => i !== idx))
  }

  const osInp = { height: 'auto', padding: '13px 16px', borderRadius: 10, fontSize: 15, border: '1px solid #e0e0dc' }
  const osLbl = { display: 'block', fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555', marginBottom: 7 }
  const osFld = { marginBottom: '1rem' }

  const BtnAdd = () => (
    <button type="button" onClick={agregar}
      style={{ width: '100%', padding: '0.85rem', border: '1.5px dashed #d0d0cc', borderRadius: 12, background: T.white, fontFamily: T.font, fontSize: 14, fontWeight: 600, color: T.gray4, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      + Agregar otra obra social
    </button>
  )

  if (lista.length === 0) {
    return <BtnAdd />
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {lista.map((os, idx) => (
        <div key={idx} style={{ background: '#fafafa', border: '1px solid #e0e0dc', borderRadius: 12, padding: '1.25rem', position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
            <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: idx === 0 ? T.black : T.gray4, fontWeight: idx === 0 ? 600 : 400 }}>
              {idx === 0 ? 'Principal' : `Obra social ${idx + 1}`}
            </span>
            <button type="button" onClick={() => quitar(idx)} title="Quitar"
              style={{ width: 28, height: 28, border: 'none', background: 'transparent', color: '#6b6b6b', cursor: 'pointer', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontFamily: T.font }}>
              ✕
            </button>
          </div>
          <div style={osFld}>
            <label style={osLbl}>Obra social / Prepaga <span style={{ color: '#d97742' }}>*</span></label>
            <ObraSocialSelector apiFetch={apiFetch} value={os.obraSocialId}
              onChange={e => update(idx, { obraSocialId: e.target.value })} />
          </div>
          <div style={osFld}>
            <label style={osLbl}>Nro. de afiliado</label>
            <Input value={os.nroAfiliado} onChange={e => update(idx, { nroAfiliado: e.target.value })} style={osInp} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.1rem' }}>
            <div>
              <label style={osLbl}>Plan</label>
              <Input value={os.plan} onChange={e => update(idx, { plan: e.target.value })} style={osInp} />
            </div>
            <div>
              <label style={osLbl}>Titular</label>
              <Input value={os.titular} onChange={e => update(idx, { titular: e.target.value })} style={osInp} />
            </div>
          </div>
        </div>
      ))}
      {lista.length < 2 && <BtnAdd />}
    </div>
  )
}

/* ─── PacienteFormFields (shared form sections) ──────────────── */

export function PacienteFormFields({ form, handleChange, setField, apiFetch }) {
  const fCard  = { background: T.white, border: '1px solid #e0e0dc', borderRadius: 16, padding: '1.75rem', marginBottom: '1.25rem' }
  const fCLbl  = { fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', marginBottom: '1.5rem', display: 'block' }
  const fLbl   = { display: 'block', fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555', marginBottom: 7 }
  const fFld   = { marginBottom: '1.1rem' }
  const fRow2  = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.1rem', marginBottom: '1.1rem' }
  const fRow3  = { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.1rem', marginBottom: '1.1rem' }
  const fInp   = { height: 'auto', padding: '13px 16px', borderRadius: 10, fontSize: 15, border: '1px solid #e0e0dc' }
  const fHint  = { fontFamily: T.font, fontSize: 12, color: '#6b6b6b', marginTop: 6 }
  const fAlert = { fontFamily: T.font, fontSize: 12, color: '#e05a4a', fontWeight: 600, marginTop: 6 }

  return (
    <>
      {/* ── Datos personales ── */}
      <div style={fCard}>
        <span style={fCLbl}>Datos personales</span>
        <div style={fRow2}>
          <div>
            <label style={fLbl}>Nombre <span style={{ color: '#d97742' }}>*</span></label>
            <Input required name="nombre" value={form.nombre} onChange={handleChange} style={fInp} placeholder="Juan" />
          </div>
          <div>
            <label style={fLbl}>Apellido <span style={{ color: '#d97742' }}>*</span></label>
            <Input required name="apellido" value={form.apellido} onChange={handleChange} style={fInp} placeholder="López" />
          </div>
        </div>
        <div style={fRow2}>
          <div>
            <label style={fLbl}>DNI</label>
            <Input name="dni" value={form.dni} onChange={handleChange} style={fInp} placeholder="35.123.456" />
          </div>
          <div>
            <label style={fLbl}>Fecha de nacimiento</label>
            <FechaInput name="fechaNac" value={form.fechaNac} onChange={handleChange} style={fInp} max={new Date().toISOString().slice(0, 10)} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.1rem' }}>
          <div>
            <label style={fLbl}>Ocupación</label>
            <Input name="ocupacion" value={form.ocupacion} onChange={handleChange} style={fInp} placeholder="Técnico en programación" />
          </div>
          <div />
        </div>
      </div>

      {/* ── Contacto ── */}
      <div style={fCard}>
        <span style={fCLbl}>Contacto</span>
        <div style={fRow2}>
          <div style={fFld}>
            <label style={fLbl}>Teléfono / WhatsApp</label>
            <Input name="telefono" value={form.telefono} onChange={handleChange} style={fInp} placeholder="0351 704-4827" />
            <p style={fHint}>Se usa para recordatorios de turno</p>
          </div>
          <div style={fFld}>
            <label style={fLbl}>Email</label>
            <Input type="email" name="email" value={form.email} onChange={handleChange} style={fInp} placeholder="juan@email.com" />
          </div>
        </div>
        <div>
          <label style={fLbl}>Dirección</label>
          <Input name="direccion" value={form.direccion} onChange={handleChange} style={fInp} placeholder="Martín Coronado 2668" />
        </div>
      </div>

      {/* ── Cobertura médica ── */}
      <div style={fCard}>
        <span style={fCLbl}>Cobertura médica</span>
        <ObrasSocialesEditor
          apiFetch={apiFetch}
          lista={form.obrasSociales || []}
          onChange={(nueva) => setField('obrasSociales', nueva)}
        />
      </div>

      {/* ── Datos clínicos ── */}
      <div style={fCard}>
        <span style={fCLbl}>Datos clínicos</span>
        <div style={{ background: '#fafafa', border: '1px solid #f0f0ec', borderRadius: 10, padding: '0.85rem 1.1rem', fontSize: 12, color: '#6b6b6b', lineHeight: 1.55, marginBottom: '1.25rem', display: 'flex', alignItems: 'flex-start', gap: 8, fontFamily: T.font }}>
          <span style={{ color: '#d97742', flexShrink: 0 }}>⚠</span>
          <span>Alergias y medicaciones aparecen <strong>destacadas en cada consulta</strong>. Completalas ahora para no olvidarlas.</span>
        </div>
        <div style={fRow3}>
          <div>
            <label style={fLbl}>Grupo sanguíneo</label>
            <Input name="grupoSanguineo" value={form.grupoSanguineo} onChange={handleChange} style={fInp} placeholder="Ej: A+" />
          </div>
          <div>
            <label style={fLbl}>Peso (kg)</label>
            <Input type="number" step="0.1" min="0" name="peso" value={form.peso} onChange={handleChange} style={fInp} placeholder="80" />
          </div>
          <div>
            <label style={fLbl}>Altura (cm)</label>
            <Input type="number" min="0" name="altura" value={form.altura} onChange={handleChange} style={fInp} placeholder="175" />
          </div>
        </div>
        <div style={fFld}>
          <label style={fLbl}>Alergias</label>
          <Input name="alergias" value={form.alergias} onChange={handleChange} style={fInp} placeholder="Ej: Penicilina, ibuprofeno..." />
          <p style={fAlert}>⚠ Esta información se mostrará como alerta en cada consulta</p>
        </div>
        <div style={fFld}>
          <label style={fLbl}>Medicaciones actuales</label>
          <Input name="medicaciones" value={form.medicaciones} onChange={handleChange} style={fInp} placeholder="Ej: Escitalopram 10mg" />
        </div>
        <div style={fFld}>
          <label style={fLbl}>Antecedentes personales</label>
          <Input name="antecedentes" value={form.antecedentes} onChange={handleChange} style={fInp} placeholder="Cirugías, enfermedades crónicas..." />
        </div>
        <div>
          <label style={fLbl}>Antecedentes familiares</label>
          <Input name="antecedentesFamiliares" value={form.antecedentesFamiliares} onChange={handleChange} style={fInp} placeholder="Enfermedades hereditarias relevantes..." />
        </div>
      </div>
    </>
  )
}
