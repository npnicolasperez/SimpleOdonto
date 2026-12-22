import { useEsTactil, useIsMobile } from '../lib/hooks.js'
import { useContext, useEffect, useRef, useState } from 'react'
import { DemoContext } from '../demo/DemoContext.js'
import { capitalizar, consultorioHabitual, fmtFecha, fmtFechaHora, fmtMonto, hoyISO, recordarConsultorio } from '../lib/format.js'
import { BackBtn, Btn, Cargando, FechaInput, Input, MontoInput, PageBar, PageTitle, Textarea, useAlert, useConfirm } from '../components/ui.jsx'
import { T } from '../lib/theme.js'
import { TIPO_PAGO } from './VistaPacientes.jsx'
import { Odontograma } from '../components/Odontograma.jsx'
import { CanvasFirma, EsperandoFirmaModal, FirmaImg } from '../components/firma.jsx'
export function VistaNuevaConsulta({ apiFetch, pacienteId, onVolver, usuario, consulta = null }) {
  const isMobile = useIsMobile()
  const modoEdicion = !!consulta
  const [paciente,       setPaciente]       = useState(null)
  const [consultorios,   setConsultorios]   = useState([])
  const [mediosPago,     setMediosPago]     = useState([])
  const [cargando,       setCargando]       = useState(true)
  const [form,           setForm]           = useState(modoEdicion ? {
    consultorioId:         consulta.consultorioId ? String(consulta.consultorioId) : '',
    fecha:                 consulta.fecha || hoyISO(),
    motivo:                consulta.motivo        || '',
    descripcion:           consulta.descripcion   || '',
    monto:                 consulta.monto != null ? String(consulta.monto) : '',
    tipoPago:              consulta.tipoPago || 'PARTICULAR',
    medioPagoId:           consulta.medioPagoId ? String(consulta.medioPagoId) : '',
    obraSocialId:          consulta.obraSocialId ? String(consulta.obraSocialId) : '',
  } : { consultorioId: '', fecha: hoyISO(), motivo: '', descripcion: '', monto: '', tipoPago: 'PARTICULAR', medioPagoId: '', obraSocialId: '' })
  const [archivosExist,  setArchivosExist]  = useState(modoEdicion ? (consulta.archivos || []) : [])
  const [archivos,       setArchivos]       = useState([])
  const { openConfirm, dialog }             = useConfirm()
  const { openAlert,   dialog: alertDialog } = useAlert()
  const [guardando,      setGuardando]      = useState(false)
  // Valores con los que abrió el formulario, para avisar si se sale con cambios sin guardar.
  // Se comparan sólo los campos que escribe el profesional: fecha, consultorio y obra social
  // se completan solos al cargar y darían falsos avisos.
  const formInicialRef = useRef(form)
  // Estado del cobro para PARTICULAR. 3 opciones explícitas:
  //   'cobrar'              → cobrado YA, monto > 0 y medio de pago obligatorios
  //   'pendiente_con_monto' → pendiente pero el monto se sabe (monto > 0, medio NO se carga ahora)
  //   'pendiente_sin_monto' → pendiente y todavía no se sabe el monto
  // Para OBRA_SOCIAL: NO se muestra selector — siempre queda como pendiente sin monto.
  const [estadoCobro, setEstadoCobro] = useState(modoEdicion
    ? (consulta.estadoIngreso === 'PENDIENTE'
        ? (consulta.monto != null ? 'pendiente_con_monto' : 'pendiente_sin_monto')
        : 'cobrar')
    : 'cobrar'
  )
  // Para consultas de OS ya cobradas en un batch, el usuario puede tildar este flag para desvincularlas.
  const [desvincularBatch, setDesvincularBatch] = useState(false)
  // Computados según tipoPago. OS fuerza pendiente_sin_monto (sin selector); PARTICULAR usa estadoCobro.
  const esObraSocial = form.tipoPago === 'OBRA_SOCIAL'
  const estabaEnBatch = modoEdicion && !!consulta?.cobroObraSocialId
  const mantenerEnBatch = esObraSocial && estabaEnBatch && !desvincularBatch
  // Mientras la consulta esté cerrada por un pago de OS, todo el card de Pago va a estar bloqueado.
  // El único cambio permitido es desvincular (que despeja este flag y desbloquea el form).
  const bloqueadoPorCobro = mantenerEnBatch
  const cobrarDespues = mantenerEnBatch ? false : (esObraSocial ? true : estadoCobro !== 'cobrar')
  // Para OS, monto y medio = coseguro (opcional). Si el paciente no pagó nada al toque, quedan vacíos.
  // El coseguro es independiente del cobro batch de la OS: se puede editar incluso cuando la
  // consulta ya está cerrada por un cobro batch (el back preserva el cobro batch al guardar).
  const coseguroOpcional = esObraSocial
  const coseguroConMonto = coseguroOpcional && form.monto && Number(form.monto) > 0
  const mostrarMonto     = esObraSocial
                            ? true
                            : (!bloqueadoPorCobro && estadoCobro !== 'pendiente_sin_monto')
  const mostrarMedioPago = esObraSocial
                            ? coseguroConMonto
                            : (!bloqueadoPorCobro && estadoCobro === 'cobrar')

  // ── Firma del paciente ─────────────────────────────────────────
  const esTactil = useEsTactil()
  const [firmaInfo,       setFirmaInfo]      = useState({
    firmada:    modoEdicion ? !!consulta.firmada     : false,
    firmaFecha: modoEdicion ? consulta.firmaFecha    : null,
  })
  const [firmaSolicitando, setFirmaSolicitando] = useState(false)
  const [firmaCanvasLocal, setFirmaCanvasLocal] = useState(null) // datos para el canvas local
  const [firmaModalEsperar, setFirmaModalEsperar] = useState(false)
  const [firmaError,        setFirmaError]      = useState(null)
  const [firmaGuardando,    setFirmaGuardando]  = useState(false)
  const demoMode = useContext(DemoContext)
  const firmada  = firmaInfo.firmada
  // Monto con el que se firmó: si había monto, queda bloqueado; si se firmó sin monto, se puede cargar después.
  const [montoFirmado, setMontoFirmado] = useState(modoEdicion && consulta.firmada ? consulta.monto : null)
  const montoBloqueado = firmada && montoFirmado != null
  const [notas,         setNotas]         = useState(modoEdicion ? (consulta.notas || []) : [])
  const [notaTexto,     setNotaTexto]     = useState('')
  const [notaGuardando, setNotaGuardando] = useState(false)

  async function agregarNota() {
    const texto = notaTexto.trim()
    if (!texto || !idActual || notaGuardando) return
    setNotaGuardando(true)
    const res = await apiFetch(`/consultas/${idActual}/notas`, { method: 'POST', body: JSON.stringify({ texto }) })
    setNotaGuardando(false)
    if (!res) return
    if (res.ok) {
      const nota = await res.json()
      setNotas(prev => [...prev, nota]); setNotaTexto('')
    } else {
      const err = await res.json().catch(() => null)
      openAlert(err?.error || 'No se pudo agregar la nota.', { title: 'No se pudo agregar' })
    }
  }

  async function handleSolicitarFirma() {
    if (firmaInfo.firmada || firmaSolicitando) return
    setFirmaSolicitando(true); setFirmaError(null)

    // Siempre guardar primero (creando si es nueva, actualizando si es edición)
    // para que la firma se asocie al estado actual de la consulta.
    const id = await guardarYRetornarId()
    if (!id) { setFirmaSolicitando(false); return }

    if (esTactil) {
      setFirmaCanvasLocal({
        consultaId:       id,
        pacienteNombre:   paciente?.nombre,
        pacienteApellido: paciente?.apellido,
        fecha:            form.fecha,
        motivo:           form.motivo,
        descripcion:      form.descripcion,
        monto:            form.monto ? Number(form.monto) : null,
      })
      setFirmaSolicitando(false)
      return
    }

    // Flow desktop: crear slot en backend, esperar que otro device firme.
    const res = await apiFetch('/firmas/solicitar', { method: 'POST', body: JSON.stringify({ consultaId: id }) })
    setFirmaSolicitando(false)
    if (!res) return
    if (!res.ok && res.status !== 204) {
      const err = await res.json().catch(() => null)
      openAlert(err?.error || 'No se pudo solicitar la firma', { title: 'Error' })
      return
    }
    setFirmaModalEsperar(true)
  }

  async function handleFirmarLocal(png) {
    if (!firmaCanvasLocal) return
    setFirmaGuardando(true); setFirmaError(null)
    const res = await apiFetch('/firmas/firmar', { method: 'PUT', body: JSON.stringify({ consultaId: firmaCanvasLocal.consultaId, pngBase64: png }) })
    setFirmaGuardando(false)
    if (!res) return
    if (res.ok || res.status === 204) {
      setFirmaInfo({ firmada: true, firmaFecha: new Date().toISOString() })
      setMontoFirmado(form.monto ? Number(form.monto) : null)
      setFirmaCanvasLocal(null)
      onVolver() // la consulta ya se guardó al pedir la firma: firmar la cierra
    } else {
      const err = await res.json().catch(() => null)
      setFirmaError(err?.error || 'Error al guardar la firma')
    }
  }

  function handleCancelarFirmaLocal() {
    setFirmaCanvasLocal(null); setFirmaError(null)
  }

  function handleFirmadaDesdeOtroDevice(estado) {
    setFirmaInfo({ firmada: true, firmaFecha: estado.fechaFirma })
    setMontoFirmado(form.monto ? Number(form.monto) : null)
    setFirmaModalEsperar(false)
    onVolver() // la consulta ya se guardó al pedir la firma: firmar la cierra
  }

  useEffect(() => {
    async function cargar() {
      const [resPac, resCons, resMp] = await Promise.all([
        apiFetch(`/pacientes/${pacienteId}`),
        apiFetch('/consultorios'),
        apiFetch('/medios-pago'),
      ])
      if (resPac?.ok)  setPaciente(await resPac.json())
      if (resCons?.ok) {
        const lista = await resCons.json()
        setConsultorios(lista)
        if (!modoEdicion) setForm(f => f.consultorioId ? f : { ...f, consultorioId: consultorioHabitual(lista) })
      }
      if (resMp?.ok)   setMediosPago(await resMp.json())
      setCargando(false)
    }
    cargar()
  }, [apiFetch, pacienteId])

  // Pre-selección de la 1ra OS del paciente cuando el tipo de pago es OBRA_SOCIAL
  // y aún no hay una elegida. Cubre el caso en que el paciente carga después del
  // primer render o cuando se edita una consulta legacy sin obraSocialId.
  useEffect(() => {
    if (form.tipoPago !== 'OBRA_SOCIAL') return
    if (form.obraSocialId) return
    if (!paciente?.obrasSociales?.length) return
    setForm(f => ({ ...f, obraSocialId: String(paciente.obrasSociales[0].obraSocialId) }))
  }, [form.tipoPago, form.obraSocialId, paciente])

  // Al cambiar tipoPago se resetea el flag de desvinculación batch.
  useEffect(() => { setDesvincularBatch(false) }, [form.tipoPago])

  // Para PARTICULAR el monto siempre se sabe → 'pendiente_sin_monto' no aplica. Normalizamos a 'pendiente_con_monto'.
  useEffect(() => {
    if (form.tipoPago === 'PARTICULAR' && estadoCobro === 'pendiente_sin_monto') {
      setEstadoCobro('pendiente_con_monto')
    }
  }, [form.tipoPago, estadoCobro])

  // Defaults para el caso de uso más común: consulta nueva de un paciente con OS
  // → arranca con tipoPago=OBRA_SOCIAL, la OS principal pre-seleccionada y "cobrar
  // después" activo (porque casi siempre la OS paga semanas/meses más tarde y el
  // profesional ni sabe el monto cuando registra la consulta).
  // Sólo corre 1 vez, cuando el paciente carga, y sólo en modo creación.
  const defaultsAplicadosRef = useRef(false)
  useEffect(() => {
    if (modoEdicion) return
    if (defaultsAplicadosRef.current) return
    if (!paciente) return
    defaultsAplicadosRef.current = true
    if (paciente.obrasSociales?.length > 0) {
      setForm(f => ({
        ...f,
        tipoPago:     'OBRA_SOCIAL',
        obraSocialId: String(paciente.obrasSociales[0].obraSocialId),
      }))
      // Con OBRA_SOCIAL no hace falta tocar estadoCobro — los derivados lo fuerzan a pendiente_sin_monto.
    }
  }, [paciente, modoEdicion])

  async function handleEliminarArchivoExist(archivoId) {
    if (!await openConfirm('¿Quitar este adjunto de la consulta? Queda registrado en el historial de cambios.', { confirmLabel: 'Quitar' })) return
    const res = await apiFetch(`/consultas/${consulta.id}/archivos/${archivoId}`, { method: 'DELETE' })
    if (!res?.ok) {
      const err = await res?.json().catch(() => null)
      openAlert(err?.error || 'No se pudo quitar el adjunto.', { title: 'No se pudo quitar' })
      return
    }
    setArchivosExist(prev => prev.filter(a => a.id !== archivoId))
  }

  // Las consultas no se borran (historia clínica inalterable): se anulan con un motivo.
  const [anulando, setAnulando] = useState(false)

  /** Devuelve un mensaje de error (lo muestra el diálogo) o null si anuló bien. */
  async function handleAnular(motivo) {
    const res = await apiFetch(`/consultas/${consulta.id}/anular`, { method: 'POST', body: JSON.stringify({ motivo }) })
    if (!res?.ok) {
      const err = await res?.json().catch(() => null)
      return err?.error || 'No se pudo anular la consulta.'
    }
    setAnulando(false)
    onVolver()
    return null
  }

  // ID de la consulta "actual": en edición arranca con el de la prop, en nueva
  // se setea al guardar (útil cuando se guarda implícitamente desde "Solicitar firma").
  const [idActual, setIdActual] = useState(modoEdicion ? consulta.id : null)

  /**
   * Guarda la consulta (POST si es nueva, PUT si ya existe). Devuelve el ID
   * resultante o null si hubo error. NO navega — eso lo decide el caller.
   */
  async function guardarYRetornarId() {
    if (!form.consultorioId) {
      openAlert('Seleccioná un consultorio antes de guardar la consulta.', { title: 'Campo requerido' })
      return null
    }

    // OBRA_SOCIAL: la obra social es obligatoria SIEMPRE. Si después la OS paga en batch desde el flow
    // "Cobrar OS", el ingreso pendiente tiene que tener la OS marcada.
    if (form.tipoPago === 'OBRA_SOCIAL' && !form.obraSocialId) {
      openAlert('Seleccioná una obra social para esta consulta.', { title: 'Campo requerido' })
      return null
    }

    // PARTICULAR: monto obligatorio cuando se muestra (cobrar ahora / pendiente con monto). Medio
    // obligatorio en "cobrar ahora". Para OS el monto del coseguro es opcional — pero si se carga,
    // exigimos el medio.
    if (mostrarMonto && !coseguroOpcional) {
      if (!form.monto || Number(form.monto) <= 0) {
        openAlert('Ingresá un monto válido (mayor a 0). Si todavía no sabés el monto, elegí "Pendiente sin monto".', { title: 'Campo requerido' })
        return null
      }
    }
    if (mostrarMedioPago && !coseguroOpcional && !form.medioPagoId) {
      openAlert('Seleccioná un medio de pago.', { title: 'Campo requerido' })
      return null
    }
    if (coseguroConMonto && !form.medioPagoId) {
      openAlert('Seleccioná el medio de pago del coseguro.', { title: 'Campo requerido' })
      return null
    }

    const body = {
      ...(modoEdicion || idActual ? {} : { pacienteId: Number(pacienteId) }),
      consultorioId:         form.consultorioId ? Number(form.consultorioId) : null,
      fecha:                 form.fecha || null,
      motivo:                form.motivo        || null,
      descripcion:           form.descripcion   || null,
      // PARTICULAR: monto solo si "cobrar" o "pendiente con monto". OS: monto = coseguro (opcional).
      monto:                 mostrarMonto && form.monto ? Number(form.monto) : null,
      // tipoPago y obraSocialId se mandan siempre — son metadata del cobro futuro.
      tipoPago:              form.tipoPago || null,
      // Medio de pago: PARTICULAR cuando se cobra ahora; OS solo si hay coseguro con monto.
      medioPagoId:           mostrarMedioPago && form.medioPagoId ? Number(form.medioPagoId) : null,
      obraSocialId:          form.tipoPago === 'OBRA_SOCIAL' && form.obraSocialId ? Number(form.obraSocialId) : null,
      pendienteCobro:        cobrarDespues,
    }

    const url    = idActual ? `/consultas/${idActual}` : '/consultas'
    const method = idActual ? 'PUT' : 'POST'

    const res = await apiFetch(url, { method, body: JSON.stringify(body) })
    if (!res) return null
    if (!res.ok) {
      const err = await res.json().catch(() => null)
      openAlert(err?.error || 'Error al guardar', { title: 'No se pudo guardar' })
      return null
    }

    recordarConsultorio(form.consultorioId)
    // Lo recién guardado pasa a ser la referencia para "Tenés cambios sin guardar" (importa cuando
    // se guarda sin salir, al pedir la firma).
    formInicialRef.current = form
    let id = idActual
    if (!id) {
      const data = await res.json()
      id = data.id
      setIdActual(id)
    }

    // Subir archivos nuevos. La consulta ya quedó guardada: si algún archivo se rechaza (tipo no
    // permitido, contenido inválido) se avisa cuál y por qué, sin perder el resto.
    const rechazados = []
    for (const f of archivos) {
      const fd = new FormData(); fd.append('archivo', f)
      const resArch = await apiFetch(`/consultas/${id}/archivos`, { method: 'POST', body: fd })
      if (!resArch?.ok) {
        const err = await resArch?.json().catch(() => null)
        rechazados.push(`${f.name}: ${err?.error || 'no se pudo subir'}`)
      } else {
        const info = await resArch.json().catch(() => null)
        if (info?.id) setArchivosExist(prev => [...prev, info])
      }
    }
    setArchivos([])
    if (rechazados.length > 0) {
      await openAlert(`La consulta se guardó, pero estos adjuntos no se subieron:\n\n${rechazados.join('\n')}`, { title: 'Adjuntos no subidos' })
    }
    return id
  }

  async function handleGuardar(e) {
    e.preventDefault()
    setGuardando(true)
    const id = await guardarYRetornarId()
    setGuardando(false)
    if (id) onVolver()
  }

  if (cargando) return <Cargando />

  const p = paciente
  const esOdontologo = usuario?.especialidadNombre?.toLowerCase().includes('odontolog')

  // Estilos del formulario — coinciden con el diseño del mockup
  const fCard    = { background: T.white, borderRadius: 16, border: '1px solid #e0e0dc', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', padding: '1.75rem', marginBottom: '1.25rem' }
  const fSecLbl  = { fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', marginBottom: '1.5rem', display: 'block' }
  const fLbl     = { display: 'block', fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555', marginBottom: 7 }
  const fInp     = { width: '100%', padding: '13px 16px', border: '1px solid #e0e0dc', borderRadius: 10, fontFamily: T.font, fontSize: 15, background: T.white, outline: 'none', color: T.black, boxSizing: 'border-box', transition: 'border-color .15s' }
  // Campo de solo lectura (lo firmado por el paciente).
  const roBox    = { ...fInp, background: T.gray2, color: T.black, overflowWrap: 'anywhere' }
  const fSel     = { ...fInp, cursor: 'pointer', appearance: 'none' }
  const fDivider = { height: 1, background: '#f0f0ec', margin: '1.25rem 0' }

  // Toggle segmentado grande (tipo de pago, estado cobro)
  const SegToggle = ({ options, value, onChange }) => (
    <div style={{ display: 'flex', border: `1.5px solid ${T.gray1}`, borderRadius: 10, overflow: 'hidden', width: 'fit-content' }}>
      {options.map((op, idx) => {
        const sel = value === op.val
        return (
          <button key={op.val} type="button" onClick={() => onChange(op.val)}
            style={{ padding: '0.78rem 1.75rem', fontFamily: T.font, fontSize: '0.88rem', fontWeight: 600, cursor: 'pointer', color: sel ? T.white : T.gray3, background: sel ? T.black : T.white, border: 'none', borderRight: idx < options.length - 1 ? `1px solid ${T.gray1}` : 'none', transition: 'all .15s', userSelect: 'none' }}>
            {op.label}
          </button>
        )
      })}
    </div>
  )

  const InfoBanner = ({ children, variant = 'neutral' }) => (
    <div style={{ borderRadius: 10, padding: '0.9rem 1.15rem', fontSize: '0.82rem', lineHeight: 1.55, marginTop: '1.25rem', background: variant === 'warning' ? '#fff8f0' : '#fafafa', border: `1px solid ${variant === 'warning' ? '#f0e0cc' : '#f0f0ec'}`, color: variant === 'warning' ? '#b07030' : T.gray4 }}>
      {children}
    </div>
  )

  const hayCambiosSinGuardar = archivos.length > 0 ||
    ['motivo', 'descripcion', 'monto'].some(k => String(form[k] ?? '') !== String(formInicialRef.current[k] ?? ''))
  async function salir() {
    if (hayCambiosSinGuardar && !await openConfirm('Tenés cambios sin guardar. Si salís, se pierden.', { confirmLabel: 'Salir sin guardar' })) return
    onVolver()
  }
  const textoGuardar = guardando ? 'Guardando…' : modoEdicion ? 'Guardar cambios' : 'Guardar consulta'

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* ── header sticky ── (en mobile el guardar va sólo en la barra fija de abajo) */}
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: isMobile ? '10px 14px' : '1rem 2rem', borderBottom: `1px solid ${T.gray1}`, background: T.white, gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <BackBtn onClick={salir} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {modoEdicion && (
            <button type="button" onClick={() => setAnulando(true)} disabled={guardando}
              style={{ background: 'transparent', border: 'none', color: T.gray3, fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', padding: '0.8rem 1rem', fontFamily: T.font }}>
              Anular
            </button>
          )}
          {(!modoEdicion || isMobile) && (
            <button type="button" onClick={salir}
              style={{ background: 'transparent', border: 'none', color: T.gray3, fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', padding: '0.8rem 1rem', fontFamily: T.font }}>
              Cancelar
            </button>
          )}
          {!isMobile && (
            <button type="button" onClick={handleGuardar} disabled={guardando}
              style={{ background: T.black, color: T.white, border: 'none', borderRadius: 100, padding: '0.85rem 2rem', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', fontFamily: T.font, opacity: guardando ? 0.6 : 1 }}>
              {textoGuardar}
            </button>
          )}
        </div>
      </div>

      {/* ── body ── */}
      <div style={{ flex: 1, overflowY: 'auto', background: T.gray2 }}>
        <form onSubmit={handleGuardar} style={{ maxWidth: 820, margin: '0 auto', padding: isMobile ? '1rem' : '2rem', paddingBottom: isMobile ? 80 : '2rem' }}>

          {/* Banner del paciente */}
          {p && (
            <div style={{ background: T.black, borderRadius: 16, padding: '1.15rem 1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: T.white, color: T.black, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0, fontFamily: T.font }}>
                {p.nombre?.[0]}{p.apellido?.[0]}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: T.font, fontSize: '1rem', fontWeight: 700, color: T.white }}>{capitalizar(p.apellido)}, {capitalizar(p.nombre)}</div>
                <div style={{ fontFamily: T.font, fontSize: '0.75rem', color: '#b0b0b0', marginTop: 2 }}>
                  {[p.fechaNac && (() => { const e = new Date().getFullYear() - new Date(p.fechaNac).getFullYear(); return `${e} años` })(), p.obrasSociales?.[0]?.obraSocialNombre, p.grupoSanguineo].filter(Boolean).join(' · ')}
                </div>
              </div>
              {p.alergias && (
                <div role="alert" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: '#dc2626', color: T.white, fontSize: '0.8rem', fontWeight: 700, padding: '0.35rem 0.8rem', borderRadius: 100, maxWidth: '45%', overflowWrap: 'anywhere', fontFamily: T.font }}>
                  ⚠ Alérgico a {p.alergias}
                </div>
              )}
            </div>
          )}

          {/* Nota campos obligatorios */}
          <div style={{ fontSize: '0.75rem', color: T.gray5, marginBottom: '1.5rem', fontFamily: T.font }}>
            <span style={{ color: '#d97742' }}>*</span> Campo obligatorio
          </div>

          {/* ── Card: Datos de la consulta ── */}
          <div style={fCard}>
            <span style={fSecLbl}>Datos de la consulta</span>

            {firmada && (
              <div role="note" style={{ marginBottom: '1.25rem', padding: '12px 14px', borderRadius: 10, background: T.gray2, border: `1px solid ${T.gray1}`, fontFamily: T.font, fontSize: 13, color: T.gray3, lineHeight: 1.55 }}>
                <strong style={{ color: T.black }}>Firmada por el paciente{firmaInfo.firmaFecha ? ` el ${fmtFechaHora(firmaInfo.firmaFecha)}` : ''}.</strong>{' '}
                La fecha, el motivo, las notas clínicas{montoBloqueado ? ' y el monto' : ''} ya no se pueden modificar. Si necesitás corregir o agregar algo, usá una nota aclaratoria (abajo, en "Firma del paciente").
              </div>
            )}

            {/* Fecha + Consultorio */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1.25rem', marginBottom: '1.25rem' }}>
              <div>
                <label style={fLbl}>Fecha <span style={{ color: '#d97742' }}>*</span></label>
                {firmada
                  ? <div style={roBox}>{fmtFecha(form.fecha)}</div>
                  : <FechaInput value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} />}
              </div>
              <div>
                <label style={fLbl}>Consultorio <span style={{ color: '#d97742' }}>*</span></label>
                <select value={form.consultorioId} onChange={e => setForm(f => ({ ...f, consultorioId: e.target.value }))} style={fSel}>
                  <option value="">Seleccioná un consultorio...</option>
                  {consultorios.map(c => <option key={c.id} value={c.id}>{capitalizar(c.nombre)}</option>)}
                </select>
              </div>
            </div>

            {/* Motivo */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={fLbl}>Motivo <span style={{ color: '#d97742' }}>*</span></label>
              {firmada
                ? <div style={roBox}>{form.motivo || '—'}</div>
                : <Input value={form.motivo} onChange={e => setForm(f => ({ ...f, motivo: e.target.value }))}
                    placeholder="Ej: Dolor de muela, Control, Limpieza, Extracción..."
                    style={{}} />}
              <div style={{ fontSize: '0.75rem', color: T.gray5, marginTop: 6, fontFamily: T.font }}>
                Razón por la que viene el paciente. Se mostrará como título en la historia clínica.
              </div>
            </div>

            {/* Notas clínicas */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={fLbl}>Notas clínicas</label>
              {firmada
                ? <div style={{ ...roBox, whiteSpace: 'pre-wrap', minHeight: 60, lineHeight: 1.55 }}>{form.descripcion || '—'}</div>
                : <Textarea value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
                    placeholder="Observaciones, diagnóstico, tratamiento realizado, indicaciones, próximos pasos..."
                    style={{ minHeight: 130 }} />}
            </div>

            {/* Archivos adjuntos */}
            <div>
              <label style={fLbl}>Archivos adjuntos</label>
              {(archivosExist.length > 0 || archivos.length > 0) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {archivosExist.map(arch => (
                    <span key={arch.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 8px 3px 10px', border: `1px solid ${T.gray1}`, borderRadius: 8, fontSize: 12, fontFamily: T.font, color: T.gray4, background: T.white }}>
                      📎 {arch.nombre}
                      {!firmada && <button type="button" onClick={() => handleEliminarArchivoExist(arch.id)} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0 0 0 2px', color: '#c00', lineHeight: 1, fontSize: 14, display: 'flex', alignItems: 'center' }}>×</button>}
                    </span>
                  ))}
                  {archivos.map((fi, i) => (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 8px 3px 10px', border: `1px solid #d4edda`, borderRadius: 8, fontSize: 12, fontFamily: T.font, color: T.gray4, background: '#f8fff8' }}>
                      📎 {fi.name}
                      <button type="button" onClick={() => setArchivos(prev => prev.filter((_, j) => j !== i))} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0 0 0 2px', color: T.gray4, lineHeight: 1, fontSize: 14, display: 'flex', alignItems: 'center' }}>×</button>
                    </span>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.25rem', border: `1.5px dashed #d0d0cc`, borderRadius: 10, background: '#fafafa', fontSize: '0.85rem', fontWeight: 600, color: T.gray4, cursor: 'pointer', fontFamily: T.font, transition: 'all .15s' }}>
                  + Adjuntar archivo
                  <input type="file" accept="image/*,application/pdf" multiple style={{ display: 'none' }} onChange={e => setArchivos(prev => [...prev, ...Array.from(e.target.files)])} />
                </label>
                <span style={{ fontSize: '0.75rem', color: T.gray5, fontFamily: T.font }}>Imagen o PDF · Rx, estudios, recetas</span>
              </div>
            </div>
          </div>

          {/* ── Card: Pago ── */}
          <div style={fCard}>
            <span style={fSecLbl}>Pago</span>

            {/* Tipo de pago */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={fLbl}>Tipo de pago <span style={{ color: '#d97742' }}>*</span></label>
              {bloqueadoPorCobro ? (
                <div style={{ ...fInp, color: T.gray4, background: T.gray2 }}>Obra social</div>
              ) : (
                <SegToggle
                  options={Object.entries(TIPO_PAGO).filter(([op]) => op !== 'OTRO').map(([op, label]) => ({ val: op, label }))}
                  value={form.tipoPago}
                  onChange={op => setForm(f => {
                    const next = { ...f, tipoPago: op }
                    if (op === 'OBRA_SOCIAL' && !f.obraSocialId && paciente?.obrasSociales?.length > 0)
                      next.obraSocialId = String(paciente.obrasSociales[0].obraSocialId)
                    return next
                  })}
                />
              )}
            </div>

            {/* Particular */}
            {!esObraSocial && !bloqueadoPorCobro && (
              <>
                <div style={fDivider} />
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={fLbl}>Estado <span style={{ color: '#d97742' }}>*</span></label>
                  <SegToggle
                    options={[{ val: 'cobrar', label: 'Cobrar ahora' }, { val: 'pendiente_con_monto', label: 'Dejar pendiente' }]}
                    value={estadoCobro}
                    onChange={setEstadoCobro}
                  />
                </div>
                {mostrarMonto && (
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : (mostrarMedioPago ? '1fr 1fr' : 'minmax(140px,280px)'), gap: '1.25rem', marginBottom: '1.25rem' }}>
                    <div>
                      <label style={fLbl}>Monto <span style={{ color: '#d97742' }}>*</span></label>
                      {montoBloqueado
                        ? <div style={roBox}>{fmtMonto(form.monto)}</div>
                        : <MontoInput value={form.monto} onChange={e => setForm(f => ({ ...f, monto: e.target.value }))} />}
                    </div>
                    {mostrarMedioPago && (
                      <div>
                        <label style={fLbl}>Medio de pago <span style={{ color: '#d97742' }}>*</span></label>
                        <select value={form.medioPagoId} onChange={e => setForm(f => ({ ...f, medioPagoId: e.target.value }))} style={fSel}>
                          <option value="">Seleccionar...</option>
                          {mediosPago.map(mp => <option key={mp.id} value={mp.id}>{mp.nombre}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                )}
                {cobrarDespues && (
                  <InfoBanner variant="warning">
                    Esta consulta quedará <strong style={{ color: '#d97742' }}>pendiente de cobro</strong>. Podés registrar el pago cuando lo recibas desde la ficha del paciente.
                  </InfoBanner>
                )}
              </>
            )}

            {/* Obra Social */}
            {esObraSocial && (
              <>
                <div style={fDivider} />
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={fLbl}>Obra social <span style={{ color: '#d97742' }}>*</span></label>
                  {bloqueadoPorCobro ? (
                    <div style={{ ...fInp, color: T.gray4, background: T.gray2 }}>{consulta?.obraSocialNombre || '—'}</div>
                  ) : paciente?.obrasSociales?.length > 0 ? (
                    <select value={form.obraSocialId} onChange={e => setForm(f => ({ ...f, obraSocialId: e.target.value }))} style={{ ...fSel, maxWidth: 400 }}>
                      <option value="">Seleccionar…</option>
                      {paciente.obrasSociales.map(os => (
                        <option key={os.obraSocialId} value={os.obraSocialId}>{os.obraSocialNombre}</option>
                      ))}
                    </select>
                  ) : (
                    <div style={{ fontSize: 12, fontFamily: T.font, color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '0.85rem 1rem', lineHeight: 1.55 }}>
                      Este paciente no tiene obras sociales registradas. Agregale una desde su ficha.
                    </div>
                  )}
                </div>
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={fLbl}>Coseguro (opcional)</label>
                  <div style={{ maxWidth: 280 }}>
                    {montoBloqueado
                      ? <div style={roBox}>{fmtMonto(form.monto)}</div>
                      : <MontoInput value={form.monto} onChange={e => setForm(f => ({ ...f, monto: e.target.value }))} />}
                  </div>
                </div>
                {coseguroConMonto && (
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={fLbl}>Medio de pago del coseguro <span style={{ color: '#d97742' }}>*</span></label>
                    <select value={form.medioPagoId} onChange={e => setForm(f => ({ ...f, medioPagoId: e.target.value }))} style={{ ...fSel, maxWidth: 320 }}>
                      <option value="">Seleccionar…</option>
                      {mediosPago.map(mp => <option key={mp.id} value={mp.id}>{mp.nombre}</option>)}
                    </select>
                  </div>
                )}
                {!estabaEnBatch && (
                  <InfoBanner variant="neutral">
                    Esta consulta queda <strong>pendiente de cobro</strong>. Cuando la obra social te pague, vas a Finanzas → "Registrar cobro".
                  </InfoBanner>
                )}
              </>
            )}

            {/* Cobro batch */}
            {bloqueadoPorCobro && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 14px', background: T.gray2, border: `1px solid ${T.gray1}`, borderRadius: 10, marginTop: '1.25rem' }}>
                <span style={{ fontSize: 12, fontFamily: T.font, color: T.black, lineHeight: 1.55, fontWeight: 500 }}>Esta consulta ya está <strong>cobrada</strong> dentro de un pago de obra social.</span>
                <span style={{ fontSize: 12, fontFamily: T.font, color: T.gray4, lineHeight: 1.55 }}>Para modificar el pago, primero marcala de nuevo como pendiente.</span>
                <button type="button" onClick={() => setDesvincularBatch(true)}
                  style={{ alignSelf: 'flex-start', marginTop: 2, background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 100, padding: '6px 14px', fontFamily: T.font, fontSize: 12, fontWeight: 600, color: '#b45309', cursor: 'pointer' }}>
                  Marcar de nuevo como pendiente
                </button>
              </div>
            )}
            {esObraSocial && estabaEnBatch && desvincularBatch && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, marginTop: '1.25rem' }}>
                <span style={{ fontSize: 12, fontFamily: T.font, color: '#b45309', lineHeight: 1.55 }}>Al guardar, esta consulta vuelve a quedar <strong>pendiente de cobro</strong>. El pago de OS registrado no se borra.</span>
                <button type="button" onClick={() => setDesvincularBatch(false)}
                  style={{ alignSelf: 'flex-start', background: 'none', border: 'none', fontFamily: T.font, fontSize: 12, color: T.gray4, textDecoration: 'underline', cursor: 'pointer', padding: 0 }}>
                  Cancelar — dejarla cobrada
                </button>
              </div>
            )}
          </div>

          {/* ── Card: Odontograma — solo para odontólogos, oculto en mobile ── */}
          {esOdontologo && !isMobile && (
            <div style={fCard}>
              <span style={fSecLbl}>Odontograma</span>
              <Odontograma apiFetch={apiFetch} pacienteId={pacienteId} />
            </div>
          )}

          {/* ── Card: Firma del paciente ──
              En demo no se puede pedir firma (no hay celular con la cuenta): solo se ve si ya está firmada. */}
          {(!demoMode || (firmada && idActual)) && !consulta?.anulada && (
            <div style={{ ...fCard, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span style={{ ...fSecLbl, marginBottom: 4 }}>Firma del paciente{firmada ? '' : ' (opcional)'}</span>
              {firmada && idActual ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: T.black, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 12l5 5L20 7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </div>
                    <div style={{ flex: 1, minWidth: 160 }}>
                      <div style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.black }}>Firmada por el paciente</div>
                      {firmaInfo.firmaFecha && (
                        <div style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, marginTop: 2, whiteSpace: 'nowrap' }}>{fmtFechaHora(firmaInfo.firmaFecha)}</div>
                      )}
                    </div>
                    <FirmaImg apiFetch={apiFetch} consultaId={idActual} refreshKey={firmaInfo.firmaFecha} style={{ height: 48, maxWidth: 140, border: `1px solid ${T.gray1}`, borderRadius: 4, background: T.white, objectFit: 'contain' }} />
                  </div>

                  {/* Notas aclaratorias: lo firmado no se edita; las correcciones quedan como notas fechadas. */}
                  <div style={{ borderTop: `1px solid ${T.gray1}`, paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Notas aclaratorias</div>
                    {notas.length === 0 && (
                      <div style={{ fontFamily: T.font, fontSize: 13, color: T.gray4 }}>Todavía no hay notas.</div>
                    )}
                    {notas.map(n => (
                      <div key={n.id} style={{ padding: '10px 12px', borderRadius: 8, background: T.gray2, border: `1px solid ${T.gray1}` }}>
                        <div style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, marginBottom: 4 }}>
                          {fmtFechaHora(n.creadaEn)}{n.autor ? ` · ${n.autor}` : ''}
                        </div>
                        <div style={{ fontFamily: T.font, fontSize: 14, color: T.black, lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{n.texto}</div>
                      </div>
                    ))}
                    {!demoMode && (
                      <>
                        <Textarea value={notaTexto} onChange={e => setNotaTexto(e.target.value)} maxLength={2000}
                          placeholder="Ej: El monto final fue $20.000 porque se hizo una sola pieza."
                          style={{ minHeight: 70 }} />
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <Btn onClick={agregarNota} disabled={!notaTexto.trim() || notaGuardando}>
                            {notaGuardando ? 'Agregando…' : 'Agregar nota aclaratoria'}
                          </Btn>
                          <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4 }}>Se guarda al instante, con fecha y hora, y no se puede editar ni borrar.</span>
                        </div>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontFamily: T.font, fontSize: 13, color: T.gray4, lineHeight: 1.55 }}>
                    {esTactil
                      ? 'Tocá el botón y pasale el celular al paciente para que firme con el dedo.'
                      : 'Al pedir la firma, abrí holaDoc en tu celular y pasáselo al paciente: le va a aparecer la pantalla para firmar con el dedo.'}
                    {!idActual && ' La consulta se guarda automáticamente al pedir la firma.'}
                    {' '}Una vez firmada, la fecha, el motivo, las notas clínicas y el monto (si ya está cargado) no se pueden modificar: las correcciones se agregan como notas aclaratorias.
                  </div>
                  <div>
                    <Btn onClick={handleSolicitarFirma} disabled={firmaSolicitando || guardando}>
                      {firmaSolicitando ? 'Guardando…' : idActual ? 'Pedir firma al paciente' : 'Guardar y pedir firma'}
                    </Btn>
                  </div>
                </>
              )}
            </div>
          )}

        </form>
      </div>
      {isMobile && (
        <div style={{ flexShrink: 0, padding: '12px 16px', borderTop: `1px solid ${T.gray1}`, background: T.white, display: 'flex', gap: 10 }}>
          <Btn onClick={handleGuardar} disabled={guardando} fullWidth>{textoGuardar}</Btn>
        </div>
      )}

      {/* Canvas local (mobile/touch) — abre directo cuando se solicita firma desde el mismo device */}
      {firmaCanvasLocal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: T.gray2, display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '14px 18px', background: T.black, color: T.white, flexShrink: 0 }}>
            <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.55)' }}>Firma del paciente</div>
            <div style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, marginTop: 2 }}>holaDoc</div>
          </div>
          <CanvasFirma pendiente={firmaCanvasLocal} onGuardar={handleFirmarLocal} onCancelar={handleCancelarFirmaLocal} guardando={firmaGuardando} error={firmaError} />
        </div>
      )}

      {/* Modal "Esperando firma…" (desktop) — polea cada 3 seg al backend */}
      {firmaModalEsperar && idActual && (
        <EsperandoFirmaModal
          apiFetch={apiFetch}
          consultaId={idActual}
          onCerrar={() => setFirmaModalEsperar(false)}
          onFirmada={handleFirmadaDesdeOtroDevice}
        />
      )}

      {dialog}
      {alertDialog}
      {anulando && <AnularConsultaDialog onConfirmar={handleAnular} onCancelar={() => setAnulando(false)} />}
    </div>
  )
}

/* ─── HistoriaClinica ────────────────────────────────────────── */

/** Diálogo para anular una consulta: motivo obligatorio. onConfirmar devuelve un mensaje de error o null. */
export function AnularConsultaDialog({ onConfirmar, onCancelar }) {
  const [motivo, setMotivo]   = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError]     = useState(null)

  async function confirmar() {
    if (!motivo.trim()) { setError('Indicá el motivo de la anulación.'); return }
    setEnviando(true); setError(null)
    const err = await onConfirmar(motivo.trim())
    setEnviando(false)
    if (err) setError(err)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      onClick={onCancelar}>
      <div style={{ background: T.white, border: `1px solid ${T.gray1}`, padding: '28px 32px', maxWidth: 420, width: '90%', display: 'flex', flexDirection: 'column', gap: 14, borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}
        onClick={e => e.stopPropagation()}>
        <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 600, color: T.black }}>Anular consulta</span>
        <span style={{ fontFamily: T.font, fontSize: 13, color: T.gray3, lineHeight: 1.5 }}>
          La consulta no se borra: queda en la historia clínica marcada como anulada, con el motivo que indiques.
          Su ingreso deja de contar en finanzas. Esta acción no se puede deshacer.
        </span>
        <textarea autoFocus value={motivo} onChange={e => setMotivo(e.target.value)} maxLength={500} rows={3}
          placeholder="Motivo (ej. cargada por error en otro paciente)"
          style={{ fontFamily: T.font, fontSize: 14, padding: '10px 12px', border: `1px solid ${error ? '#c00' : T.gray1}`, borderRadius: 8, resize: 'vertical', outline: 'none', color: T.black }} />
        {error && <span style={{ fontFamily: T.font, fontSize: 12, color: '#c00' }}>{error}</span>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Btn variant="outline" onClick={onCancelar}>Cancelar</Btn>
          <Btn variant="destructive" onClick={confirmar} disabled={enviando}>{enviando ? 'Anulando…' : 'Anular consulta'}</Btn>
        </div>
      </div>
    </div>
  )
}

/* ─── VistaEditarConsultaDesdeFinanzas ───────────────────────────
 * Puente Finanzas → Movimientos → click en consulta pendiente.
 * Trae la consulta por id y monta VistaNuevaConsulta en modo edición.
 * onVolver siempre lleva de vuelta a Finanzas.
 */
export function VistaEditarConsultaDesdeFinanzas({ apiFetch, consultaEditarInicial, usuario, onVolver }) {
  const [consulta,   setConsulta]   = useState(null)
  const [pacienteId, setPacienteId] = useState(null)
  const [error,      setError]      = useState(null)

  useEffect(() => {
    if (!consultaEditarInicial?.consultaId) { onVolver?.(); return }
    let cancelled = false
    apiFetch(`/consultas/${consultaEditarInicial.consultaId}`).then(async res => {
      if (cancelled) return
      if (res?.ok) {
        const data = await res.json()
        setConsulta(data)
        setPacienteId(data.pacienteId ?? consultaEditarInicial.pacienteId)
      } else {
        setError('No se pudo cargar la consulta')
      }
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consultaEditarInicial?.consultaId])

  if (error) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
        <PageBar>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <BackBtn onClick={onVolver} />
            <PageTitle>Consulta</PageTitle>
          </div>
        </PageBar>
        <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, color: T.red, fontFamily: T.font }}>{error}</div>
      </div>
    )
  }
  if (!consulta) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
        <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
      </div>
    )
  }
  return <VistaNuevaConsulta apiFetch={apiFetch} pacienteId={pacienteId} onVolver={onVolver} usuario={usuario} consulta={consulta} />
}

