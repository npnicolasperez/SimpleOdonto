import { useIsMobile } from '../lib/hooks.js'
import { useCallback, useEffect, useState } from 'react'
import { T } from '../lib/theme.js'
import { Btn, Cargando, ErrorMsg, FabAcciones, FieldLabel, Input, PageBar, PageTitle, SidePanel, useAlert, useConfirm } from '../components/ui.jsx'
import { capitalizar, fmtFechaHora } from '../lib/format.js'
import { IcoDescarga } from './VistaEstudios.jsx'
export const AJUSTES_TABS = [
  { key: 'medios-pago',    label: 'Medios de pago',   endpoint: '/medios-pago',    panelTitulo: 'Nuevo medio de pago', panelTituloEditar: 'Editar medio de pago', addLabel: '+ Agregar medio de pago', msgVacio: 'No hay medios de pago registrados', msgConfirmar: '¿Eliminar este medio de pago?', placeholder: 'Ej: Efectivo, Transferencia, Mercado Pago…', searchPlaceholder: 'Buscar medio de pago…' },
  { key: 'obras-sociales', label: 'Obras sociales',   endpoint: '/obras-sociales', panelTitulo: 'Nueva obra social',   panelTituloEditar: 'Editar obra social',   addLabel: '+ Agregar obra social',   msgVacio: 'No hay obras sociales registradas', msgConfirmar: '¿Eliminar esta obra social?',  placeholder: 'Ej: OSDE, Swiss Medical, IOMA…',      searchPlaceholder: 'Buscar obra social…' },
  { key: 'consultorios',   label: 'Consultorios',     endpoint: '/consultorios',   panelTitulo: 'Nuevo consultorio',   panelTituloEditar: 'Editar consultorio',   addLabel: '+ Agregar consultorio',   msgVacio: 'No hay consultorios registrados',   msgConfirmar: '¿Eliminar este consultorio?',  placeholder: 'Ej: Casa Central, Sucursal Norte…',    searchPlaceholder: 'Buscar consultorio…' },
]

export const TAB_MI_CUENTA = { key: 'cuenta', label: 'Mi cuenta' }

/** Descarga el ZIP con todas las historias clínicas. Devuelve { ok, nombre } o { ok: false, error }. */
export async function descargarTodasHistoriasClinicas(apiFetch) {
  const res = await apiFetch('/cuenta/historias-clinicas.zip')
  if (!res?.ok) {
    const err = await res?.json().catch(() => null)
    return { ok: false, error: err?.error || 'No se pudieron descargar las historias clínicas.' }
  }
  const nombre = `historias-clinicas-${new Date().toISOString().slice(0, 10)}.zip`
  const url = URL.createObjectURL(await res.blob())
  const link = document.createElement('a')
  link.href = url; link.download = nombre; link.click()
  URL.revokeObjectURL(url)
  return { ok: true, nombre }
}

/**
 * Configuración → Mi cuenta: datos de la cuenta, descarga de todas las historias clínicas y
 * solicitud de baja. La baja NO es automática: se registra el pedido, se avisa al admin y la
 * cuenta sigue activa hasta que se procese a mano.
 */
