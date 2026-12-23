import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { API_URL, GUIA_TOKEN } from './lib/config.js'
import { TopLoader, fetchTracked } from './lib/loading.jsx'
import { T } from './lib/theme.js'
import { VistaCompletarPerfil, VistaLogin } from './views/VistaLogin.jsx'
import { useEsTactil, useIsMobile } from './lib/hooks.js'
import { Btn, Logo, useAlert } from './components/ui.jsx'
import { Menu, X } from 'lucide-react'
import { capitalizar } from './lib/format.js'
import { VistaDashboard } from './views/VistaDashboard.jsx'
import { VistaPacientes } from './views/VistaPacientes.jsx'
import { VistaTurnos } from './views/VistaTurnos.jsx'
import { VistaFinanzas } from './views/VistaFinanzas.jsx'
import { VistaPrecios } from './views/VistaPrecios.jsx'
import { VistaEditarConsultaDesdeFinanzas } from './views/VistaNuevaConsulta.jsx'
import { VistaAjustes, VistaEspecialidades } from './views/VistaAjustes.jsx'
import { FirmaPendienteOverlay } from './components/firma.jsx'

/* ─── constants ─────────────────────────────────────────────── */

// Chunks separados — cada uno solo se descarga cuando el user entra a su ruta correspondiente.
const BienvenidaLanding = lazy(() => import('./BienvenidaLanding.jsx'))

const VistaGuia         = lazy(() => import('./VistaGuia.jsx'))

const DemoApp           = lazy(() => import('./demo/DemoApp.jsx'))

