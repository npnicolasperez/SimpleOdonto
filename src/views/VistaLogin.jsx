import { Building2, ClipboardList, ScanLine, Users } from 'lucide-react'
import { T } from '../lib/theme.js'
import { useIsMobile } from '../lib/hooks.js'
import { useEffect, useRef, useState } from 'react'
import { API_URL, TURNSTILE_SITEKEY } from '../lib/config.js'
import { fetchTracked } from '../lib/loading.jsx'
import { fmtPrecio } from '../lib/format.js'
import { GoogleLogin } from '@react-oauth/google'
import { Btn, ErrorMsg, FieldLabel, Logo } from '../components/ui.jsx'
export const FEATURES = [
  { icon: Users,         label: 'Pacientes y odontogramas'              },
  { icon: ScanLine,      label: 'Estudios de imágenes radiográficas'    },
  { icon: ClipboardList, label: 'Historia clínica y consultas'          },
  { icon: Building2,     label: 'Obras sociales y consultorios'         },
]

export function LoginLogo({ dark, size = 18 }) {
  const iS = Math.round(size * 1.9)
  const rS = Math.round(iS * 0.28)
  const fS = Math.round(iS * 0.5)
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, userSelect: 'none' }}>
      <div style={{ width: iS, height: iS, background: dark ? T.white : T.black, borderRadius: rS, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: fS, color: dark ? T.black : T.white, letterSpacing: '-0.02em', lineHeight: 1 }}>hD</span>
      </div>
      <span style={{ fontFamily: T.font, fontSize: size, letterSpacing: '-0.02em', lineHeight: 1 }}>
        <span style={{ fontWeight: 300, color: dark ? '#444' : T.gray3 }}>hola</span><span style={{ fontWeight: 700, color: dark ? T.white : T.black }}>Doc</span>
      </span>
    </div>
  )
}

// ── Precios de los planes (fuente de verdad del front) ──
// Cambiar acá si actualiza el pricing. El back tiene su propia copia en AdminNotificationService.
export const PLAN_MENSUAL_PRECIO = 28900

export const PLAN_ANUAL_PRECIO   = 21900

export const PLAN_ANUAL_TOTAL    = PLAN_ANUAL_PRECIO * 12

export const PLAN_AHORRO_PCT     = Math.round((1 - PLAN_ANUAL_PRECIO / PLAN_MENSUAL_PRECIO) * 100)