export function VistaMiCuenta({ apiFetch }) {
  const isMobile = useIsMobile()
  const [cuenta, setCuenta]           = useState(null)
  const [error, setError]             = useState(null)
  const [descargando, setDescargando] = useState(false)
  const [msgDescarga, setMsgDescarga] = useState(null)
  const [bajaAbierta, setBajaAbierta] = useState(false)

  const cargar = useCallback(async () => {
    const res = await apiFetch('/cuenta')
    if (!res?.ok) { setError('No se pudieron cargar los datos de la cuenta.'); return }
    setCuenta(await res.json())
  }, [apiFetch])
  useEffect(() => { cargar() }, [cargar])

  async function handleDescargar() {
    setDescargando(true); setMsgDescarga(null)
    const r = await descargarTodasHistoriasClinicas(apiFetch)
    setDescargando(false)
    setMsgDescarga(r.ok ? { ok: true, texto: `Descargado: ${r.nombre}` } : { ok: false, texto: r.error })
    if (r.ok) cargar()
  }

  const card  = { background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 12, padding: isMobile ? 16 : 22, display: 'flex', flexDirection: 'column', gap: 10 }
  const label = { fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }
  const texto = { fontFamily: T.font, fontSize: 14, color: T.gray4, lineHeight: 1.55 }
  const PLANES_CONTRATADOS = { INICIAL: 'Plan Inicial', PROFESIONAL: 'Plan Profesional', CONSULTORIO: 'Plan Consultorio' }
  const PERIODICIDAD = { MENSUAL: 'mensual', ANUAL: 'anual' }
  const nombrePlan = PLANES_CONTRATADOS[cuenta?.planContratado]
  const periodo    = PERIODICIDAD[cuenta?.plan]
  const textoPlan  = nombrePlan ? [nombrePlan, periodo].filter(Boolean).join(' · ') : (periodo ? `Plan ${periodo}` : '')

  if (error) return <div style={{ padding: 32 }}><ErrorMsg>{error}</ErrorMsg></div>
  if (!cuenta) return <Cargando />

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? 16 : '24px 32px 40px' }}>
      <div style={{ maxWidth: 720, display: 'flex', flexDirection: 'column', gap: 16 }}>

        <div style={card}>
          <span style={label}>Mi cuenta</span>
          <div style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, color: T.black }}>{capitalizar(cuenta.nombre)} {capitalizar(cuenta.apellido)}</div>
          <div style={texto}>
            {cuenta.email}
            {cuenta.especialidad && <> · {cuenta.especialidad}</>}
            {textoPlan && <> · {textoPlan}</>}
          </div>
        </div>

        <div style={card}>
          <span style={label}>Historias clínicas</span>
          <div style={{ display: 'flex', alignItems: isMobile ? 'stretch' : 'center', justifyContent: 'space-between', gap: 14, flexDirection: isMobile ? 'column' : 'row' }}>
            <div style={texto}>
              Descargá las historias clínicas de tus {cuenta.cantidadPacientes} pacientes: un PDF por paciente, en un archivo ZIP.
              {cuenta.ultimaExportacionHcEn && <><br /><span style={{ fontSize: 12, color: T.gray5 }}>Última descarga: {fmtFechaHora(cuenta.ultimaExportacionHcEn)}</span></>}
            </div>
            <BtnDescargarTodas onClick={handleDescargar} descargando={descargando} />
          </div>
          {descargando && <div style={{ ...texto, fontSize: 12 }}>Generando el archivo… con muchos pacientes puede tardar hasta un minuto.</div>}
          {msgDescarga && <div style={{ fontFamily: T.font, fontSize: 13, color: msgDescarga.ok ? '#15803d' : '#c00' }}>{msgDescarga.ok ? '✓ ' : ''}{msgDescarga.texto}</div>}
        </div>

        <div style={{ ...card, borderColor: cuenta.bajaSolicitadaEn ? '#f5c27a' : T.gray1 }}>
          <span style={label}>Baja de la cuenta</span>
          {cuenta.bajaSolicitadaEn ? (
            <div style={texto}>
              <strong style={{ color: T.black }}>Solicitaste la baja el {fmtFechaHora(cuenta.bajaSolicitadaEn)}.</strong>{' '}
              Te vamos a contactar para confirmarla. Mientras tanto tu cuenta sigue activa.
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: isMobile ? 'stretch' : 'center', justifyContent: 'space-between', gap: 14, flexDirection: isMobile ? 'column' : 'row' }}>
              <div style={texto}>Si dejás de usar HolaDoc podés pedir la baja de tu cuenta.</div>
              <Btn variant="outline" onClick={() => setBajaAbierta(true)}>Solicitar baja de cuenta</Btn>
            </div>
          )}
        </div>
      </div>

      {bajaAbierta && (
        <PanelSolicitarBaja apiFetch={apiFetch} cantidadPacientes={cuenta.cantidadPacientes}
          onCerrar={() => setBajaAbierta(false)}
          onSolicitada={() => { setBajaAbierta(false); cargar() }} />
      )}
    </div>
  )
}

