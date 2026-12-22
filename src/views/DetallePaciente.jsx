import { capitalizar, fechaCorta, fmtFecha, fmtFechaHora, fmtMonto, hoyISO } from '../lib/format.js'
import { useIsMobile } from '../lib/hooks.js'
import { useCallback, useContext, useEffect, useState } from 'react'
import { DemoContext } from '../demo/DemoContext.js'
import { AlertaAlergias, BackBtn, Btn, Cargando, DatoClinico, ErrorScreen, FabAcciones, SeccionLabel, SidePanel, SummaryRow, useAlert, useConfirm } from '../components/ui.jsx'
import { T } from '../lib/theme.js'
import { EstudioCard, IcoDescarga } from './VistaEstudios.jsx'
import { Odontograma } from '../components/Odontograma.jsx'
import { ObrasSocialesList, TIPO_PAGO } from './VistaPacientes.jsx'
export const VACÍO_CO_DET = { consultorioId: '', fecha: hoyISO(), descripcion: '', monto: '', tipoPago: 'PARTICULAR' }

/** sinEstudios: plan Inicial — sin el módulo Estudios (editor de radiografías). */
export function DetallePaciente({ apiFetch, id, sinEstudios = false, onVolver, onNuevoEstudio, onAbrirEstudio, onIrAConsultorios, onIniciarConsulta, onEditarConsulta, onEditarPaciente, usuario }) {
  const isMobile = useIsMobile()
  const demoMode = useContext(DemoContext)
  const [paciente,        setPaciente]        = useState(null)
  const [cargando,        setCargando]        = useState(true)
  const [error,           setError]           = useState(null)
  const [consultas,       setConsultas]       = useState([])
  const [cargandoCO,      setCargandoCO]      = useState(true)
  const { openConfirm, dialog }               = useConfirm()
  const { openAlert, dialog: alertDialog }    = useAlert()
  const [descargandoHC,   setDescargandoHC]   = useState(false)

  // Historia clínica completa en PDF (copia para el paciente, Ley 26.529). La genera el back.
  async function handleDescargarHC() {
    setDescargandoHC(true)
    try {
      const res = await apiFetch(`/pacientes/${id}/historia-clinica/pdf`)
      if (!res?.ok) {
        const err = await res?.json().catch(() => null)
        openAlert(err?.error || 'No se pudo generar la historia clínica.', { title: 'No se pudo descargar' })
        return
      }
      const slug = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      const url = URL.createObjectURL(await res.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = `historia-clinica-${slug(paciente?.apellido)}-${slug(paciente?.nombre)}.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } finally {
      setDescargandoHC(false)
    }
  }

  // Botón compacto "⬇ Historia clínica": arriba a la derecha del nombre (desktop) y en el panel de
  // datos (mobile). No va en el pie de la ficha: en la columna angosta se encimaba con "Editar".
  // Registro de accesos: link discreto en el pie de la ficha (como "Editada" en las consultas).
  const [verAccesos, setVerAccesos] = useState(false)
  const linkAccesos = (
    <button type="button" onClick={() => setVerAccesos(true)}
      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', letterSpacing: 'inherit', textTransform: 'inherit', color: T.gray4, textDecoration: 'underline', textUnderlineOffset: 3 }}>
      Registro de accesos
    </button>
  )

  const btnHistoriaClinica = (
    <button type="button" onClick={handleDescargarHC} disabled={descargandoHC} title="Descargar la historia clínica completa en PDF"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, padding: '7px 12px', borderRadius: 100,
        border: `1px solid ${T.gray1}`, background: T.white, color: T.black, cursor: descargandoHC ? 'default' : 'pointer',
        fontFamily: T.font, fontSize: 12, fontWeight: 600, opacity: descargandoHC ? 0.6 : 1, whiteSpace: 'nowrap' }}
      onMouseEnter={e => { if (!descargandoHC) e.currentTarget.style.borderColor = T.black }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = T.gray1 }}>
      <IcoDescarga size={14} />
      {descargandoHC ? 'Generando…' : 'Historia clínica'}
    </button>
  )
  const [estudiosList,    setEstudiosList]    = useState([])
  const [cargandoAnal,    setCargandoAnal]    = useState(true)
  const [tab,             setTab]             = useState('historia')
  const [datosOpen,       setDatosOpen]       = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true); setError(null)
    const res = await apiFetch(`/pacientes/${id}`)
    if (!res) return
    if (res.ok) setPaciente(await res.json())
    else setError('No se pudo cargar el paciente')
    setCargando(false)
  }, [apiFetch, id])

  const cargarConsultas = useCallback(async () => {
    setCargandoCO(true)
    const res = await apiFetch(`/consultas/paciente/${id}`)
    if (res?.ok) setConsultas(await res.json())
    setCargandoCO(false)
  }, [apiFetch, id])

  const cargarEstudiosPaciente = useCallback(async () => {
    if (sinEstudios) { setEstudiosList([]); setCargandoAnal(false); return }
    setCargandoAnal(true)
    const res = await apiFetch(`/estudios/paciente/${id}`)
    if (res?.ok) setEstudiosList(await res.json())
    setCargandoAnal(false)
  }, [apiFetch, id, sinEstudios])

  async function handleEliminarEstudio(estudioId) {
    if (!await openConfirm('¿Eliminar este estudio?')) return
    await apiFetch(`/estudios/${estudioId}`, { method: 'DELETE' })
    cargarEstudiosPaciente()
  }

  useEffect(() => { cargar() }, [cargar])
  useEffect(() => { cargarConsultas() }, [cargarConsultas])
  useEffect(() => { cargarEstudiosPaciente() }, [cargarEstudiosPaciente])

  if (cargando) return <Cargando />
  if (error)    return <ErrorScreen msg={error} onVolver={onVolver} />

  const p = paciente

  const edad = p.fechaNac ? (() => {
    const today = new Date(), nac = new Date(p.fechaNac)
    let e = today.getFullYear() - nac.getFullYear()
    if (today.getMonth() < nac.getMonth() || (today.getMonth() === nac.getMonth() && today.getDate() < nac.getDate())) e--
    return e
  })() : null

  const esOdontologo = usuario?.especialidadNombre?.toLowerCase().includes('odontolog')

  // ── Mobile: hero + tabs scrolleables + contenido del tab ───────────
  if (isMobile) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
        {/* top bar minimal */}
        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', padding: '10px 14px', borderBottom: `1px solid ${T.gray1}`, background: T.white }}>
          <BackBtn onClick={onVolver} />
        </div>

        {/* hero compacto */}
        <div style={{ flexShrink: 0, padding: '14px 16px', borderBottom: `1px solid ${T.gray1}`, background: T.white, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: T.black, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, color: T.white, textTransform: 'uppercase' }}>{p.nombre?.[0]}{p.apellido?.[0]}</span>
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {capitalizar(p.apellido)}, {capitalizar(p.nombre)}
            </div>
            <div style={{ fontFamily: T.font, fontSize: 12, color: T.gray5, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {edad != null && `${edad} años`}
              {edad != null && p.obrasSociales?.length > 0 && ' · '}
              {p.obrasSociales?.length > 0 && (p.obrasSociales[0].obraSocialNombre + (p.obrasSociales.length > 1 ? ` +${p.obrasSociales.length - 1}` : ''))}
            </div>
            <AlertaAlergias alergias={p.alergias} style={{ marginTop: 6 }} />
          </div>
          <Btn size="sm" variant="outline" onClick={() => setDatosOpen(true)}>Ver datos</Btn>
        </div>

        {/* tabs scrolleables */}
        <div style={{ flexShrink: 0, display: 'flex', overflowX: 'auto', borderBottom: `1px solid ${T.gray1}`, background: T.white, scrollbarWidth: 'none' }}>
          <style>{`div[data-tabs-mobile]::-webkit-scrollbar { display: none; }`}</style>
          <div data-tabs-mobile style={{ display: 'flex' }}>
            {[
              { key: 'historia',    label: 'Historia', count: !cargandoCO ? consultas.filter(c => !c.anulada).length : null },
              esOdontologo && { key: 'odontograma', label: 'Odontograma' },
              !sinEstudios && { key: 'estudios',    label: 'Estudios', count: !cargandoAnal ? estudiosList.length : null },
            ].filter(Boolean).map(({ key, label, count }) => (
              <button key={key} onClick={() => setTab(key)} style={{ padding: '12px 16px', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', border: 'none', borderBottom: tab === key ? `2px solid ${T.black}` : '2px solid transparent', background: 'none', color: tab === key ? T.black : T.gray5, cursor: 'pointer', fontFamily: T.font, fontWeight: tab === key ? 500 : 400, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}>
                {label}
                {count != null && <span style={{ fontSize: 12, color: tab === key ? T.gray4 : T.gray5 }}>({count})</span>}
              </button>
            ))}
          </div>
        </div>

        {/* contenido del tab */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {tab === 'historia' && (
            <div style={{ padding: '16px', paddingBottom: 96 }}>
              <HistoriaClinica consultas={consultas} cargando={cargandoCO} apiFetch={apiFetch} onRefresh={cargarConsultas} onEditarConsulta={onEditarConsulta} />
            </div>
          )}
          {tab === 'odontograma' && (
            <div style={{ padding: '16px', paddingBottom: 96 }}>
              {demoMode && (
                <div style={{ marginBottom: 16, padding: '10px 14px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, fontFamily: T.font, fontSize: 12.5, lineHeight: 1.55, color: '#1e40af' }}>
                  <strong style={{ fontWeight: 700 }}>ℹ Solo visible para odontología.</strong> Esta pantalla se activa automáticamente cuando la especialidad configurada es odontología. En el demo la mostramos siempre.
                </div>
              )}
              <Odontograma apiFetch={apiFetch} pacienteId={id} />
            </div>
          )}
          {tab === 'estudios' && (
            <div style={{ padding: '16px', paddingBottom: 96 }}>
              {cargandoAnal ? (
                <span style={{ fontSize: 12, color: T.gray5, fontFamily: T.font, display: 'block', padding: 16 }}>Cargando…</span>
              ) : estudiosList.length === 0 ? (
                <span style={{ fontSize: 12, color: T.gray5, fontFamily: T.font, letterSpacing: '0.04em', display: 'block', padding: 16 }}>Sin estudios registrados</span>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {estudiosList.map(a => (
                    <EstudioCard key={a.id} a={a} onAbrir={() => onAbrirEstudio(a.id)} onEliminar={() => handleEliminarEstudio(a.id)} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <SidePanel open={datosOpen} onClose={() => setDatosOpen(false)} title="Datos del paciente" width={480}
          footer={<>
            {btnHistoriaClinica}
            <Btn variant="outline" onClick={() => { setDatosOpen(false); onEditarPaciente?.() }}>Editar paciente</Btn>
          </>}
        >
          <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, padding: 16 }}>
              <span style={{ fontSize: 12, fontFamily: T.mono, textTransform: 'uppercase', letterSpacing: '0.08em', color: T.gray5, display: 'block', marginBottom: 12 }}>Datos personales</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <DatoClinico label="DNI"          value={p.dni} />
                <DatoClinico label="Nacimiento"   value={p.fechaNac ? fmtFecha(p.fechaNac) : null} />
                <DatoClinico label="Teléfono"     value={p.telefono} />
                <DatoClinico label="Email"        value={p.email} truncate />
                <DatoClinico label="Dirección"    value={p.direccion} truncate />
                <ObrasSocialesList obrasSociales={p.obrasSociales} />
              </div>
            </div>
            <div style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, padding: 16 }}>
              <span style={{ fontSize: 12, fontFamily: T.mono, textTransform: 'uppercase', letterSpacing: '0.08em', color: T.gray5, display: 'block', marginBottom: 12 }}>Datos clínicos</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <DatoClinico label="Grupo sanguíneo" value={p.grupoSanguineo} />
                <div style={{ display: 'flex', gap: 24 }}>
                  <DatoClinico label="Peso"   value={p.peso   != null ? `${p.peso} kg`   : null} />
                  <DatoClinico label="Altura" value={p.altura != null ? `${p.altura} cm` : null} />
                </div>
                <DatoClinico label="Alergias"                value={p.alergias}               truncate warning />
                <DatoClinico label="Medicaciones"            value={p.medicaciones}           truncate />
                <DatoClinico label="Antecedentes personales" value={p.antecedentes}           truncate />
                <DatoClinico label="Antecedentes familiares" value={p.antecedentesFamiliares} truncate />
              </div>
            </div>
            <span style={{ fontSize: 12, fontFamily: T.mono, textTransform: 'uppercase', letterSpacing: '0.08em', color: T.gray5, textAlign: 'center' }}>
              Reg. {fmtFecha(p.dateCreated)} · {linkAccesos}
            </span>
          </div>
        </SidePanel>

        {dialog}
        {alertDialog}
        {verAccesos && <RegistroAccesosPanel pacienteId={id} apiFetch={apiFetch} onCerrar={() => setVerAccesos(false)} />}

        {!datosOpen && (
          <FabAcciones acciones={[
            { label: 'Iniciar consulta', onClick: onIniciarConsulta, variant: 'primary' },
          ]} />
        )}
      </div>
    )
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* ── top bar ── */}
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 24px', borderBottom: `1px solid ${T.gray1}`, background: T.white }}>
        <BackBtn onClick={onVolver} />
        <div style={{ display: 'flex', gap: 8 }}>
          {!sinEstudios && <Btn variant="outline" onClick={onNuevoEstudio}>+ Nuevo estudio</Btn>}
          <Btn onClick={onIniciarConsulta}>Iniciar consulta</Btn>
        </div>
      </div>

      {/* ── two-column body ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* ── left: patient sidebar ── */}
        <div style={{ width: 420, flexShrink: 0, overflow: 'hidden', background: T.gray2, padding: '20px 16px 20px 20px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, display: 'flex', flexDirection: 'column', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', overflow: 'hidden', height: '100%' }}>

          {/* avatar + nombre (horizontal) */}
          <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: `1px solid ${T.gray1}`, flexShrink: 0 }}>
            <div style={{ width: 52, height: 52, borderRadius: 14, background: T.black, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ fontFamily: T.font, fontSize: 17, fontWeight: 700, color: T.white, textTransform: 'uppercase' }}>
                {p.nombre?.[0]}{p.apellido?.[0]}
              </span>
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, color: T.black, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {capitalizar(p.apellido)}, {capitalizar(p.nombre)}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                {edad != null && <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray5 }}>{edad} años</span>}
                {edad != null && p.ocupacion && <span style={{ color: T.gray3, fontSize: 12 }}>·</span>}
                {p.ocupacion && <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray5, fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.ocupacion}</span>}
              </div>
            </div>
            {btnHistoriaClinica}
          </div>
          {p.alergias?.trim() && (
            <div style={{ padding: '10px 20px', borderBottom: `1px solid ${T.gray1}`, flexShrink: 0 }}>
              <AlertaAlergias alergias={p.alergias} completo style={{ display: 'flex', alignItems: 'flex-start', padding: '7px 11px' }} />
            </div>
          )}

          {/* clinical summary */}
          {(() => {
            const pendientes = consultas.filter(c => c.estadoIngreso === 'PENDIENTE')
            const saldo = pendientes.reduce((s, c) => s + Number(c.monto ?? 0), 0)
            return (
              <div style={{ padding: '12px 20px', borderBottom: `1px solid ${T.gray1}`, display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0, background: T.gray2 }}>
                {saldo > 0 && (
                  <SummaryRow icon="$" iconBg="#fff8f0" iconColor="#d97742" label="Saldo pendiente"
                    value={`$${Number(saldo).toLocaleString('es-AR')} en ${pendientes.length} consulta${pendientes.length !== 1 ? 's' : ''}`} />
                )}
                <SummaryRow icon="→" iconBg="#f0f9f4" iconColor="#22a565" label="Próximo turno"
                  value={p.proximoTurno ? fechaCorta(p.proximoTurno) : 'Sin turnos agendados'} />
              </div>
            )
          })()}

          {/* scroll area con secciones de datos */}
          <div style={{ flex: 1, overflowY: 'auto' }}>

            {/* datos clínicos */}
            <div style={{ padding: '14px 20px', borderBottom: `1px solid ${T.gray1}` }}>
              <SeccionLabel>Datos clínicos</SeccionLabel>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px' }}>
                <DatoClinico label="Grupo sanguíneo" value={p.grupoSanguineo} />
                <div style={{ display: 'flex', gap: 20 }}>
                  <DatoClinico label="Peso"   value={p.peso   != null ? `${p.peso} kg`   : null} />
                  <DatoClinico label="Altura" value={p.altura != null ? `${p.altura} cm` : null} />
                </div>
                <div style={{ gridColumn: '1 / -1' }}><DatoClinico label="Alergias"               value={p.alergias}               truncate warning /></div>
                <div style={{ gridColumn: '1 / -1' }}><DatoClinico label="Medicaciones"            value={p.medicaciones}            truncate /></div>
                <div style={{ gridColumn: '1 / -1' }}><DatoClinico label="Antecedentes personales" value={p.antecedentes}            truncate /></div>
                <div style={{ gridColumn: '1 / -1' }}><DatoClinico label="Antecedentes familiares" value={p.antecedentesFamiliares}  truncate /></div>
              </div>
            </div>

            {/* cobertura */}
            <div style={{ padding: '14px 20px', borderBottom: `1px solid ${T.gray1}` }}>
              <SeccionLabel>Cobertura</SeccionLabel>
              <ObrasSocialesList obrasSociales={p.obrasSociales} />
            </div>

            {/* datos personales */}
            <div style={{ padding: '14px 20px' }}>
              <SeccionLabel>Datos personales</SeccionLabel>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px' }}>
                <DatoClinico label="DNI"          value={p.dni} />
                <DatoClinico label="Nacimiento"   value={p.fechaNac ? fmtFecha(p.fechaNac) : null} />
                <DatoClinico label="Teléfono"     value={p.telefono} />
                <DatoClinico label="Email"        value={p.email} truncate />
                <div style={{ gridColumn: '1 / -1' }}><DatoClinico label="Dirección" value={p.direccion} truncate /></div>
              </div>
            </div>

          </div>

          {/* footer */}
          <div style={{ padding: '12px 20px', borderTop: `1px solid ${T.gray1}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <span style={{ fontSize: 12, fontFamily: T.mono, textTransform: 'uppercase', letterSpacing: '0.08em', color: T.gray5 }}>
              Reg. {fmtFecha(p.dateCreated)} · {linkAccesos}
            </span>
            <Btn variant="outline" size="sm" onClick={() => onEditarPaciente?.()}>Editar paciente</Btn>
          </div>

        </div>
        </div>

        {/* ── right: tabs + content (card) ── */}
        <div style={{ flex: 1, overflow: 'hidden', background: T.gray2, padding: '20px 20px 20px 16px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>

            {/* tabs */}
            <div style={{ display: 'flex', borderBottom: `1px solid ${T.gray1}`, flexShrink: 0, padding: '0 24px' }}>
              {[
                { key: 'historia',    label: 'Historia clínica', count: !cargandoCO ? consultas.filter(c => !c.anulada).length : null },
                usuario?.especialidadNombre?.toLowerCase().includes('odontolog') && { key: 'odontograma', label: 'Odontograma', count: null },
                !sinEstudios && { key: 'estudios',    label: 'Estudios',         count: !cargandoAnal ? estudiosList.length : null },
              ].filter(Boolean).map(({ key, label, count }) => (
                <button key={key} onClick={() => setTab(key)} style={{ padding: '16px 0', marginRight: 28, fontSize: 14, fontWeight: 600, border: 'none', borderBottom: tab === key ? `2px solid ${T.black}` : '2px solid transparent', background: 'none', color: tab === key ? T.black : T.gray3, cursor: 'pointer', fontFamily: T.font, marginBottom: -1, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {label}
                  {count != null && <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray5 }}>{count}</span>}
                </button>
              ))}
            </div>

            {/* tab content */}
            <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {tab === 'historia' && (
                <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px 32px' }}>
                  <HistoriaClinica consultas={consultas} cargando={cargandoCO} apiFetch={apiFetch} onRefresh={cargarConsultas} onEditarConsulta={onEditarConsulta} />
                </div>
              )}
              {tab === 'odontograma' && (
                <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
                  {demoMode && (
                <div style={{ marginBottom: 16, padding: '10px 14px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, fontFamily: T.font, fontSize: 12.5, lineHeight: 1.55, color: '#1e40af' }}>
                  <strong style={{ fontWeight: 700 }}>ℹ Solo visible para odontología.</strong> Esta pantalla se activa automáticamente cuando la especialidad configurada es odontología. En el demo la mostramos siempre.
                </div>
              )}
              <Odontograma apiFetch={apiFetch} pacienteId={id} />
                </div>
              )}
              {tab === 'estudios' && (
                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
                  {cargandoAnal ? (
                    <span style={{ fontSize: 12, color: T.gray5, fontFamily: T.font }}>Cargando…</span>
                  ) : estudiosList.length === 0 ? (
                    <span style={{ fontSize: 12, color: T.gray5, fontFamily: T.font, letterSpacing: '0.04em' }}>Sin estudios registrados</span>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {estudiosList.map(a => (
                        <EstudioCard key={a.id} a={a} onAbrir={() => onAbrirEstudio(a.id)} onEliminar={() => handleEliminarEstudio(a.id)} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
        </div>

      </div>

      {dialog}
      {alertDialog}
      {verAccesos && <RegistroAccesosPanel pacienteId={id} apiFetch={apiFetch} onCerrar={() => setVerAccesos(false)} />}
    </div>
  )
}

export function HistoriaClinica({ consultas, cargando, apiFetch, onRefresh, onEditarConsulta }) {
  const [orden, setOrden] = useState('reciente')
  // Las anuladas se ocultan por defecto; si hay alguna aparece "Ver anuladas (N)".
  const [verAnuladas, setVerAnuladas] = useState(false)

  if (cargando) return (
    <div style={{ padding: '20px 0', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
  )
  if (consultas.length === 0) return (
    <div style={{ padding: '20px 0', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Sin consultas registradas</div>
  )

  const fmtTipo  = t => TIPO_PAGO[t] ?? t

  const getFechaSort = c => {
    if (c.fecha) {
      const [y, mo, d] = c.fecha.split('-').map(Number)
      return new Date(y, mo - 1, d)
    }
    return new Date(c.dateCreated || 0)
  }

  const cantAnuladas = consultas.filter(c => c.anulada).length
  const visibles = verAnuladas ? consultas : consultas.filter(c => !c.anulada)

  const sorted = [...visibles].sort((a, b) =>
    orden === 'reciente' ? getFechaSort(b) - getFechaSort(a) : getFechaSort(a) - getFechaSort(b)
  )

  // Agrupar por mes/año
  const grupos = []
  let currentKey = null
  for (const c of sorted) {
    const d = getFechaSort(c)
    const key = d.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
    if (key !== currentKey) { grupos.push({ key, items: [] }); currentKey = key }
    grupos[grupos.length - 1].items.push(c)
  }

  return (
    <div>
      {/* Toolbar ordenar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Ordenar por</div>
          {cantAnuladas > 0 && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: T.gray4, fontFamily: T.font, cursor: 'pointer' }}>
              <input type="checkbox" checked={verAnuladas} onChange={e => setVerAnuladas(e.target.checked)} />
              Ver anuladas ({cantAnuladas})
            </label>
          )}
        </div>
        <div style={{ display: 'flex', border: `1px solid ${T.gray1}`, borderRadius: 100, overflow: 'hidden' }}>
          {['reciente', 'antiguo'].map(op => (
            <div key={op} onClick={() => setOrden(op)}
              style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: T.font,
                background: orden === op ? T.black : T.white, color: orden === op ? T.white : T.gray3, transition: 'all 0.15s' }}>
              {op === 'reciente' ? 'Más reciente' : 'Más antiguo'}
            </div>
          ))}
        </div>
      </div>

      {sorted.length === 0 && (
        <div style={{ padding: '8px 0', fontSize: 13, color: T.gray5, fontFamily: T.font }}>
          No hay consultas activas. Tildá "Ver anuladas" para ver las anuladas.
        </div>
      )}

      {/* Timeline */}
      <div style={{ position: 'relative', paddingLeft: 28 }}>
        <div style={{ position: 'absolute', left: 7, top: 8, bottom: 8, width: 2, background: T.gray1 }} />
        {grupos.map((grupo, gi) => (
          <div key={grupo.key}>
            <div style={{ position: 'relative', margin: gi === 0 ? '0 0 14px' : '20px 0 14px',
              fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }}>
              <div style={{ position: 'absolute', left: -25, top: '50%', transform: 'translateY(-50%)',
                width: 12, height: 12, borderRadius: '50%', background: T.gray2, border: `2px solid ${T.gray6}` }} />
              {grupo.key}
            </div>
            {grupo.items.map(c => (
              <TLConsultaCard key={c.id} c={c} fmtMonto={fmtMonto} fmtTipo={fmtTipo}
                onEditar={() => onEditarConsulta?.(c)} apiFetch={apiFetch} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function TLConsultaCard({ c, fmtMonto, fmtTipo, onEditar, apiFetch }) {
  const [open, setOpen]   = useState(false)
  const [hov, setHov]     = useState(false)
  const [verHistorial, setVerHistorial] = useState(false)
  // Hover propio de la etiqueta "Editada": mientras el mouse está sobre ella se resalta sola y la
  // tarjeta deja de resaltarse, así queda claro que el click abre el historial (no la tarjeta).
  const [hovEditada, setHovEditada] = useState(false)
  const hovCard = hov && !hovEditada

  const anulada   = !!c.anulada
  const pendiente = !anulada && c.estadoIngreso === 'PENDIENTE'
  const tipoLabel = c.tipoPago === 'OBRA_SOCIAL' && c.obraSocialNombre
    ? c.obraSocialNombre
    : fmtTipo ? fmtTipo(c.tipoPago) : null

  const fmtRelativa = fechaStr => {
    if (!fechaStr) return ''
    let d
    if (/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) {
      const [y, mo, dd] = fechaStr.split('-').map(Number)
      d = new Date(y, mo - 1, dd)
    } else {
      d = new Date(fechaStr)
    }
    const hoy = new Date(); hoy.setHours(0,0,0,0); d.setHours(0,0,0,0)
    const dias = Math.round((hoy - d) / 86400000)
    if (dias === 0) return 'hoy'
    if (dias === 1) return 'ayer'
    if (dias < 30) return `hace ${dias} días`
    const meses = Math.floor(dias / 30)
    if (meses < 12) return `hace ${meses} ${meses === 1 ? 'mes' : 'meses'}`
    const anios = Math.floor(dias / 365)
    return `hace ${anios} ${anios === 1 ? 'año' : 'años'}`
  }

  async function handleDescargar(archivo) {
    const res = await apiFetch(`/consultas/${c.id}/archivos/${archivo.id}`)
    if (!res?.ok) return
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url; link.download = archivo.nombre; link.click()
    URL.revokeObjectURL(url)
  }

  const titulo  = c.motivo || c.descripcion || '(sin motivo)'
  const detalle = c.motivo ? c.descripcion : null

  return (
    <div style={{ position: 'relative', marginBottom: 12 }}>
      {/* Nodo de la línea de tiempo */}
      <div style={{ position: 'absolute', left: -25, top: 22, width: 11, height: 11, borderRadius: '50%',
        background: anulada ? T.gray6 : pendiente ? '#d97742' : T.black, border: `3px solid ${T.white}`,
        boxShadow: `0 0 0 1px ${T.gray1}`, zIndex: 1 }} />

      <div
        onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
        style={{ border: `1px solid ${hovCard ? T.black : T.gray1}`,
          borderLeft: `${pendiente ? '4px' : '1px'} solid ${pendiente ? '#d97742' : hovCard ? T.black : T.gray1}`,
          borderRadius: 14, overflow: 'hidden', background: anulada ? T.gray2 : T.white, opacity: anulada ? 0.7 : 1, transition: 'border-color 0.15s, box-shadow 0.15s',
          boxShadow: hovCard ? '0 4px 16px rgba(17,17,17,.05)' : '0 1px 3px rgba(0,0,0,.04)' }}
      >
        {/* Cabecera — click abre/cierra detalle */}
        <div onClick={() => setOpen(o => !o)} style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8, lineHeight: 1.35, fontFamily: T.font, color: anulada ? T.gray4 : T.black, textDecoration: anulada ? 'line-through' : 'none' }}>{titulo}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              {c.consultorioNombre && (
                <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }}>{capitalizar(c.consultorioNombre)}</span>
              )}
              <span style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontFamily: T.mono, fontSize: 12, fontWeight: 500, color: T.gray4, whiteSpace: 'nowrap' }}>{fmtFecha(c.fecha || c.dateCreated)}</span>
                <span style={{ fontSize: 12, color: T.gray5 }}>{fmtRelativa(c.fecha || c.dateCreated)}</span>
              </span>
              {c.firmada && !anulada && (
                <span title={c.firmaFecha ? `Firmada por el paciente el ${fmtFechaHora(c.firmaFecha)}` : 'Firmada por el paciente'}
                  style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '3px 8px', borderRadius: 100, color: T.white, background: T.black, whiteSpace: 'nowrap' }}>
                  ✓ Firmada
                </span>
              )}
              {c.cantidadEdiciones > 0 && (
                <span onClick={e => { e.stopPropagation(); setHovEditada(false); setVerHistorial(true) }} title="Ver historial de cambios"
                  onMouseEnter={() => setHovEditada(true)} onMouseLeave={() => setHovEditada(false)}
                  style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '3px 8px', borderRadius: 100, cursor: 'pointer',
                    color: hovEditada ? T.white : T.gray4, background: hovEditada ? T.black : T.gray2,
                    border: `1px solid ${hovEditada ? T.black : T.gray1}`, transition: 'all 0.15s' }}>
                  Editada · {fmtFecha(c.ultimaEdicion)} ›
                </span>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6, fontFamily: T.font, color: anulada ? T.gray5 : T.black, textDecoration: anulada ? 'line-through' : 'none' }}>
              {c.monto != null ? fmtMonto(c.monto) : '—'}
            </div>
            {anulada
              ? <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.white, background: T.gray4, padding: '3px 8px', borderRadius: 100 }}>Anulada</span>
              : pendiente
              ? <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#d97742', background: '#fff8f0', padding: '3px 8px', borderRadius: 100 }}>Cobro pendiente</span>
              : tipoLabel
                ? <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, background: T.gray2, padding: '3px 8px', borderRadius: 100 }}>{tipoLabel}</span>
                : null
            }
          </div>
          <div style={{ color: T.gray6, fontSize: 14, marginTop: 2, transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', lineHeight: 1 }}>›</div>
        </div>

        {/* Detalle expandible */}
        {open && (
          <div style={{ borderTop: `1px solid ${T.gray7}`, padding: '14px 18px' }}>
            {anulada && (
              <div style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 8, background: T.white, border: `1px solid ${T.gray1}`, fontFamily: T.font, fontSize: 13, color: T.gray3, lineHeight: 1.5 }}>
                <strong style={{ color: T.black }}>Anulada el {fmtFechaHora(c.anuladaEn)}.</strong> Motivo: {c.motivoAnulacion}
              </div>
            )}
            {detalle
              ? <div style={{ fontSize: 14, color: T.gray4, lineHeight: 1.65, fontFamily: T.font }}>{detalle}</div>
              : <div style={{ fontSize: 13, color: T.gray5, fontStyle: 'italic', fontFamily: T.font }}>Sin descripción adicional</div>
            }
            {c.notas?.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {c.notas.map(n => (
                  <div key={n.id} style={{ padding: '8px 10px', borderRadius: 8, background: T.gray2, border: `1px solid ${T.gray1}`, fontFamily: T.font, fontSize: 13, color: T.gray3, lineHeight: 1.5 }}>
                    <strong style={{ color: T.black }}>Nota aclaratoria · {fmtFechaHora(n.creadaEn)}:</strong>{' '}
                    <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{n.texto}</span>
                  </div>
                ))}
              </div>
            )}
            {c.archivos?.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {c.archivos.map(arch => (
                  <button key={arch.id} onClick={e => { e.stopPropagation(); handleDescargar(arch) }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px',
                      border: `1px solid ${T.gray1}`, borderRadius: 8, background: T.gray2, cursor: 'pointer',
                      fontFamily: T.font, fontSize: 12, color: T.gray4, letterSpacing: '0.04em' }}>
                    📎 {arch.nombre}
                  </button>
                ))}
              </div>
            )}
            {!anulada && (
              <div style={{ marginTop: 12, textAlign: 'right' }}>
                <button onClick={e => { e.stopPropagation(); onEditar() }}
                  style={{ fontSize: 12, fontWeight: 600, padding: '5px 14px', border: `1px solid ${T.gray1}`,
                    borderRadius: 100, background: T.white, cursor: 'pointer', fontFamily: T.font, color: T.gray3 }}>
                  Editar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {verHistorial && <HistorialCambiosPanel consulta={c} apiFetch={apiFetch} onCerrar={() => setVerHistorial(false)} />}
    </div>
  )
}

/* ─── Registro de accesos a la historia clínica ─────────────────────────
 * Quién vio o descargó la historia clínica del paciente y cuándo (lo graba el back, no se puede
 * modificar ni borrar). Las vistas repetidas dentro de 30 minutos se registran una sola vez.
 */
export const ACCION_ACCESO_LABEL = {
  VER_HISTORIA:      'Abrió la historia clínica',
  VER_ESTUDIO:       'Abrió un estudio',
  DESCARGAR_ADJUNTO: 'Descargó un adjunto',
  DESCARGAR_PDF:     'Descargó la historia clínica (PDF)',
  EXPORTAR_TODAS:    'Exportó todas las historias clínicas',
  ACCESO_ADMIN:      'Acceso de administración',
}

export function RegistroAccesosPanel({ pacienteId, apiFetch, onCerrar }) {
  const [accesos, setAccesos] = useState(null)
  const [error, setError]     = useState(false)

  useEffect(() => {
    let cancelado = false
    ;(async () => {
      const res = await apiFetch(`/pacientes/${pacienteId}/accesos`)
      if (cancelado) return
      if (!res?.ok) { setError(true); return }
      setAccesos(await res.json())
    })()
    return () => { cancelado = true }
  }, [pacienteId, apiFetch])

  return (
    <SidePanel open onClose={onCerrar} title="Registro de accesos" width={480}>
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14, fontFamily: T.font }}>
        <span style={{ fontSize: 13, color: T.gray3, lineHeight: 1.5 }}>
          Quién abrió o descargó la historia clínica de este paciente y cuándo. Este registro no se puede modificar ni borrar.
        </span>
        {error && <span style={{ fontSize: 13, color: '#c00' }}>No se pudo cargar el registro.</span>}
        {!accesos && !error && <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }}>Cargando…</span>}
        {accesos?.length === 0 && <span style={{ fontSize: 13, color: T.gray5 }}>Todavía no hay accesos registrados.</span>}
        {accesos?.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {accesos.map((a, i) => (
              <div key={i} style={{ padding: '10px 0', borderBottom: `1px solid ${T.gray2}`, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: a.accion === 'ACCESO_ADMIN' ? '#b45309' : T.black }}>
                    {ACCION_ACCESO_LABEL[a.accion] ?? a.accion}
                  </span>
                  <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray5, flexShrink: 0 }}>{fmtFechaHora(a.fecha)}</span>
                </div>
                <span style={{ fontSize: 12, color: T.gray4 }}>
                  {a.autor}{a.detalle ? ` · ${a.detalle}` : ''}{a.ip ? ` · IP ${a.ip}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </SidePanel>
  )
}

/* ─── Historia clínica inalterable: anulación + historial de cambios ─────
 * Las consultas no se borran (Ley 26.529): se anulan con un motivo y quedan visibles en gris.
 * Cada edición guarda en el back los valores anteriores de los campos que cambiaron; acá se
 * muestran como "antes → después".
 */

export const CAMPO_HISTORIAL_LABEL = {
  fecha: 'Fecha', motivo: 'Motivo', descripcion: 'Descripción', monto: 'Monto',
  tipoPago: 'Tipo de pago', consultorio: 'Consultorio', obraSocial: 'Obra social',
}

export function fmtValorHistorial(campo, v) {
  if (v == null || v === '') return null
  if (campo === 'fecha' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-')
    return `${d}/${m}/${y}`
  }
  if (campo === 'monto' && !isNaN(Number(v))) {
    return fmtMonto(v)
  }
  if (campo === 'tipoPago') return TIPO_PAGO[v] ?? v
  return v
}

/** Panel con el historial de cambios de una consulta (ediciones + adjuntos quitados). */
export function HistorialCambiosPanel({ consulta, apiFetch, onCerrar }) {
  const [data, setData]   = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelado = false
    ;(async () => {
      const res = await apiFetch(`/consultas/${consulta.id}/historial`)
      if (cancelado) return
      if (!res?.ok) { setError(true); return }
      setData(await res.json())
    })()
    return () => { cancelado = true }
  }, [consulta.id, apiFetch])

  async function handleDescargar(archivo) {
    const res = await apiFetch(`/consultas/${consulta.id}/archivos/${archivo.id}`)
    if (!res?.ok) return
    const url = URL.createObjectURL(await res.blob())
    const link = document.createElement('a')
    link.href = url; link.download = archivo.nombre; link.click()
    URL.revokeObjectURL(url)
  }

  const vacio = <span style={{ fontStyle: 'italic', color: T.gray5 }}>(vacío)</span>
  const label = { fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }

  return (
    <SidePanel open onClose={onCerrar} title="Historial de cambios">
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18, fontFamily: T.font }}>
        <span style={{ fontSize: 13, color: T.gray3, lineHeight: 1.5 }}>
          Registro de las modificaciones de esta consulta. El historial no se puede editar ni borrar.
        </span>
        {error && <span style={{ fontSize: 13, color: '#c00' }}>No se pudo cargar el historial.</span>}
        {!data && !error && <span style={{ ...label }}>Cargando…</span>}

        {data?.ediciones.map(ed => (
          <div key={ed.id} style={{ border: `1px solid ${T.gray1}`, borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: T.black }}>Editada el {fmtFechaHora(ed.fecha)}</span>
              {ed.autor && <span style={{ fontSize: 12, color: T.gray5 }}>{ed.autor}</span>}
            </div>
            {ed.campos.map(cm => (
              <div key={cm.campo} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={label}>{CAMPO_HISTORIAL_LABEL[cm.campo] ?? cm.campo}</span>
                <div style={{ fontSize: 13, lineHeight: 1.5, color: T.gray4, textDecoration: 'line-through', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {fmtValorHistorial(cm.campo, cm.antes) ?? vacio}
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.5, color: T.black, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  → {fmtValorHistorial(cm.campo, cm.despues) ?? vacio}
                </div>
              </div>
            ))}
          </div>
        ))}

        {data?.archivosQuitados.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={label}>Adjuntos quitados</span>
            {data.archivosQuitados.map(a => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <button onClick={() => handleDescargar(a)}
                  style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', color: T.gray3, fontFamily: T.font, fontSize: 13, textDecoration: 'underline', textAlign: 'left' }}>
                  📎 {a.nombre}
                </button>
                <span style={{ fontSize: 12, color: T.gray5, flexShrink: 0 }}>quitado el {fmtFechaHora(a.quitadoEn)}</span>
              </div>
            ))}
          </div>
        )}

        {data && data.ediciones.length === 0 && data.archivosQuitados.length === 0 && (
          <span style={{ fontSize: 13, color: T.gray5 }}>Esta consulta no tiene cambios registrados.</span>
        )}
      </div>
    </SidePanel>
  )
}

export function ConsultaHCItem({ a, last, apiFetch, onEditar }) {
  const [hov, setHov] = useState(false)
  const fmtM = m => m != null ? fmtMonto(m) : null
  const montoMostrado = a.monto
  const pendiente = a.estadoIngreso === 'PENDIENTE'

  async function handleDescargar(archivo) {
    const res = await apiFetch(`/consultas/${a.id}/archivos/${archivo.id}`)
    if (!res?.ok) return
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url; link.download = archivo.nombre; link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      onClick={onEditar}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ padding: '14px 16px', borderBottom: last ? 'none' : `1px solid ${T.gray2}`, display: 'flex', gap: 20, background: hov ? T.gray2 : 'transparent', transition: 'background 0.1s', cursor: 'pointer' }}
    >
      <div style={{ flexShrink: 0, width: 90 }}>
        <div style={{ fontSize: 12, fontFamily: T.font, color: T.black, letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{fmtFecha(a.fecha || a.dateCreated)}</div>
        {a.consultorioNombre && (
          <div style={{ marginTop: 4, fontSize: 12, fontFamily: T.font, letterSpacing: '0.06em', textTransform: 'uppercase', color: T.gray5, fontWeight: 500 }}>
            {capitalizar(a.consultorioNombre)}
          </div>
        )}
        {pendiente && (
          <div style={{ marginTop: 4, fontSize: 12, fontFamily: T.mono, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#b45309' }}>Pendiente de cobro</div>
        )}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {a.descripcion && (
          <div style={{ fontSize: 13, fontFamily: T.font, color: T.black, lineHeight: 1.4 }}>{a.descripcion}</div>
        )}
        {a.archivos?.length > 0 && (
          <div style={{ marginTop: 2, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {a.archivos.map(arch => (
              <button key={arch.id} onClick={e => { e.stopPropagation(); handleDescargar(arch) }} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 8px', border: `1px solid ${T.gray1}`, borderRadius: 4, background: T.white, cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray4, letterSpacing: '0.04em' }}>
                📎 {arch.nombre}
              </button>
            ))}
          </div>
        )}
      </div>
      <div style={{ flexShrink: 0, textAlign: 'right' }}>
        {montoMostrado != null && (
          <div style={{ fontSize: 15, fontFamily: T.font, fontWeight: 500, color: T.black }}>{fmtM(montoMostrado)}</div>
        )}
        <div style={{ marginTop: 3, fontSize: 12, fontFamily: T.font, letterSpacing: '0.06em', textTransform: 'uppercase', color: T.gray4, fontWeight: 500 }}>
          {TIPO_PAGO[a.tipoPago] ?? ''}
        </div>
      </div>
    </div>
  )
}

/* ─── ObraSocialSelector ─────────────────────────────────────── */