export function VistaLogin({ onLogin }) {
  const isMobile = useIsMobile()
  const [cargando,        setCargando]        = useState(false)
  const [error,           setError]           = useState(null)
  const [modo,            setModo]            = useState('landing') // 'landing' | 'login' | 'registro' | 'exito' | 'guia' | 'guia-exito'
  const [form,            setForm]            = useState({ nombre: '', apellido: '', email: '', confirmarEmail: '' })
  const [guiaForm,        setGuiaForm]        = useState({ email: '', whatsapp: '' })
  const [turnstileToken,  setTurnstileToken]  = useState(null)
  const [faqAbierta,      setFaqAbierta]      = useState(null)
  const [planAnual,       setPlanAnual]       = useState(true)
  const turnstileRef      = useRef(null)
  const turnstileWidgetId = useRef(null)

  useEffect(() => {
    if (modo !== 'registro' && modo !== 'guia') return
    let cancelled = false
    const tryRender = () => {
      if (cancelled) return
      if (window.turnstile && turnstileRef.current && turnstileWidgetId.current === null) {
        turnstileWidgetId.current = window.turnstile.render(turnstileRef.current, {
          sitekey:            TURNSTILE_SITEKEY,
          callback:           (token) => setTurnstileToken(token),
          'error-callback':   () => setTurnstileToken(null),
          'expired-callback': () => setTurnstileToken(null),
          theme:              'light',
        })
      } else if (!window.turnstile) {
        setTimeout(tryRender, 150)
      }
    }
    tryRender()
    return () => {
      cancelled = true
      if (window.turnstile && turnstileWidgetId.current !== null) {
        try { window.turnstile.remove(turnstileWidgetId.current) } catch {}
        turnstileWidgetId.current = null
      }
      setTurnstileToken(null)
    }
  }, [modo])

  // Cerrar modal con Escape
  useEffect(() => {
    if (modo === 'landing') return
    const onKey = (e) => { if (e.key === 'Escape') { setModo('landing'); setError(null) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modo])

  // Lock scroll cuando hay modal abierto
  useEffect(() => {
    if (modo === 'landing') return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [modo])

  async function handleGoogleSuccess(credentialResponse) {
    setError(null); setCargando(true)
    try {
      const payload = JSON.parse(atob(credentialResponse.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
      const res = await fetchTracked(`${API_URL}/auth/google`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: credentialResponse.credential }) })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Error al iniciar sesión con Google'); return }
      onLogin({ ...data, foto: payload.picture })
    } catch { setError('No se pudo conectar con el servidor') }
    finally { setCargando(false) }
  }

  async function handleRegistro(e) {
    e.preventDefault()
    const emailNorm = form.email.trim().toLowerCase()
    if (!emailNorm.endsWith('@gmail.com')) {
      setError('El email debe ser una cuenta @gmail.com'); return
    }
    if (emailNorm !== form.confirmarEmail.trim().toLowerCase()) {
      setError('Los emails no coinciden'); return
    }
    if (!turnstileToken) { setError('Completá la verificación anti-bot'); return }
    setError(null); setCargando(true)
    try {
      const { confirmarEmail: _ignored, ...payload } = form
      const res = await fetchTracked(`${API_URL}/auth/registro`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ ...payload, turnstileToken, plan: planAnual ? 'ANUAL' : 'MENSUAL' }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Error al crear la cuenta')
        if (window.turnstile && turnstileWidgetId.current !== null) {
          window.turnstile.reset(turnstileWidgetId.current)
        }
        setTurnstileToken(null)
        return
      }
      setModo('exito')
    } catch { setError('No se pudo conectar con el servidor') }
    finally { setCargando(false) }
  }

  async function handleSolicitarGuia(e) {
    e.preventDefault()
    if (!guiaForm.email.trim() || !guiaForm.whatsapp.trim()) { setError('Completá email y WhatsApp'); return }
    if (!turnstileToken) { setError('Completá la verificación anti-bot'); return }
    setError(null); setCargando(true)
    try {
      const res = await fetchTracked(`${API_URL}/auth/solicitar-guia`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: guiaForm.email.trim(), whatsapp: guiaForm.whatsapp.trim(), turnstileToken }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'No pudimos enviar tu solicitud')
        if (window.turnstile && turnstileWidgetId.current !== null) {
          window.turnstile.reset(turnstileWidgetId.current)
        }
        setTurnstileToken(null)
        return
      }
      setModo('guia-exito')
    } catch { setError('No se pudo conectar con el servidor') }
    finally { setCargando(false) }
  }

  // Estilos compartidos
  const inputStyle = {
    width: '100%', padding: '11px 14px',
    border: `1.5px solid ${T.gray1}`, borderRadius: 8,
    fontFamily: T.font, fontSize: 13, color: T.black,
    background: T.white, outline: 'none',
    transition: 'border-color 0.18s',
    boxSizing: 'border-box',
  }
  const labelStyle = {
    display: 'block', fontFamily: T.font, fontSize: 13, fontWeight: 600,
    color: '#555', marginBottom: 7,
  }

  const abrirLogin    = () => { setModo('login');    setError(null) }
  const abrirGuia     = () => { setModo('guia');     setError(null); setGuiaForm({ email: '', whatsapp: '' }) }
  const abrirRegistro = () => { setModo('registro'); setError(null); setForm({ nombre: '', apellido: '', email: '', confirmarEmail: '' }) }
  const cerrarModal = () => { setModo('landing'); setError(null) }
  const scrollA = (id) => (e) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const irAPrecio = () => {
    setModo('landing')
    setError(null)
    setTimeout(() => document.getElementById('precio')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  // ── Contenido de las secciones ──────────────────────────────────
  const features = [
    {
      title: 'Agenda de turnos',
      desc:  'Sincronizada con Google Calendar. Nunca más un turno olvidado ni superpuesto.',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <path d="M16 2v4M8 2v4M3 10h18"/>
        </svg>
      ),
    },
    {
      title: 'Historia clínica digital',
      desc:  'Cada consulta, indicación y estudio del paciente en un solo perfil. Con odontograma para odontología.',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <path d="M14 2v6h6M9 13h6M9 17h4"/>
        </svg>
      ),
    },
    {
      title: 'Cobros y finanzas claros',
      desc:  'Ingresos, egresos, cobros pendientes y por obra social. Sabés cuánto ganás realmente.',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18"/>
          <path d="M7 15l4-4 4 4 5-6"/>
        </svg>
      ),
    },
    {
      title: 'Estudios y radiografías',
      desc:  'Subí, anotá y compartí estudios con tus pacientes desde cualquier dispositivo.',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <circle cx="9" cy="9" r="2"/>
          <path d="M21 15l-5-5L5 21"/>
        </svg>
      ),
    },
  ]

  const pasosDemo = [
    { title: 'Solicitá el demo',        desc: 'Desde el botón "Probá HolaDoc gratis", dejás tu mail y WhatsApp.' },
    { title: 'Te enviamos el link',     desc: 'Recibís por mail el acceso a la guía visual + demo interactiva con datos de ejemplo.' },
    { title: 'Explorás cuando quieras', desc: 'Sin registrarte, sin cargar tus datos, sin tarjeta y sin límite de tiempo.' },
  ]

  const pasosSuscripcion = [
    { title: 'Elegí tu plan',      desc: 'Mensual o anual desde la sección de precios.' },
    { title: 'Solicitá tu cuenta', desc: 'Completás tus datos con el plan elegido y enviás el formulario.' },
    { title: 'Pagá con seguridad', desc: 'Te enviamos por mail el link de Mercado Pago. Cuando confirmemos el cobro, activamos tu cuenta.',
      icon: <img src="/landing/mp-logo-sin-fondo.png" alt="Mercado Pago" style={{ height: 18, width: 'auto', display: 'inline-block', verticalAlign: 'middle', marginLeft: 8 }} /> },
    { title: 'Empezás a usarlo',   desc: 'Ingresás con Google y arrancás a trabajar con tus pacientes reales.' },
  ]

  const faqs = [
    { q: '¿Qué es HolaDoc?',                    a: 'Un sistema web para que profesionales de la salud gestionen sus turnos, pacientes, historia clínica y finanzas desde un solo lugar, sin necesidad de instalar nada.' },
    { q: '¿Cuánto cuesta?',                     a: `$${fmtPrecio(PLAN_MENSUAL_PRECIO)}/mes en plan mensual, o $${fmtPrecio(PLAN_ANUAL_PRECIO)}/mes si contratás por año (ahorrás ~${PLAN_AHORRO_PCT}%). Un solo plan que incluye todas las funcionalidades sin límites, con soporte por mail y WhatsApp. Además tenés 7 días de prueba gratis para conocer el sistema sin cargo.` },
    { q: '¿Para quién está dirigido?',          a: 'Para cualquier profesional de la salud que atienda pacientes: odontólogos, kinesiólogos, psicólogos, nutricionistas, médicos generalistas, entre otros. Las funciones específicas como el odontograma aparecen solo si tu especialidad lo requiere.' },
  ]

  const showModal = modo !== 'landing'

  return (
    <div style={{ minHeight: '100vh', width: '100%', background: T.white, color: T.black, fontFamily: T.font }}>
      <style>{`
        @keyframes soPulse { 0%,100% { opacity: 1 } 50% { opacity: .25 } }
        @keyframes soFadeUp { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
      `}</style>

      {/* ── TOP BAR STICKY ────────────────────────────────────── */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(255,255,255,0.82)',
        backdropFilter: 'saturate(180%) blur(14px)',
        WebkitBackdropFilter: 'saturate(180%) blur(14px)',
        borderBottom: `1px solid ${T.gray1}`,
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, padding: isMobile ? '12px 20px' : '16px 40px' }}>
          <LoginLogo size={16} />
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 20 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, lineHeight: 1.3 }}>
              {!isMobile && <span style={{ color: T.gray4 }}>¿Ya probaste HolaDoc y querés crear tu cuenta?</span>}
              <button onClick={irAPrecio}
                style={{ background: 'none', border: 'none', padding: 0, color: T.black, fontFamily: T.font, fontSize: 13, fontWeight: 700, cursor: 'pointer', textDecoration: 'underline', whiteSpace: 'nowrap' }}>
                Solicitar acceso
              </button>
            </div>
            <button onClick={abrirLogin}
              style={{ background: T.black, color: T.white, border: 'none', borderRadius: 100, padding: '9px 18px', fontFamily: T.font, fontSize: 13, fontWeight: 700, cursor: 'pointer', transition: 'transform 0.15s', whiteSpace: 'nowrap' }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)' }}>
              Iniciar sesión
            </button>
          </div>
        </div>
      </header>

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section style={{ padding: isMobile ? '48px 20px 60px' : '80px 40px 100px', background: T.white }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.05fr 1fr', gap: isMobile ? 44 : 64, alignItems: 'start' }}>
          <div style={{ animation: 'soFadeUp 0.45s ease' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: T.gray2, border: `1px solid ${T.gray1}`, borderRadius: 100, padding: '5px 12px', fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 18 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: T.black, animation: 'soPulse 2s ease infinite' }} />
              Gestión clínica · Simple
            </div>
            <h1 style={{ margin: 0, fontSize: isMobile ? 34 : 54, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.035em', color: T.black }}>
              Ordená tu consultorio en un solo lugar
            </h1>
            <p style={{ margin: '20px 0 0', fontSize: isMobile ? 15 : 17.5, lineHeight: 1.55, color: T.gray4, maxWidth: 540 }}>
              Turnos, historia clínica, cobros y estudios — todo en HolaDoc. Sin planillas, sin cuadernos, sin perder tiempo.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center', marginTop: 32 }}>
              <button onClick={abrirGuia}
                style={{ background: T.black, color: T.white, border: `1.5px solid ${T.black}`, borderRadius: 12, padding: '15px 26px', fontFamily: T.font, fontSize: 15, fontWeight: 700, cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s', boxShadow: '0 4px 14px rgba(0,0,0,0.15)' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 22px rgba(0,0,0,0.22)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.15)' }}>
                Probá HolaDoc gratis
              </button>
              <a href="#features" onClick={scrollA('features')}
                style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, color: T.black, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                Ver cómo funciona ↓
              </a>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: isMobile ? 12 : 24, marginTop: 28, fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }}>
              <span>· Sin tarjeta de crédito</span>
              <span>· Cancelás cuando quieras</span>
            </div>
          </div>

          {/* HERO VISUAL — desktop + mobile flotante + ejemplo cefalometría */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 32 : 48, width: '100%', animation: 'soFadeUp 0.55s ease' }}>
            {/* 1. Dashboard finanzas con overlay del mobile */}
            <div style={{ position: 'relative' }}>
              <img src="/landing/desktop.png" alt="Panel de finanzas de HolaDoc"
                style={{
                  width: '100%', height: 'auto', display: 'block',
                  borderRadius: 16,
                  boxShadow: '0 24px 60px rgba(0,0,0,0.18), 0 4px 10px rgba(0,0,0,0.08)',
                  border: `1px solid ${T.gray1}`,
                }} />
              {!isMobile && (
                <img src="/landing/mobile.jpeg" alt="Perfil de paciente en HolaDoc"
                  style={{
                    position: 'absolute', bottom: '-8%', left: '-6%',
                    width: '32%', height: 'auto',
                    borderRadius: 18,
                    boxShadow: '0 22px 42px rgba(0,0,0,0.28), 0 4px 10px rgba(0,0,0,0.14)',
                    border: `5px solid ${T.white}`,
                  }} />
              )}
            </div>

            {/* 2. Ejemplo cefalometría — trazado sobre estudios */}
            <div>
              <img src="/guia/ejemplo.png" alt="Análisis cefalométrico realizado sobre una telerradiografía lateral, con planos anatómicos trazados y ángulos medidos"
                style={{
                  width: '100%', height: 'auto', display: 'block',
                  borderRadius: 16,
                  boxShadow: '0 20px 50px rgba(0,0,0,0.16), 0 4px 10px rgba(0,0,0,0.08)',
                  border: `1px solid ${T.gray1}`,
                }} />
              <div style={{ marginTop: 12, fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, textAlign: 'center' }}>
                Trazá líneas y medí ángulos sobre tus estudios
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────────── */}
      <section id="features" style={{ background: T.gray2, padding: isMobile ? '60px 20px' : '100px 40px', borderTop: `1px solid ${T.gray1}`, borderBottom: `1px solid ${T.gray1}` }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 10 }}>Funcionalidades</div>
            <h2 style={{ margin: 0, fontSize: isMobile ? 28 : 38, fontWeight: 800, letterSpacing: '-0.028em', color: T.black }}>Más motivos para elegir HolaDoc</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: 20 }}>
            {features.map((f, i) => (
              <div key={i} style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 18, padding: '28px 26px', display: 'flex', flexDirection: 'column', gap: 14, transition: 'transform 0.18s, box-shadow 0.18s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 12px 30px rgba(0,0,0,0.08)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: T.black, color: T.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {f.icon}
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.015em', color: T.black }}>{f.title}</div>
                <div style={{ fontSize: 14, lineHeight: 1.6, color: T.gray4 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────── */}
      <section style={{ background: T.white, padding: isMobile ? '60px 20px' : '100px 40px' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 10 }}>Empezar</div>
            <h2 style={{ margin: 0, fontSize: isMobile ? 28 : 38, fontWeight: 800, letterSpacing: '-0.028em', color: T.black }}>Cómo funciona</h2>
            <p style={{ margin: '14px auto 0', fontSize: isMobile ? 14.5 : 16, lineHeight: 1.6, color: T.gray4, maxWidth: 560 }}>
              Hay dos formas de arrancar con HolaDoc — elegí la que te venga mejor.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: isMobile ? 24 : 24 }}>

            {/* Track A — Demo sin costo */}
            <div style={{ background: T.gray2, border: `1px solid ${T.gray1}`, borderRadius: 18, padding: isMobile ? '28px 24px' : '32px 28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 8 }}>
                  Sin costo · Sin tarjeta
                </div>
                <div style={{ fontSize: isMobile ? 20 : 22, fontWeight: 800, letterSpacing: '-0.02em', color: T.black }}>
                  Solo querés conocerlo
                </div>
                <div style={{ fontSize: 13.5, color: T.gray4, marginTop: 6, lineHeight: 1.5 }}>
                  Explorá la app antes de decidir, sin compromiso.
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 4 }}>
                {pasosDemo.map((s, i) => (
                  <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', border: `1.5px solid ${T.black}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.font, fontSize: 13, fontWeight: 800, color: T.black, flexShrink: 0, background: T.white }}>
                      {i + 1}
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '-0.015em', color: T.black }}>{s.title}</div>
                      <div style={{ fontSize: 13, lineHeight: 1.55, color: T.gray4, marginTop: 4 }}>{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={abrirGuia}
                style={{ marginTop: 'auto', background: T.black, color: T.white, border: `1.5px solid ${T.black}`, borderRadius: 12, padding: '13px 22px', fontFamily: T.font, fontSize: 14, fontWeight: 700, cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s', boxShadow: '0 4px 14px rgba(0,0,0,0.15)' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 22px rgba(0,0,0,0.22)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.15)' }}>
                Probá HolaDoc gratis
              </button>
            </div>

            {/* Track B — Suscripción */}
            <div style={{ background: T.black, border: `1px solid ${T.black}`, borderRadius: 18, padding: isMobile ? '28px 24px' : '32px 28px', display: 'flex', flexDirection: 'column', gap: 20, color: T.white }}>
              <div>
                <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a3a3a3', marginBottom: 8 }}>
                  Con suscripción
                </div>
                <div style={{ fontSize: isMobile ? 20 : 22, fontWeight: 800, letterSpacing: '-0.02em', color: T.white }}>
                  Querés empezar a usarlo
                </div>
                <div style={{ fontSize: 13.5, color: '#a3a3a3', marginTop: 6, lineHeight: 1.5 }}>
                  Cargá tus pacientes reales y hacé de HolaDoc tu sistema del día a día.
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 4 }}>
                {pasosSuscripcion.map((s, i) => (
                  <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', border: `1.5px solid ${T.white}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T.font, fontSize: 13, fontWeight: 800, color: T.white, flexShrink: 0, background: 'transparent' }}>
                      {i + 1}
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '-0.015em', color: T.white, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span>{s.title}</span>
                        {s.icon}
                      </div>
                      <div style={{ fontSize: 13, lineHeight: 1.55, color: '#c4c4c4', marginTop: 4 }}>{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={irAPrecio}
                style={{ marginTop: 'auto', background: T.white, color: T.black, border: `1.5px solid ${T.white}`, borderRadius: 12, padding: '13px 22px', fontFamily: T.font, fontSize: 14, fontWeight: 700, cursor: 'pointer', transition: 'transform 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)' }}>
                Ver planes →
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* ── PRECIO ───────────────────────────────────────────── */}
      <section id="precio" style={{ background: T.gray2, padding: isMobile ? '60px 20px' : '100px 40px', borderTop: `1px solid ${T.gray1}` }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 10 }}>Precio</div>
            <h2 style={{ margin: 0, fontSize: isMobile ? 28 : 38, fontWeight: 800, letterSpacing: '-0.028em', color: T.black }}>Un plan, todo incluido</h2>
            <p style={{ margin: '14px auto 0', fontSize: isMobile ? 14.5 : 16, lineHeight: 1.6, color: T.gray4, maxWidth: 480 }}>
              Sin niveles ni funcionalidades bloqueadas. Todo lo que ves en HolaDoc lo tenés desde el primer día.
            </p>
          </div>

          <div style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 20, padding: isMobile ? '32px 24px' : '44px 40px', boxShadow: '0 20px 50px rgba(0,0,0,0.08)' }}>

            {/* Toggle Mensual / Anual */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 28 }}>
              <div style={{ background: T.gray2, border: `1px solid ${T.gray1}`, borderRadius: 100, padding: 4, display: 'inline-flex', gap: 2 }}>
                <button onClick={() => setPlanAnual(false)}
                  style={{ background: !planAnual ? T.black : 'transparent', color: !planAnual ? T.white : T.gray4, border: 'none', borderRadius: 100, padding: '8px 18px', fontFamily: T.font, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', transition: 'all 0.18s' }}>
                  Mensual
                </button>
                <button onClick={() => setPlanAnual(true)}
                  style={{ background: planAnual ? T.black : 'transparent', color: planAnual ? T.white : T.gray4, border: 'none', borderRadius: 100, padding: '8px 18px', fontFamily: T.font, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', transition: 'all 0.18s', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  Anual
                  <span style={{ background: '#dcfce7', color: '#16a34a', fontSize: 12, fontWeight: 800, padding: '2px 6px', borderRadius: 100, letterSpacing: '0.02em' }}>-{PLAN_AHORRO_PCT}%</span>
                </button>
              </div>
            </div>

            {/* Precio */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5 }}>Plan HolaDoc completo</div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 4, marginTop: 14 }}>
                <span style={{ fontSize: isMobile ? 26 : 30, fontWeight: 700, color: T.gray4, letterSpacing: '-0.02em' }}>$</span>
                <span style={{ fontSize: isMobile ? 52 : 64, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1, color: T.black }}>
                  {fmtPrecio(planAnual ? PLAN_ANUAL_PRECIO : PLAN_MENSUAL_PRECIO)}
                </span>
              </div>
              <div style={{ fontSize: 13.5, color: T.gray4, marginTop: 6 }}>
                por mes
              </div>
              <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, minHeight: 16 }}>
                {planAnual && (
                  <span>Pagás ${fmtPrecio(PLAN_ANUAL_TOTAL)} una vez y te olvidás por el resto del año</span>
                )}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span>Pago seguro con Mercado Pago</span>
                  <img src="/landing/mp-logo.png" alt="Mercado Pago" style={{ height: 16, width: 'auto', display: 'inline-block' }} />
                </div>
              </div>
            </div>

            {/* Features incluidas */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 32, marginBottom: 32, maxWidth: 400, marginLeft: 'auto', marginRight: 'auto' }}>
              {[
                'Pacientes ilimitados',
                'Turnos sincronizados con Google Calendar',
                'Historia clínica + odontograma para odontología',
                'Cobros, ingresos y egresos con reportes',
                'Estudios con anotaciones (radiografías, cefalometría)',
                'Soporte por mail y WhatsApp',
              ].map((f, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 14, color: T.black, lineHeight: 1.5 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 2 }}>
                    <circle cx="12" cy="12" r="10" fill={T.black} />
                    <path d="M8 12l3 3 5-6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>{f}</span>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button onClick={abrirRegistro}
                style={{ width: '100%', maxWidth: 320, padding: '14px 26px', background: T.black, color: T.white, border: 'none', borderRadius: 12, fontFamily: T.font, fontSize: 15, fontWeight: 700, cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s', boxShadow: '0 4px 14px rgba(0,0,0,0.15)' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 22px rgba(0,0,0,0.22)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.15)' }}>
                Solicitar acceso
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section style={{ background: T.white, padding: isMobile ? '60px 20px' : '100px 40px', borderTop: `1px solid ${T.gray1}` }}>
        <div style={{ maxWidth: 780, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, marginBottom: 10 }}>Dudas</div>
            <h2 style={{ margin: 0, fontSize: isMobile ? 28 : 38, fontWeight: 800, letterSpacing: '-0.028em', color: T.black }}>Preguntas frecuentes</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {faqs.map((f, i) => {
              const abierta = faqAbierta === i
              return (
                <div key={i} style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 12, overflow: 'hidden' }}>
                  <button onClick={() => setFaqAbierta(abierta ? null : i)}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: '18px 22px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, textAlign: 'left' }}>
                    {f.q}
                    <span style={{ fontSize: 22, color: T.gray4, transform: abierta ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0, lineHeight: 1 }}>+</span>
                  </button>
                  {abierta && (
                    <div style={{ padding: '0 22px 20px', fontSize: 14, lineHeight: 1.65, color: T.gray4 }}>
                      {f.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ────────────────────────────────────────── */}
      <section style={{ background: T.black, color: T.white, padding: isMobile ? '60px 20px' : '100px 40px', textAlign: 'center' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <h2 style={{ margin: 0, fontSize: isMobile ? 28 : 42, fontWeight: 800, letterSpacing: '-0.028em', color: T.white, lineHeight: 1.1 }}>
            ¿Listo para probarlo?
          </h2>
          <p style={{ margin: '18px auto 32px', fontSize: isMobile ? 15 : 16.5, lineHeight: 1.6, color: '#a3a3a3', maxWidth: 520 }}>
            Solicitá acceso en 30 segundos. Te mandamos el link con guía visual + demo interactiva por mail.
          </p>
          <button onClick={abrirGuia}
            style={{ background: T.white, color: T.black, border: 'none', borderRadius: 12, padding: '15px 30px', fontFamily: T.font, fontSize: 15, fontWeight: 700, cursor: 'pointer', transition: 'transform 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)' }}>
            Probá HolaDoc gratis
          </button>
          <div style={{ marginTop: 20, fontSize: 13, color: '#a3a3a3' }}>
            ¿Ya te decidiste?{' '}
            <button onClick={irAPrecio}
              style={{ background: 'none', border: 'none', padding: 0, color: T.white, fontFamily: T.font, fontSize: 13, fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>
              Ver planes →
            </button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────── */}
      <footer style={{ background: T.black, borderTop: '1px solid #1a1a1a', padding: '24px 20px', textAlign: 'center', color: '#9a9a9a', fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em' }}>
        holadocapp.com · para profesionales de la salud
        <div style={{ marginTop: 10, fontFamily: T.font, fontSize: 13, letterSpacing: 0 }}>
          Contacto:{' '}
          <a href="mailto:holadoc.app.contacto@gmail.com" style={{ color: '#d4d4d4', textDecoration: 'underline', textUnderlineOffset: 3 }}>holadoc.app.contacto@gmail.com</a>
        </div>
      </footer>

      {/* ── MODAL (login / registro / guía / éxitos) ─────────── */}
      {showModal && (
        <div onClick={cerrarModal}
          style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 16,
            animation: 'soFadeUp 0.2s ease',
          }}>
          <div onClick={e => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%', maxWidth: 440,
              maxHeight: '92vh', overflowY: 'auto',
              background: T.white,
              border: `1px solid ${T.gray1}`,
              borderRadius: 18,
              padding: isMobile ? '2rem 1.5rem' : '2.5rem',
              boxShadow: '0 24px 70px rgba(0,0,0,0.28)',
            }}>

            {/* Close button */}
            <button onClick={cerrarModal} aria-label="Cerrar"
              style={{ position: 'absolute', top: 10, right: 10, background: 'none', border: 'none', cursor: 'pointer', fontSize: 26, color: T.gray4, lineHeight: 1, padding: '6px 10px', fontFamily: T.font }}>
              ×
            </button>

            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
                <LoginLogo size={20} />
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: T.black, letterSpacing: '-0.01em' }}>
                {modo === 'login'      && 'Iniciar sesión'}
                {modo === 'registro'   && 'Solicitá acceso'}
                {modo === 'exito'      && 'Recibimos tu solicitud'}
                {modo === 'guia'       && 'Probá HolaDoc'}
                {modo === 'guia-exito' && 'Te lo mandamos por mail'}
              </div>
              <div style={{ fontSize: 12.5, color: T.gray3, marginTop: 5, lineHeight: 1.55 }}>
                {modo === 'login'      && 'Ingresá con tu cuenta de Google.'}
                {modo === 'registro'   && 'Completá el formulario y te contactamos para darte acceso anticipado.'}
                {modo === 'exito'      && 'En breve te enviaremos un mail con el link para completar el pago de tu suscripción mensual. Cuando confirmemos tu pago, recibirás un segundo mail avisándote que tu cuenta ya está activa. Desde ese momento vas a poder ingresar con tu cuenta de Google en holadocapp.com.'}
                {modo === 'guia'       && 'Dejanos tu contacto y te mandamos el link para conocer HolaDoc — con guía visual y demo interactiva. Sin compromiso.'}
                {modo === 'guia-exito' && 'Recibimos tu pedido. Te vamos a mandar el link con la guía y el demo por mail en las próximas horas.'}
              </div>
            </div>

            {/* LOGIN */}
            {modo === 'login' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'center', minHeight: 44, marginTop: 8 }}>
                  {cargando
                    ? <span style={{ fontSize: 12, color: T.gray5, fontFamily: T.mono, letterSpacing: '0.1em', alignSelf: 'center' }}>Conectando…</span>
                    : <GoogleLogin onSuccess={handleGoogleSuccess} onError={() => setError('Error al iniciar sesión con Google')} locale="es" text="signin_with" size="large" width="320" />
                  }
                </div>
                {error && <div style={{ marginTop: 12, textAlign: 'center' }}><ErrorMsg>{error}</ErrorMsg></div>}
                <div style={{ marginTop: 24, paddingTop: 20, borderTop: `1px solid ${T.gray1}`, textAlign: 'center' }}>
                  <div style={{ fontSize: 12.5, color: T.gray4, lineHeight: 1.55 }}>
                    ¿Todavía no tenés cuenta?
                  </div>
                  <button type="button" onClick={irAPrecio}
                    style={{ marginTop: 10, background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 13, fontWeight: 700, color: T.black, textDecoration: 'underline' }}>
                    Registrarme
                  </button>
                </div>
              </>
            )}

            {/* REGISTRO */}
            {modo === 'registro' && (
              <form onSubmit={handleRegistro}>
                {/* Selector de plan — mini versión del toggle de la sección de precio. Arranca
                    seteado con la opción que el usuario eligió en el pricing card; puede cambiarla
                    directo desde acá sin volver arriba. */}
                <div style={{ padding: '16px', marginBottom: 18, background: T.gray2, border: `1px solid ${T.gray1}`, borderRadius: 12 }}>
                  <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, textAlign: 'center', marginBottom: 12 }}>
                    Plan seleccionado
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
                    <div style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 100, padding: 3, display: 'inline-flex', gap: 2 }}>
                      <button type="button" onClick={() => setPlanAnual(false)}
                        style={{ background: !planAnual ? T.black : 'transparent', color: !planAnual ? T.white : T.gray4, border: 'none', borderRadius: 100, padding: '6px 14px', fontFamily: T.font, fontSize: 12, fontWeight: 700, cursor: 'pointer', transition: 'all 0.18s' }}>
                        Mensual
                      </button>
                      <button type="button" onClick={() => setPlanAnual(true)}
                        style={{ background: planAnual ? T.black : 'transparent', color: planAnual ? T.white : T.gray4, border: 'none', borderRadius: 100, padding: '6px 14px', fontFamily: T.font, fontSize: 12, fontWeight: 700, cursor: 'pointer', transition: 'all 0.18s', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        Anual
                        <span style={{ background: '#dcfce7', color: '#16a34a', fontSize: 12, fontWeight: 800, padding: '1px 5px', borderRadius: 100, letterSpacing: '0.02em' }}>-{PLAN_AHORRO_PCT}%</span>
                      </button>
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 4 }}>
                      <span style={{ fontSize: 18, fontWeight: 700, color: T.gray4, letterSpacing: '-0.02em' }}>$</span>
                      <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1, color: T.black }}>
                        {fmtPrecio(planAnual ? PLAN_ANUAL_PRECIO : PLAN_MENSUAL_PRECIO)}
                      </span>
                      <span style={{ fontSize: 12, color: T.gray4 }}>/mes</span>
                    </div>
                    {planAnual && (
                      <div style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, marginTop: 6 }}>
                        Pago único de ${fmtPrecio(PLAN_ANUAL_TOTAL)} al año
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                  <div>
                    <label style={labelStyle}>Nombre</label>
                    <input style={inputStyle} value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} placeholder="María" required onFocus={e => e.target.style.borderColor = T.black} onBlur={e => e.target.style.borderColor = T.gray1} />
                  </div>
                  <div>
                    <label style={labelStyle}>Apellido</label>
                    <input style={inputStyle} value={form.apellido} onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))} placeholder="López" required onFocus={e => e.target.style.borderColor = T.black} onBlur={e => e.target.style.borderColor = T.gray1} />
                  </div>
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={labelStyle}>Email de Gmail</label>
                  <input
                    style={{ ...inputStyle, borderColor: (form.email && !form.email.trim().toLowerCase().endsWith('@gmail.com')) ? T.red : T.gray1 }}
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="maria.lopez@gmail.com"
                    pattern=".+@gmail\.com"
                    title="Ingresá una cuenta @gmail.com"
                    required
                    onFocus={e => e.target.style.borderColor = T.black}
                    onBlur={e => { if (!e.target.value || e.target.value.trim().toLowerCase().endsWith('@gmail.com')) e.target.style.borderColor = T.gray1 }}
                  />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={labelStyle}>Confirmar email</label>
                  <input
                    style={{ ...inputStyle, borderColor: (form.confirmarEmail && form.email.trim().toLowerCase() !== form.confirmarEmail.trim().toLowerCase()) ? T.red : T.gray1 }}
                    type="email"
                    value={form.confirmarEmail}
                    onChange={e => setForm(f => ({ ...f, confirmarEmail: e.target.value }))}
                    onPaste={e => e.preventDefault()}
                    placeholder="maria.lopez@gmail.com"
                    required
                  />
                </div>

                <div style={{ marginBottom: 16, padding: '12px 14px', background: '#f0f5ff', border: '1px solid #c7d7ff', borderRadius: 10, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285f4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34a853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#fbbc05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#ea4335"/>
                  </svg>
                  <div style={{ fontSize: 12, color: T.gray4, lineHeight: 1.55 }}>
                    <strong style={{ color: T.black, fontWeight: 700 }}>HolaDoc funciona solo con cuentas de Google.</strong>{' '}
                    Usamos el ecosistema de Google (login sin contraseñas + sincronización con Google Calendar para tus turnos + acceso desde cualquier dispositivo) para que tengas la mejor experiencia posible sin recordar credenciales.
                  </div>
                </div>

                <div ref={turnstileRef} style={{ display: 'flex', justifyContent: 'center', marginBottom: 12, minHeight: 65 }} />

                {error && <div style={{ marginBottom: 10 }}><ErrorMsg>{error}</ErrorMsg></div>}

                <button type="submit" disabled={cargando || !turnstileToken} style={{ width: '100%', padding: '13px', background: T.black, color: T.white, border: 'none', borderRadius: 10, fontFamily: T.font, fontWeight: 700, fontSize: 13.5, cursor: (cargando || !turnstileToken) ? 'not-allowed' : 'pointer', opacity: (cargando || !turnstileToken) ? 0.5 : 1, transition: 'opacity 0.15s' }}>
                  {cargando ? 'Enviando…' : 'Solicitar acceso'}
                </button>

                <button type="button" onClick={cerrarModal} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', margin: '14px 0 0', background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray3 }}>
                  ← Volver al inicio
                </button>
              </form>
            )}

            {/* GUÍA */}
            {modo === 'guia' && (
              <form onSubmit={handleSolicitarGuia}>
                <div style={{ marginBottom: 14 }}>
                  <label style={labelStyle}>Email</label>
                  <input style={inputStyle} type="email" value={guiaForm.email} onChange={e => setGuiaForm(f => ({ ...f, email: e.target.value }))} placeholder="maria@consultorio.com" required onFocus={e => e.target.style.borderColor = T.black} onBlur={e => e.target.style.borderColor = T.gray1} />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={labelStyle}>WhatsApp</label>
                  <input style={inputStyle} type="tel" value={guiaForm.whatsapp} onChange={e => setGuiaForm(f => ({ ...f, whatsapp: e.target.value }))} placeholder="+54 351 555 5555" required onFocus={e => e.target.style.borderColor = T.black} onBlur={e => e.target.style.borderColor = T.gray1} />
                </div>

                <div ref={turnstileRef} style={{ display: 'flex', justifyContent: 'center', marginBottom: 12, minHeight: 65 }} />

                {error && <div style={{ marginBottom: 10 }}><ErrorMsg>{error}</ErrorMsg></div>}

                <button type="submit" disabled={cargando || !turnstileToken} style={{ width: '100%', padding: '13px', background: T.black, color: T.white, border: 'none', borderRadius: 10, fontFamily: T.font, fontWeight: 700, fontSize: 13.5, cursor: (cargando || !turnstileToken) ? 'not-allowed' : 'pointer', opacity: (cargando || !turnstileToken) ? 0.5 : 1, transition: 'opacity 0.15s' }}>
                  {cargando ? 'Enviando…' : 'Enviarme la guía'}
                </button>

                <button type="button" onClick={cerrarModal} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', margin: '14px 0 0', background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray3 }}>
                  ← Volver al inicio
                </button>
              </form>
            )}

            {/* GUÍA ÉXITO */}
            {modo === 'guia-exito' && (
              <div style={{ marginTop: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: T.black, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M5 12l5 5L20 7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                </div>
                <button type="button" onClick={() => { setGuiaForm({ email: '', whatsapp: '' }); cerrarModal() }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray3 }}>
                  ← Volver al inicio
                </button>
              </div>
            )}

            {/* REGISTRO ÉXITO */}
            {modo === 'exito' && (
              <div style={{ marginTop: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: T.black, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M5 12l5 5L20 7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                </div>
                <a href="https://mail.google.com/mail/u/0/#inbox" target="_blank" rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', padding: '12px 16px', background: T.white, border: `1.5px solid ${T.gray1}`, borderRadius: 10, textDecoration: 'none', color: T.black, fontFamily: T.font, fontSize: 13.5, fontWeight: 700, cursor: 'pointer', transition: 'border-color 0.15s, box-shadow 0.15s', boxSizing: 'border-box' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = T.black; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = T.gray1; e.currentTarget.style.boxShadow = 'none' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                    <path d="M22 5.5v13a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-13" stroke="#5f6368" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M2 5.5 12 13l10-7.5" stroke="#5f6368" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M12 13 3.2 4.5A2 2 0 0 1 4.6 4h14.8a2 2 0 0 1 1.4.5L12 13z" fill="#ea4335"/>
                  </svg>
                  Abrir Gmail
                  <span style={{ fontSize: 14, marginLeft: 2, opacity: 0.6 }}>↗</span>
                </a>
                <button type="button" onClick={() => { setForm({ nombre: '', apellido: '', email: '', confirmarEmail: '' }); cerrarModal() }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', marginTop: 12, background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray3 }}>
                  ← Volver al inicio
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── VistaCompletarPerfil ───────────────────────────────────── */

export function VistaCompletarPerfil({ token, onLogin, onLogout }) {
  const [form,           setForm]           = useState({ especialidadId: '' })
  const [especialidades, setEspecialidades] = useState([])
  const [cargando,       setCargando]       = useState(false)
  const [error,          setError]          = useState(null)

  useEffect(() => {
    fetchTracked(`${API_URL}/especialidades`)
      .then(r => r.json())
      .then(data => Array.isArray(data) ? setEspecialidades(data) : [])
      .catch(() => {})
  }, [])

  function handleChange(e) { const { name, value } = e.target; setForm(prev => ({ ...prev, [name]: value })) }

  async function handleSubmit(e) {
    e.preventDefault(); setError(null); setCargando(true)
    try {
      const res = await fetchTracked(`${API_URL}/auth/completar-perfil`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ especialidadId: Number(form.especialidadId) })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Error al guardar el perfil'); return }
      onLogin(data)
    } catch { setError('No se pudo conectar con el servidor') }
    finally { setCargando(false) }
  }

  const selectStyle = { width: '100%', padding: '13px 16px', border: '1px solid #e0e0dc', borderRadius: 10, outline: 'none', background: T.white, fontSize: 15, fontFamily: T.font, color: T.black, boxSizing: 'border-box', cursor: 'pointer', appearance: 'none' }

  return (
    <div style={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
      <div style={{ marginBottom: 8 }}><Logo size={22} /></div>
      <span style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3, marginBottom: 48, fontFamily: T.mono }}>
        Completar perfil profesional
      </span>
      <div style={{ width: 400 }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <FieldLabel>Especialidad *</FieldLabel>
            <select required name="especialidadId" value={form.especialidadId} onChange={handleChange} style={selectStyle}>
              <option value="">Seleccionar…</option>
              {especialidades.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
          </div>
          <ErrorMsg>{error}</ErrorMsg>
          <div style={{ marginTop: 4 }}>
            <Btn type="submit" disabled={cargando} fullWidth>
              {cargando ? 'Guardando…' : 'Guardar y continuar'}
            </Btn>
          </div>
          <button type="button" onClick={onLogout} style={{ background: 'none', border: 'none', fontSize: 12, color: '#6b6b6b', cursor: 'pointer', textDecoration: 'underline', padding: 0, fontFamily: 'Inter, sans-serif', letterSpacing: '0.08em' }}>
            Cancelar
          </button>
        </form>
      </div>
    </div>
  )
}

/* ─── VistaDashboard ─────────────────────────────────────────── */