export function BtnDescargarTodas({ onClick, descargando }) {
  return (
    <button type="button" onClick={onClick} disabled={descargando}
      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, flexShrink: 0, padding: '10px 18px', borderRadius: 100,
        border: `1px solid ${T.black}`, background: T.black, color: T.white, cursor: descargando ? 'default' : 'pointer',
        fontFamily: T.font, fontSize: 13, fontWeight: 600, opacity: descargando ? 0.6 : 1, whiteSpace: 'nowrap' }}>
      <IcoDescarga size={15} />
      {descargando ? 'Generando…' : 'Descargar todas'}
    </button>
  )
}

/**
 * Pedido de baja en 3 pasos: 1) descargar todas las historias clínicas, 2) confirmar con el check
 * (se habilita recién después de descargar), 3) motivo opcional. "Solicitar baja" se habilita con el check.
 */
export function PanelSolicitarBaja({ apiFetch, cantidadPacientes, onCerrar, onSolicitada }) {
  const [descargando, setDescargando] = useState(false)
  const [descargado, setDescargado]   = useState(null)
  const [errorDesc, setErrorDesc]     = useState(null)
  const [confirmo, setConfirmo]       = useState(false)
  const [motivo, setMotivo]           = useState('')
  const [enviando, setEnviando]       = useState(false)
  const [error, setError]             = useState(null)

  async function handleDescargar() {
    setDescargando(true); setErrorDesc(null)
    const r = await descargarTodasHistoriasClinicas(apiFetch)
    setDescargando(false)
    if (r.ok) setDescargado(r.nombre)
    else setErrorDesc(r.error)
  }

  async function handleSolicitar() {
    setEnviando(true); setError(null)
    const res = await apiFetch('/cuenta/solicitar-baja', { method: 'POST', body: JSON.stringify({ motivo, confirmoDescarga: confirmo }) })
    setEnviando(false)
    if (!res?.ok) {
      const err = await res?.json().catch(() => null)
      setError(err?.error || 'No se pudo enviar la solicitud.')
      return
    }
    onSolicitada()
  }

  const paso  = { display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 18, borderBottom: `1px solid ${T.gray1}` }
  const num   = { fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }
  const texto = { fontFamily: T.font, fontSize: 13.5, color: T.gray4, lineHeight: 1.55 }

  return (
    <SidePanel open onClose={onCerrar} title="Solicitar baja de cuenta" width={460}
      footer={<>
        <Btn variant="outline" onClick={onCerrar}>Cancelar</Btn>
        <Btn variant="destructive" onClick={handleSolicitar} disabled={!descargado || !confirmo || enviando}>{enviando ? 'Enviando…' : 'Solicitar baja'}</Btn>
      </>}>
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ ...texto, fontSize: 14, color: T.black, background: '#fff8f0', border: '1px solid #f5c27a', borderRadius: 10, padding: '12px 14px' }}>
          Antes de pedir la baja tenés que descargar las historias clínicas de tus pacientes:
          la ley 26.529 te obliga a conservarlas por un mínimo de 10 años y, una vez procesada la baja, se eliminan de HolaDoc.
        </div>

        <div style={paso}>
          <span style={num}>Paso 1 · Descargar</span>
          <div style={texto}>Un PDF por cada uno de tus {cantidadPacientes} pacientes, en un archivo ZIP.</div>
          <div><BtnDescargarTodas onClick={handleDescargar} descargando={descargando} /></div>
          {descargando && <div style={{ ...texto, fontSize: 12 }}>Generando el archivo… puede tardar hasta un minuto.</div>}
          {descargado && <div style={{ fontFamily: T.font, fontSize: 13, color: '#15803d' }}>✓ Descargado: {descargado}</div>}
          {errorDesc && <ErrorMsg>{errorDesc}</ErrorMsg>}
        </div>

        <div style={{ ...paso, opacity: descargado ? 1 : 0.45 }}>
          <span style={num}>Paso 2 · Confirmar</span>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: descargado ? 'pointer' : 'not-allowed', ...texto, color: T.black }}>
            <input type="checkbox" checked={confirmo} disabled={!descargado} onChange={e => setConfirmo(e.target.checked)} style={{ marginTop: 3 }} />
            Descargué y guardé en un lugar seguro todas las historias clínicas.
          </label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={num}>Paso 3 · Motivo (opcional)</span>
          <textarea value={motivo} onChange={e => setMotivo(e.target.value)} rows={3} maxLength={1000}
            placeholder="Contanos por qué dejás HolaDoc (nos ayuda a mejorar)"
            style={{ fontFamily: T.font, fontSize: 14, padding: '10px 12px', border: `1px solid ${T.gray1}`, borderRadius: 8, resize: 'vertical', outline: 'none', color: T.black }} />
          <div style={{ ...texto, fontSize: 12 }}>
            Tu cuenta sigue activa hasta que confirmemos la baja. Te vamos a contactar por mail.
          </div>
          {error && <ErrorMsg>{error}</ErrorMsg>}
        </div>
      </div>
    </SidePanel>
  )
}