export default function App() {
  const [token,   setToken]   = useState(() => localStorage.getItem('so_token'))
  const [usuario, setUsuario] = useState(() => {
    try { return JSON.parse(localStorage.getItem('so_usuario')) } catch { return null }
  })

  function handleLogin(data) {
    const u = { nombre: data.nombre, apellido: data.apellido, email: data.email, perfilCompleto: data.perfilCompleto !== false, foto: data.foto || null, especialidadNombre: data.especialidadNombre || null, esAdmin: data.esAdmin === true, planContratado: data.planContratado || null }
    localStorage.setItem('so_token', data.token)
    localStorage.setItem('so_usuario', JSON.stringify(u))
    setToken(data.token); setUsuario(u)
  }

  function handleLogout() {
    localStorage.removeItem('so_token'); localStorage.removeItem('so_usuario')
    setToken(null); setUsuario(null)
  }

  // Página pública de guía / documentación — accesible sin login, solo lectura.
  // La URL incluye un token (UUID) para que no sea adivinable. El token vive en
  // VITE_GUIA_TOKEN (Railway) con fallback local. El link se genera en el back y se
  // envía al lead a mano por mail. Además /robots.txt bloquea el path para Google.
  //
  // Estructura de rutas bajo el token:
  //   /bienvenida/{token}         → Landing con 2 CTAs (guía + demo)
  //   /bienvenida/{token}/guia    → Guía visual (VistaGuia)
  //   /bienvenida/{token}/demo    → Demo interactiva (DemoApp)
  //
  // Todo lazy-loaded: cada chunk solo se descarga al entrar a su ruta.
  const tokenBase = `/bienvenida/${GUIA_TOKEN}`
  const path = window.location.pathname
  if (path === tokenBase) {
    return (
      <>
        <TopLoader />
        <Suspense fallback={<div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9a9a9a', fontFamily: T.font }}>Cargando…</div>}>
          <BienvenidaLanding tokenPath={tokenBase} />
        </Suspense>
      </>
    )
  }
  if (path === `${tokenBase}/guia`) {
    return (
      <>
        <TopLoader />
        <Suspense fallback={<div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9a9a9a', fontFamily: T.font }}>Cargando guía…</div>}>
          <VistaGuia />
        </Suspense>
      </>
    )
  }
  if (path === `${tokenBase}/demo` || path.startsWith(`${tokenBase}/demo/`)) {
    return (
      <>
        <TopLoader />
        <Suspense fallback={<div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9a9a9a', fontFamily: T.font }}>Cargando demo…</div>}>
          <DemoApp />
        </Suspense>
      </>
    )
  }
  // Ruta legacy /demo (sin token) — mantengo activa por retrocompatibilidad.
  if (path === '/demo' || path.startsWith('/demo/')) {
    return (
      <>
        <TopLoader />
        <Suspense fallback={<div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9a9a9a', fontFamily: T.font }}>Cargando demo…</div>}>
          <DemoApp />
        </Suspense>
      </>
    )
  }

  let content
  if (!token) content = <VistaLogin onLogin={handleLogin} />
  else if (!usuario?.perfilCompleto) content = <VistaCompletarPerfil token={token} onLogin={handleLogin} onLogout={handleLogout} />
  else content = <MainLayout token={token} usuario={usuario} onLogout={handleLogout} />
  return <><TopLoader />{content}</>
}

/* ─── MainLayout ─────────────────────────────────────────────── */

const NAV_ITEMS = [
  { key: 'dashboard',      label: 'Inicio',        group: 'Uso diario'    },
  { key: 'pacientes',      label: 'Pacientes',     group: 'Uso diario'    },
  { key: 'turnos',         label: 'Turnos',        group: 'Uso diario'    },
  { key: 'finanzas',       label: 'Finanzas',      group: 'Uso diario'    },
  { key: 'ajustes',        label: 'Ajustes',       group: 'Configuración' },
  { key: 'especialidades', label: 'Especialidades', group: 'Configuración', adminOnly: true },
  { key: 'precios',        label: 'Precios',        group: 'Configuración', adminOnly: true },
]

/**
 * Al volver de autorizar Google Calendar, el back redirige con el resultado en la URL
 * (?calendarConectado=true&sincronizados=N&fallidos=M | &syncError=true | ?calendarError=true).
 * Devuelve el aviso a mostrar, o null si no venimos de Google.
 */
function leerResultadoCalendar() {
  const q = new URLSearchParams(window.location.search)
  if (q.get('calendarError') === 'true') {
    return { title: 'No se pudo conectar Google Calendar', message: 'Google no completó la conexión. Probá de nuevo desde el botón "Conectar" en Turnos.' }
  }
  if (q.get('calendarConectado') !== 'true') return null

  const title = '✓ Google Calendar conectado'
  if (q.get('syncError') === 'true') {
    return { title, message: 'No pudimos sincronizar todos tus turnos en este momento. Lo vamos a reintentar automáticamente.' }
  }
  const enviados = parseInt(q.get('sincronizados'), 10) || 0
  const fallidos = parseInt(q.get('fallidos'), 10) || 0
  let message = enviados === 0 ? 'Tus turnos ya estaban al día.'
    : enviados === 1 ? 'Se sincronizó 1 turno.'
    : `Se sincronizaron ${enviados} turnos.`
  if (fallidos > 0) {
    message = `${enviados === 0 ? '' : message + ' '}${fallidos === 1 ? '1 turno no se pudo enviar' : `${fallidos} turnos no se pudieron enviar`}; lo vamos a reintentar automáticamente.`
  }
  return { title, message }
}

export function MainLayout({ token, usuario, onLogout, apiFetch: apiFetchProp, demoMode = false, extraTopBanner = null }) {
  const [resultadoCalendar] = useState(() => demoMode ? null : leerResultadoCalendar())
  const [vista, setVista] = useState(resultadoCalendar ? 'turnos' : 'dashboard')
  const [consultaEditarInicial,  setConsultaEditarInicial]  = useState(null) // { consultaId, pacienteId } | null — set desde Finanzas para editar una consulta pendiente
  const [finanzasMesInicial,     setFinanzasMesInicial]     = useState(null) // { año, mes } | null
  const [finanzasSubVistaInicial, setFinanzasSubVistaInicial] = useState(null) // 'dash' | 'movimientos' | null
  const [turnosFechaInicial,     setTurnosFechaInicial]     = useState(null) // Date | null
  const [ajustesTabInicial,      setAjustesTabInicial]      = useState(null) // 'medios-pago' | 'obras-sociales' | 'consultorios' | null
  const isMobile = useIsMobile()
  const esTactil = useEsTactil()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { openAlert, dialog: alertDialog } = useAlert()
  const [reporteEnviando, setReporteEnviando] = useState(false)

  // Aviso al volver de Google; se limpia la URL para que no reaparezca al recargar.
  useEffect(() => {
    if (!resultadoCalendar) return
    openAlert(resultadoCalendar.message, { title: resultadoCalendar.title })
    window.history.replaceState(null, '', window.location.pathname)
  }, [resultadoCalendar])

  // Auto-cerrar el drawer al pasar a desktop o al navegar
  useEffect(() => { if (!isMobile) setSidebarOpen(false) }, [isMobile])
  useEffect(() => { setSidebarOpen(false) }, [vista])

  // Guard demo: si algún componente intenta navegar a una vista fuera de la whitelist
  // rebotamos a dashboard. Ahora el demo cubre Inicio, Pacientes, Turnos, Estudios, Finanzas y Ajustes.
  const DEMO_VISTAS_PERMITIDAS = new Set(['dashboard', 'pacientes', 'turnos', 'estudios', 'finanzas', 'ajustes'])
  useEffect(() => {
    if (demoMode && !DEMO_VISTAS_PERMITIDAS.has(vista)) {
      setVista('dashboard')
    }
  }, [demoMode, vista])

  function navegar(key) {
    if (key === 'turnos') setTurnosFechaInicial(null)
    setVista(key)
  }

  async function handleGenerarReporte() {
    if (reporteEnviando) return
    setReporteEnviando(true)
    try {
      const res = await apiFetch('/admin/metrics/enviar', { method: 'POST' })
      if (!res) return
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        openAlert(data.message || 'Reporte enviado a los admins configurados.', { title: '✓ Reporte disparado' })
      } else {
        openAlert(data.message || data.error || `Error ${res.status}`, { title: 'No se pudo enviar' })
      }
    } catch {
      openAlert('No se pudo conectar con el servidor.', { title: 'Error' })
    } finally {
      setReporteEnviando(false)
    }
  }

  const apiFetchReal = useCallback(async (path, opts = {}) => {
    const res = await fetchTracked(`${API_URL}${path}`, {
      ...opts,
      headers: { ...(opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), Authorization: `Bearer ${token}`, ...opts.headers },
    })
    if (res.status === 401) { onLogout(); return null }
    return res
  }, [token, onLogout])
  // Modo demo: usa el apiFetch mockeado que le pasa DemoApp. Modo normal: construye el real.
  const apiFetch = apiFetchProp || apiFetchReal

  // Plan de la cuenta (Inicial / Profesional / Consultorio). Viene con el login, pero se vuelve a
  // pedir al abrir la app: si se cambia el plan a mano, se ve sin tener que volver a iniciar sesión.
  // Sin dato (sesiones anteriores a los planes, demo) = todas las funciones.
  const [planContratado, setPlanContratado] = useState(usuario?.planContratado || null)
  useEffect(() => {
    if (demoMode) return
    let cancelado = false
    apiFetch('/cuenta').then(async res => {
      if (cancelado || !res?.ok) return
      const plan = (await res.json().catch(() => null))?.planContratado
      if (!plan || cancelado) return
      setPlanContratado(plan)
      try {
        const guardado = JSON.parse(localStorage.getItem('so_usuario'))
        if (guardado && guardado.planContratado !== plan) localStorage.setItem('so_usuario', JSON.stringify({ ...guardado, planContratado: plan }))
      } catch { /* sin datos guardados: no pasa nada */ }
    })
    return () => { cancelado = true }
  }, [apiFetch, demoMode])
  const esInicial = planContratado === 'INICIAL'
  // El Inicial no incluye Finanzas: si quedó abierta (cambio de plan), vuelve a Inicio.
  useEffect(() => {
    if (esInicial && (vista === 'finanzas' || vista === 'editar-consulta')) setVista('dashboard')
  }, [esInicial, vista])

  return (
    <div style={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column', background: T.white, overflow: 'hidden' }}>

      {extraTopBanner}

      {/* ── global header ── */}
      <header style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: isMobile ? '0 16px' : '0 24px', borderBottom: `1px solid ${T.gray1}`, flexShrink: 0, background: T.white, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {isMobile && (
            <button
              onClick={() => setSidebarOpen(o => !o)}
              aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
              style={{ background: 'none', border: 'none', padding: 11, margin: -7, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.black }}
            >
              {sidebarOpen ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
            </button>
          )}
          <Logo size={16} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {usuario?.foto && <img src={usuario.foto} alt="" referrerPolicy="no-referrer" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />}
          {!isMobile && (
            <span style={{ fontFamily: T.font, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>
              {capitalizar(usuario?.nombre)} {capitalizar(usuario?.apellido)}
            </span>
          )}
        </div>
      </header>

      {/* ── body ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'row', overflow: 'hidden', position: 'relative' }}>

        {/* backdrop (solo mobile + sidebar abierta) */}
        {isMobile && sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', zIndex: 20, animation: 'so-fade 150ms ease-out' }}
          />
        )}
        <style>{`@keyframes so-fade { from { opacity: 0 } to { opacity: 1 } }`}</style>

        {/* sidebar — fija en desktop, drawer en mobile */}
        <aside
          style={{
            width: 220,
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            borderRight: `1px solid ${T.gray1}`,
            background: T.white,
            ...(isMobile ? {
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              zIndex: 30,
              transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
              transition: 'transform 200ms ease-out',
              boxShadow: sidebarOpen ? '2px 0 12px rgba(0,0,0,0.08)' : 'none',
            } : {}),
          }}
        >
          <nav style={{ flex: 1, paddingTop: 16, paddingBottom: 8, overflowY: 'auto' }}>
            {(() => {
              const visibles = NAV_ITEMS
                .filter(({ adminOnly }) => !(adminOnly && !usuario?.esAdmin))
                .filter(({ key }) => !demoMode || DEMO_VISTAS_PERMITIDAS.has(key))
                .filter(({ key }) => !(esInicial && key === 'finanzas'))
              const grupos = []
              const map = new Map()
              for (const it of visibles) {
                const g = it.group ?? ''
                if (!map.has(g)) { map.set(g, []); grupos.push(g) }
                map.get(g).push(it)
              }
              return grupos.map(g => (
                <div key={g} style={{ marginBottom: 8 }}>
                  {g && (
                    <div style={{ padding: '10px 20px 6px', fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3 }}>
                      {g}
                    </div>
                  )}
                  {map.get(g).map(({ key, label }) => (
                    <NavItem key={key} label={label} active={vista === key} onClick={() => navegar(key)} />
                  ))}
                </div>
              ))
            })()}
          </nav>
          <div style={{ padding: '12px 16px', borderTop: `1px solid ${T.gray7}`, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {usuario?.esAdmin && !demoMode && (
              <Btn variant="outline" size="sm" fullWidth onClick={handleGenerarReporte} disabled={reporteEnviando}>
                {reporteEnviando ? 'Enviando…' : 'Generar reporte'}
              </Btn>
            )}
            <Btn variant="outline" size="sm" fullWidth onClick={onLogout}>Cerrar sesión</Btn>
          </div>
        </aside>

        {/* main */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
          {vista === 'dashboard'      && <VistaDashboard apiFetch={apiFetch} usuario={usuario} setVista={setVista} setTurnosFechaInicial={setTurnosFechaInicial} sinFinanzas={esInicial} />}
          {vista === 'pacientes'      && <VistaPacientes apiFetch={apiFetch} onIrAConsultorios={() => { setAjustesTabInicial('consultorios'); setVista('ajustes') }} usuario={usuario} sinEstudios={esInicial} />}
          {vista === 'turnos'         && <VistaTurnos apiFetch={apiFetch} fechaInicial={turnosFechaInicial} usuario={usuario} />}
          {vista === 'finanzas' && !esInicial && <VistaFinanzas apiFetch={apiFetch} mesInicial={finanzasMesInicial} subVistaInicial={finanzasSubVistaInicial} onSubVistaConsumida={() => setFinanzasSubVistaInicial(null)} onIrAConsulta={(consultaId, pacienteId) => { setConsultaEditarInicial({ consultaId, pacienteId }); setFinanzasSubVistaInicial('movimientos'); setVista('editar-consulta') }} />}
          {vista === 'editar-consulta' && !esInicial && <VistaEditarConsultaDesdeFinanzas apiFetch={apiFetch} consultaEditarInicial={consultaEditarInicial} usuario={usuario} onVolver={() => { setConsultaEditarInicial(null); setVista('finanzas') }} />}
          {vista === 'ajustes'        && <VistaAjustes apiFetch={apiFetch} tabInicial={ajustesTabInicial} onTabInicialUsada={() => setAjustesTabInicial(null)} maxConsultorios={esInicial ? 1 : null} />}
          {vista === 'especialidades' && usuario?.esAdmin && <VistaEspecialidades apiFetch={apiFetch} />}
          {vista === 'precios'        && usuario?.esAdmin && <VistaPrecios apiFetch={apiFetch} />}
        </main>
      </div>
      {/* Pantalla de firma: solo en celular/tablet (en la compu se pide, no se firma) y nunca en demo. */}
      {!demoMode && esTactil && <FirmaPendienteOverlay apiFetch={apiFetch} />}
      {alertDialog}
    </div>
  )
}

function NavItem({ label, active, onClick }) {
  const [hov, setHov] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'block',
        width: 'calc(100% - 20px)',
        textAlign: 'left',
        margin: '2px 10px',
        padding: '10px 16px',
        minHeight: 44,   // área táctil mínima (M4)
        fontSize: 14, letterSpacing: '-0.01em',
        fontFamily: T.font, fontWeight: active ? 600 : 500,
        border: 'none',
        borderRadius: 100,
        background: active ? T.black : hov ? T.gray7 : 'none',
        color: active ? T.white : hov ? T.black : T.gray4,
        cursor: 'pointer',
        transition: 'all 0.15s',
      }}
    >
      {label}
    </button>
  )
}

/* ─── shared button component ────────────────────────────────── */