export function ConsultaCard({ a, fmtMonto, fmtTipo, onEditar, fullWidth = false, hidePaciente = false, selectable = false, selected = false, onToggleSelect }) {
  const [hov, setHov] = useState(false)
  // Source of truth: el estado del ingreso. Antes también chequeábamos a.monto == null como fallback,
  // pero eso causaba que consultas confirmadas vía cobro batch (con consulta.monto null en BD) siguieran
  // pareciendo pendientes en historia clínica.
  const pendiente = a.estadoIngreso === 'PENDIENTE'
  // Si la consulta es por obra social, mostramos el nombre de la OS en vez del label genérico
  // "OBRA SOCIAL" — más útil para el profesional cuando escanea la historia clínica.
  const tipoLabel = a.tipoPago === 'OBRA_SOCIAL' && a.obraSocialNombre
    ? a.obraSocialNombre
    : fmtTipo ? fmtTipo(a.tipoPago) : null
  // En modo seleccionable: click en el card togglea la selección, el borde izquierdo refleja "seleccionado" en negro.
  const handleClick = selectable ? onToggleSelect : onEditar
  const borderLeftColor = selectable
    ? (selected ? T.black : (hov ? T.black : T.gray1))
    : (pendiente ? '#b45309' : hov ? T.black : T.gray1)
  return (
    <div
      onClick={handleClick}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ width: fullWidth ? '100%' : 240, boxSizing: 'border-box', borderTop: hov ? `1px solid ${T.black}` : `1px solid ${T.gray1}`, borderRight: hov ? `1px solid ${T.black}` : `1px solid ${T.gray1}`, borderBottom: hov ? `1px solid ${T.black}` : `1px solid ${T.gray1}`, borderLeft: `3px solid ${borderLeftColor}`, background: T.white, padding: 14, display: 'flex', flexDirection: 'column', gap: 6, transition: 'border-color 0.15s, box-shadow 0.15s', borderRadius: 8, boxShadow: hov ? '0 2px 12px rgba(0,0,0,0.07)' : '0 1px 3px rgba(0,0,0,0.04)', cursor: 'pointer' }}
    >
      {!hidePaciente && (
        <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.04em', color: T.black, fontFamily: T.font, lineHeight: 1.3 }}>
          {capitalizar(a.pacienteApellido)}, {capitalizar(a.pacienteNombre)}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'stretch' }}>
        {/* Columna izquierda: descripción, consultorio, fecha */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
          {a.descripcion && (
            <div style={{ fontSize: 12, color: T.gray4, fontFamily: T.font, lineHeight: 1.4, letterSpacing: '0.02em' }}>
              {a.descripcion}
            </div>
          )}
          <div style={{ flex: 1 }} />
          {a.consultorioNombre && (
            <div style={{ fontSize: 12, letterSpacing: '0.06em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>{capitalizar(a.consultorioNombre)}</div>
          )}
          <div style={{ fontSize: 13, fontWeight: 700, color: T.black, fontFamily: T.font, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>{fmtFecha(a.fecha || a.dateCreated)}</div>
        </div>

        {/* Columna derecha: monto + indicador (checkbox en modo seleccionable, "Cobro pendiente" en modo normal) */}
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end', textAlign: 'right', gap: 6 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            {selectable
              ? <input type="checkbox" checked={selected} readOnly
                  onClick={e => e.stopPropagation()}
                  style={{ cursor: 'pointer', width: 18, height: 18 }} />
              : pendiente
                ? <span style={{ fontFamily: T.mono, fontSize: 12, color: '#b45309', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Cobro pendiente</span>
                : a.monto != null
                  ? <span style={{ fontSize: 13, fontWeight: 500, color: T.black, fontFamily: T.font }}>{fmtMonto(a.monto)}</span>
                  : null
            }
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
            {tipoLabel && (
              <span style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, fontFamily: T.font }}>{tipoLabel}</span>
            )}
            {/* En modo seleccionable (pendientes-por-os), mostrar el coseguro ya cobrado como info auxiliar.
                NO afecta al monto del cobro batch — es solo para que el profesional recuerde qué entró del paciente. */}
            {selectable && a.tipoPago === 'OBRA_SOCIAL' && a.monto != null && Number(a.monto) > 0 && (
              <span title="El paciente ya pagó este coseguro. No se suma al cobro de la obra social."
                style={{ fontFamily: T.mono, fontSize: 12, color: '#15803d', letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap', background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: 4, padding: '2px 6px' }}>
                Coseguro {fmtMonto ? fmtMonto(a.monto) : a.monto}
              </span>
            )}
            {a.cobroObraSocialId && (
              <span title="Esta consulta fue cobrada dentro de un pago de obra social"
                style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap', background: T.gray2, border: `1px solid ${T.gray1}`, borderRadius: 4, padding: '2px 6px' }}>
                Cobrada por OS
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── VistaEstudios ──────────────────────────────────────────── */