/** maxConsultorios: límite del plan (1 en el Inicial); null = sin límite. */
export function VistaAjustes({ apiFetch, tabInicial, onTabInicialUsada, maxConsultorios = null }) {
  const isMobile = useIsMobile()
  const [tab,     setTab]     = useState(tabInicial || 'medios-pago')
  const [counts,  setCounts]  = useState({})
  const [allData, setAllData] = useState({}) // datos precargados por tab key

  useEffect(() => {
    if (tabInicial) { setTab(tabInicial); onTabInicialUsada?.() }
  }, [tabInicial, onTabInicialUsada])

  // Carga los 3 tabs en paralelo — una sola vez al montar
  useEffect(() => {
    let cancelado = false
    Promise.all(AJUSTES_TABS.map(t => apiFetch(t.endpoint).then(r => r?.ok ? r.json() : null)))
      .then(results => {
        if (cancelado) return
        const c = {}, d = {}
        AJUSTES_TABS.forEach((t, i) => {
          if (Array.isArray(results[i])) { c[t.key] = results[i].length; d[t.key] = results[i] }
        })
        setCounts(c)
        setAllData(d)
      })
    return () => { cancelado = true }
  }, [apiFetch])

  const activo = AJUSTES_TABS.find(t => t.key === tab) ?? AJUSTES_TABS[0]

  function onCountChange(key, next) {
    setCounts(prev => ({ ...prev, [key]: next }))
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
      <div style={{ padding: isMobile ? '20px 16px 4px' : '28px 32px 4px', flexShrink: 0 }}>
        <div style={{ fontFamily: T.font, fontSize: isMobile ? 24 : 30, fontWeight: 700, letterSpacing: '-0.02em', color: T.black, lineHeight: 1.15 }}>
          Configuración
        </div>
        <div style={{ fontFamily: T.font, fontSize: 14, color: T.gray4, marginTop: 6 }}>
          Los catálogos que usás para registrar consultas, cobros y turnos.
        </div>
      </div>

      {/* Tabs */}
      <div style={{ padding: isMobile ? '18px 16px 0' : '22px 32px 0', flexShrink: 0, display: 'flex', gap: isMobile ? 20 : 34, borderBottom: `1px solid ${T.gray1}`, overflowX: 'auto' }}>
        {[...AJUSTES_TABS, TAB_MI_CUENTA].map(t => {
          const active = t.key === tab
          const count = counts[t.key]
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontFamily: T.font, fontSize: 15, fontWeight: active ? 700 : 500,
                letterSpacing: '-0.01em',
                color: active ? T.black : T.gray4,
                padding: '12px 2px 14px',
                borderBottom: active ? `2px solid ${T.black}` : '2px solid transparent',
                marginBottom: -1,
                display: 'flex', alignItems: 'center', gap: 10,
                whiteSpace: 'nowrap',
              }}
            >
              {t.label}
              {count != null && (
                <span style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  minWidth: 22, height: 22, padding: '0 7px',
                  borderRadius: 100,
                  background: active ? T.black : T.gray1,
                  color:      active ? T.white : T.gray4,
                  fontFamily: T.font, fontSize: 12, fontWeight: 700,
                }}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {tab === TAB_MI_CUENTA.key ? <VistaMiCuenta apiFetch={apiFetch} /> : <VistaABMSimple
          key={activo.key}
          apiFetch={apiFetch}
          endpoint={activo.endpoint}
          initialItems={allData[activo.key]}
          panelTitulo={activo.panelTitulo}
          panelTituloEditar={activo.panelTituloEditar}
          addLabel={activo.addLabel}
          msgVacio={activo.msgVacio}
          msgConfirmar={activo.msgConfirmar}
          placeholder={activo.placeholder}
          searchPlaceholder={activo.searchPlaceholder}
          onCountChange={next => onCountChange(activo.key, next)}
          maxItems={activo.key === 'consultorios' ? maxConsultorios : null}
          avisoLimite={maxConsultorios === 1
            ? 'Tu plan Inicial incluye un consultorio. Para sumar otro, pasate al plan Profesional.'
            : `Tu plan incluye hasta ${maxConsultorios} consultorios. Para sumar otro, pasate al plan Profesional.`}
        />}
      </div>
    </div>
  )
}

/**
 * Fila simple de un catálogo — parte de una tarjeta agrupada. Editar + trash aparecen en hover.
 */
export function NombreRow({ item, onEditar, onEliminar, isLast }) {
  const [hov, setHov] = useState(false)
  const readonly = item.sistema === true
  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        padding: '20px 24px',
        borderBottom: isLast ? 'none' : `1px solid ${T.gray1}`,
        background: hov && !readonly ? T.gray2 : T.white,
        transition: 'background 0.1s',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, letterSpacing: '-0.01em', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.nombre}
        </div>
        {readonly && (
          <span title="No se puede editar ni eliminar" style={{ display: 'inline-flex', color: T.gray3, flexShrink: 0 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </span>
        )}
      </div>
      {!readonly && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, opacity: hov ? 1 : 0, transition: 'opacity 0.15s' }}>
          <button onClick={onEditar}
            onMouseEnter={e => { e.stopPropagation(); e.currentTarget.style.color = T.black }}
            onMouseLeave={e => e.currentTarget.style.color = T.gray4}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.gray4, padding: 4, display: 'flex', transition: 'color 0.15s' }}
            title="Editar"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button onClick={onEliminar}
            onMouseEnter={e => { e.stopPropagation(); e.currentTarget.style.color = T.red }}
            onMouseLeave={e => e.currentTarget.style.color = T.gray4}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.gray4, padding: 4, display: 'flex', transition: 'color 0.15s' }}
            title="Eliminar"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </button>
        </div>
      )}
    </div>
  )
}

export function VistaABMSimple({ apiFetch, endpoint, initialItems, titulo, panelTitulo, panelTituloEditar, addLabel, msgVacio, msgConfirmar, placeholder, searchPlaceholder, onCountChange, embedded = true, maxItems = null, avisoLimite = null }) {
  const isMobile = useIsMobile()
  const [items,     setItems]     = useState(initialItems ?? [])
  const [cargando,  setCargando]  = useState(initialItems == null)
  const [error,     setError]     = useState(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [editando,  setEditando]  = useState(null) // { id, nombre } | null
  const [nombre,    setNombre]    = useState('')
  const [guardando, setGuardando] = useState(false)
  const [formErr,   setFormErr]   = useState(null)
  const [buscar,    setBuscar]    = useState('')
  const { openConfirm, dialog }   = useConfirm()
  const { openAlert,   dialog: alertDialog } = useAlert()

  const cargar = useCallback(async () => {
    setCargando(true); setError(null)
    const res = await apiFetch(endpoint)
    if (!res) return
    if (res.ok) {
      const data = await res.json()
      setItems(data)
      onCountChange?.(data.length)
    } else setError('Error al cargar')
    setCargando(false)
  }, [apiFetch, endpoint, onCountChange])

  useEffect(() => {
    if (initialItems != null) return // ya vienen precargados desde VistaAjustes
    cargar()
  }, [cargar, initialItems])

  function abrirNuevo()      { setEditando(null); setNombre(''); setFormErr(null); setPanelOpen(true) }
  function abrirEditar(item) { setEditando(item); setNombre(item.nombre); setFormErr(null); setPanelOpen(true) }
  function cerrarPanel()     { setPanelOpen(false); setEditando(null); setNombre(''); setFormErr(null) }

  async function handleGuardar(e) {
    e.preventDefault()
    if (!nombre.trim()) { setFormErr('El nombre es requerido'); return }
    setFormErr(null); setGuardando(true)
    const url    = editando ? `${endpoint}/${editando.id}` : endpoint
    const method = editando ? 'PUT' : 'POST'
    const res = await apiFetch(url, { method, body: JSON.stringify({ nombre: nombre.trim() }) })
    if (!res) return
    if (res.ok) { cerrarPanel(); cargar() }
    else { const err = await res.json().catch(() => null); setFormErr(err?.error || 'Error al guardar') }
    setGuardando(false)
  }

  async function handleEliminar(id) {
    if (!await openConfirm(msgConfirmar)) return
    const res = await apiFetch(`${endpoint}/${id}`, { method: 'DELETE' })
    if (!res) return
    if (res.ok || res.status === 204) { cargar(); return }
    if (res.status === 409) {
      const body = await res.json().catch(() => null)
      openAlert(body?.error || 'No se puede eliminar porque está en uso.', { title: 'No se puede eliminar' })
      return
    }
    openAlert('Error al eliminar. Intentá de nuevo.', { title: 'Error' })
  }

  const filtrados = buscar.trim()
    ? items.filter(i => i.nombre.toLowerCase().includes(buscar.toLowerCase()))
    : items

  const msgEmpty = buscar.trim() ? 'Sin resultados' : msgVacio
  // Límite del plan: se puede editar y borrar lo cargado, pero no sumar más.
  const enLimite = maxItems != null && !cargando && items.length >= maxItems
  const puedeAgregar = !enLimite

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
      {!embedded && (
        <PageBar>
          <PageTitle>{titulo}</PageTitle>
          {!isMobile && puedeAgregar && <Btn onClick={abrirNuevo}>{addLabel}</Btn>}
        </PageBar>
      )}

      <div style={{ flex: 1, overflow: 'hidden', padding: isMobile ? '12px 16px 96px' : '20px 32px 24px', display: 'flex', flexDirection: 'column' }}>

        {/* Search (+ botón de alta cuando está embebida: sin PageBar no hay otro) */}
        <div style={{ padding: '0 0 18px', display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', border: `1px solid ${T.gray1}`, height: 48, paddingLeft: 18, flex: 1, borderRadius: 12, background: T.white, boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <span style={{ fontSize: 15, color: T.gray3, marginRight: 10, lineHeight: 1 }}>⌕</span>
            <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder={searchPlaceholder || 'Buscar…'}
              style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 14, fontFamily: T.font, color: T.black, letterSpacing: '0.01em', width: '100%', paddingRight: 16 }} />
          </div>
          {!isMobile && embedded && puedeAgregar && <Btn onClick={abrirNuevo}>{addLabel}</Btn>}
        </div>
        {enLimite && avisoLimite && (
          <div style={{ marginBottom: 18, padding: '12px 16px', borderRadius: 12, background: T.white, border: `1px solid ${T.gray1}`, fontFamily: T.font, fontSize: 13, color: T.gray4, lineHeight: 1.5, flexShrink: 0 }}>
            {avisoLimite}
          </div>
        )}

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {cargando ? (
            <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
          ) : filtrados.length === 0 ? (
            <div style={{ background: T.white, borderRadius: 14, border: `1px solid ${T.gray1}`, padding: '48px 24px', textAlign: 'center', fontSize: 12, color: T.gray4, fontFamily: T.font }}>{msgEmpty}</div>
          ) : (
            <div style={{ background: T.white, borderRadius: 14, border: `1px solid ${T.gray1}`, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
              {filtrados.map((item, i) => (
                <NombreRow
                  key={item.id}
                  item={item}
                  isLast={i === filtrados.length - 1}
                  onEditar={() => abrirEditar(item)}
                  onEliminar={() => handleEliminar(item.id)}
                />
              ))}
            </div>
          )}
        </div>

      </div>

      <SidePanel open={panelOpen} onClose={cerrarPanel} title={editando ? (panelTituloEditar || 'Editar') : panelTitulo} width={380}
        footer={<>
          <Btn variant="outline" onClick={cerrarPanel} disabled={guardando}>Cancelar</Btn>
          <Btn onClick={handleGuardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Btn>
        </>}
      >
        <form onSubmit={handleGuardar} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <FieldLabel>Nombre *</FieldLabel>
            <Input required value={nombre} onChange={e => setNombre(e.target.value)} placeholder={placeholder} />
          </div>
          <ErrorMsg>{formErr}</ErrorMsg>
        </form>
      </SidePanel>
      {dialog}
      {alertDialog}

      {isMobile && !panelOpen && puedeAgregar && (
        <FabAcciones acciones={[
          { label: addLabel.replace(/^[+ ]+/, ''), onClick: abrirNuevo, variant: 'primary' },
        ]} />
      )}
    </div>
  )
}

export function VistaEspecialidades({ apiFetch }) {
  return <VistaABMSimple apiFetch={apiFetch} endpoint="/especialidades" titulo="Especialidades" panelTitulo="Nueva especialidad" panelTituloEditar="Editar especialidad" addLabel="+ Agregar" msgVacio="No hay especialidades registradas" msgConfirmar="¿Eliminar esta especialidad?" placeholder="Ej: Ortodoncia, Endodoncia, Periodoncia…" searchPlaceholder="Buscar especialidad…" embedded={false} />
}

export function FilaSimple({ cols, gridCols, onEliminar, compact = false }) {
  const [hov, setHov] = useState(false)
  const [hovT, setHovT] = useState(false)

  if (compact) {
    return (
      <div style={{ padding: '14px 16px', minHeight: 52, display: 'flex', alignItems: 'center', borderBottom: `1px solid ${T.gray2}`, background: T.white }}>
        <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 500, color: T.black, letterSpacing: '0.01em' }}>{cols[0]}</span>
      </div>
    )
  }

  return (
    <div
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: 'grid', gridTemplateColumns: `${gridCols} 40px`, padding: '0 24px', minHeight: 50, alignItems: 'center', borderBottom: `1px solid ${T.gray2}`, background: hov ? T.gray2 : T.white, transition: 'background 0.1s' }}
    >
      {cols.map((val, i) => (
        <span key={i} style={{ fontFamily: T.font, fontSize: 13, fontWeight: i === 0 ? 500 : 400, color: i === 0 ? T.black : T.gray4, letterSpacing: '0.02em' }}>{val}</span>
      ))}
      <button onClick={onEliminar} onMouseEnter={() => setHovT(true)} onMouseLeave={() => setHovT(false)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: hovT ? T.red : T.gray5, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'color 0.15s' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
      </button>
    </div>
  )
}

/* ─── EmptyOrError ───────────────────────────────────────────── */
