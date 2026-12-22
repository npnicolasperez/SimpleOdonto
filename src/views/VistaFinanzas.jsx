import { useIsMobile } from '../lib/hooks.js'
import { useCallback, useEffect, useState } from 'react'
import { BackBtn, Btn, EmptyChart, FabAcciones, FechaInput, MontoInput, PageBar, PageTitle, PieChart, useConfirm } from '../components/ui.jsx'
import { MESES_LABEL, capitalizar, fmtFecha, fmtPesos, hoyISO, mesStr } from '../lib/format.js'
import { T } from '../lib/theme.js'
import { DashBarChart } from './VistaDashboard.jsx'
import { ConsultaCard } from './VistaNuevaConsulta.jsx'
export const INGRESO_LIBRE_EMPTY = { descripcion: '', monto: '', tipoPago: 'OTRO', medioPagoId: '', consultorioId: '' }

export const EGRESO_EMPTY = { fecha: new Date().toISOString().slice(0, 10), monto: '', descripcion: '', consultorioId: '' }

export function VistaFinanzas({ apiFetch, onIrAConsulta, mesInicial, subVistaInicial, onSubVistaConsumida }) {
  const isMobile = useIsMobile()
  const hoy = new Date()
  const [año,      setAño]      = useState(mesInicial?.año ?? hoy.getFullYear())
  const [mes,      setMes]      = useState(mesInicial?.mes ?? hoy.getMonth() + 1)
  const [resumen,  setResumen]  = useState(null)
  const [ingresos, setIngresos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [modal,    setModal]    = useState(false)
  const [form,     setForm]     = useState(INGRESO_LIBRE_EMPTY)
  const [guardando,setGuardando]= useState(false)
  const [egresos,      setEgresos]      = useState([])
  const [modalEgreso,  setModalEgreso]  = useState(false)
  const [formEgreso,   setFormEgreso]   = useState(EGRESO_EMPTY)
  const [guardandoEgr, setGuardandoEgr] = useState(false)
  const [mediosPago,   setMediosPago]   = useState([])
  const [consultorios, setConsultorios] = useState([])
  const [filtroCons,   setFiltroCons]   = useState('')
  const [filtroConsId, setFiltroConsId] = useState(null)
  const [filtroTipo,   setFiltroTipo]   = useState(null)
  const [buscarMov,    setBuscarMov]    = useState('')
  const [movs,         setMovs]         = useState([])
  const [metaMov,      setMetaMov]      = useState(null)
  const [cargandoMovs, setCargandoMovs] = useState(false)
  const [cargandoMasMov,setCargandoMasMov]= useState(false)
  const [subVista,     setSubVista]     = useState(() => subVistaInicial || 'dash')
  const [estAnuales,   setEstAnuales]   = useState(null)
  const [cargandoAnual,setCargandoAnual]= useState(false)
  const [obrasSociales,setObrasSociales]= useState([])
  const [cobros,       setCobros]       = useState([])
  const [cargandoCobros,setCargandoCobros] = useState(false)
  const [cobroDetalleId,setCobroDetalleId] = useState(null)
  // Cobros pendientes — nuevo diseño
  const [tabCobros,       setTabCobros]       = useState('os')
  const [pendientesOs,    setPendientesOs]    = useState([])
  const [pendientesPart,  setPendientesPart]  = useState([])
  const [cargandoPendOs,  setCargandoPendOs]  = useState(false)
  const [cargandoPendPart,setCargandoPendPart]= useState(false)
  const [selectedOs,      setSelectedOs]      = useState(new Set())
  const [filtroOsCobros,  setFiltroOsCobros]  = useState('')   // nombre OS
  const [filtroConsCobros,setFiltroConsCobros]= useState('')   // nombre consultorio
  const [formCobroOs,     setFormCobroOs]     = useState({ fecha: new Date().toISOString().slice(0,10), monto: '', medioPagoId: '', descripcion: '' })
  const [guardandoCobroOs,setGuardandoCobroOs]= useState(false)
  const [expandedPart,    setExpandedPart]    = useState(new Set())
  const [formsPart,       setFormsPart]       = useState({})   // { [ingresoId]: { fecha, monto, medioPagoId } }
  const [guardandoPart,   setGuardandoPart]   = useState(new Set())
  // Avisar al parent que ya consumimos el subVistaInicial (para que lo limpie y no se reaplique en próximas visitas).
  useEffect(() => {
    if (subVistaInicial) onSubVistaConsumida?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const { openConfirm, dialog: confirmDialog } = useConfirm()

  async function eliminarMovimiento(m) {
    let mensaje, path
    if (m.origen === 'cobro_os') {
      mensaje = '¿Eliminar este cobro de obra social? Las consultas asociadas van a volver a estado PENDIENTE.'
      path    = `/cobros-os/${m.id}`
    } else if (m.origen === 'egreso') {
      mensaje = '¿Eliminar este egreso? Esta acción no se puede deshacer.'
      path    = `/finanzas/egresos/${m.id}`
    } else {
      mensaje = '¿Eliminar este ingreso? Esta acción no se puede deshacer.'
      path    = `/finanzas/ingresos/${m.id}`
    }
    const ok = await openConfirm(mensaje)
    if (!ok) return
    const res = await apiFetch(path, { method: 'DELETE' })
    if (res && (res.ok || res.status === 204)) {
      cargarMovs(buscarMov, 0)
      cargar()
    }
  }

  const cargar = useCallback(async () => {
    setCargando(true)
    const q = `mes=${mesStr(año, mes)}`
    const [resRes, ingRes, egrRes, cobRes] = await Promise.all([
      apiFetch(`/finanzas/resumen?${q}`),
      apiFetch(`/finanzas/ingresos?${q}`),
      apiFetch(`/finanzas/egresos?${q}`),
      apiFetch(`/cobros-os?${q}`),
    ])
    if (resRes?.ok) setResumen(await resRes.json())
    const ingData = ingRes?.ok ? await ingRes.json() : []
    const cobData = cobRes?.ok ? await cobRes.json() : []
    // Los cobros de OS son ingresos en finanzas (la parte que paga la OS). Los mergeamos a la lista
    // de ingresos como "ingresos virtuales" para que el dashboard los cuente sin tocar el back.
    // consultaId queda null para que NO entren al ticket promedio (eso es solo de consultas).
    const cobrosVirtuales = cobData.map(c => ({
      id:                c.id,
      consultaId:        null,
      descripcion:       `Cobro · ${c.obraSocialNombre || 'Obra social'}`,
      monto:             c.montoRecibido,
      estado:            'CONFIRMADO',
      tipoPago:          'OBRA_SOCIAL',
      medioPagoId:       c.medioPagoId,
      medioPagoNombre:   c.medioPagoNombre,
      obraSocialId:      c.obraSocialId,
      obraSocialNombre:  c.obraSocialNombre,
      consultorioId:     c.consultorioId,
      consultorioNombre: c.consultorioNombre,
      cantidadIngresos:  c.cantidadIngresos,
      fecha:             c.fecha,
      origen:            'cobro_os',
    }))
    setIngresos([...ingData, ...cobrosVirtuales])
    if (egrRes?.ok) setEgresos(await egrRes.json())
    setCargando(false)
  }, [apiFetch, año, mes])

  useEffect(() => { cargar() }, [cargar])

  const cargarMovs = useCallback(async (q, page = 0) => {
    if (page === 0) setCargandoMovs(true)
    else setCargandoMasMov(true)
    const params = new URLSearchParams({ mes: mesStr(año, mes), size: 30, page })
    if (q) params.set('buscar', q)
    if (filtroConsId) params.set('consultorioId', filtroConsId)
    if (filtroTipo) params.set('tipo', filtroTipo)
    const res = await apiFetch(`/finanzas/movimientos?${params}`)
    if (res?.ok) {
      const data = await res.json()
      setMovs(prev => page === 0 ? data.content : [...prev, ...data.content])
      setMetaMov({ last: data.last, number: data.number, totalElements: data.totalElements })
    }
    if (page === 0) setCargandoMovs(false)
    else setCargandoMasMov(false)
  }, [apiFetch, año, mes, filtroConsId, filtroTipo])

  useEffect(() => {
    if (subVista !== 'movimientos') return
    const t = setTimeout(() => cargarMovs(buscarMov, 0), buscarMov ? 350 : 0)
    return () => clearTimeout(t)
  }, [subVista, buscarMov, cargarMovs])

  useEffect(() => {
    // El gráfico anual ahora vive embebido en la vista dash, así que cargamos las estadísticas
    // en la vista principal y también cuando se abre la sub-vista anual (por si sigue existiendo).
    if (subVista !== 'dash' && subVista !== 'anual') return
    setCargandoAnual(true)
    const qs = filtroConsId ? `?consultorioId=${filtroConsId}` : ''
    apiFetch(`/finanzas/estadisticas-anuales${qs}`).then(async (res) => {
      if (res?.ok) setEstAnuales(await res.json())
      setCargandoAnual(false)
    })
  }, [subVista, apiFetch, filtroConsId])

  useEffect(() => {
    apiFetch('/medios-pago').then(r => r?.ok && r.json().then(setMediosPago))
    apiFetch('/consultorios').then(r => r?.ok && r.json().then(setConsultorios))
    apiFetch('/obras-sociales').then(r => r?.ok && r.json().then(setObrasSociales))
  }, [apiFetch])

  const cargarCobros = useCallback(async () => {
    setCargandoCobros(true)
    const res = await apiFetch(`/cobros-os?mes=${mesStr(año, mes)}`)
    if (res?.ok) setCobros(await res.json())
    setCargandoCobros(false)
  }, [apiFetch, año, mes])

  useEffect(() => {
    if (subVista !== 'cobros') return
    cargarCobros()
    // Cargar pendientes para el nuevo diseño
    setCargandoPendOs(true)
    apiFetch('/finanzas/ingresos/pendientes-os').then(async r => {
      if (r?.ok) setPendientesOs(await r.json())
      setCargandoPendOs(false)
    })
    setCargandoPendPart(true)
    apiFetch('/finanzas/ingresos/pendientes-particulares').then(async r => {
      if (r?.ok) setPendientesPart(await r.json())
      setCargandoPendPart(false)
    })
    setSelectedOs(new Set())
    setFiltroOsCobros('')
    setFiltroConsCobros('')
    setExpandedPart(new Set())
    setFormsPart({})
  }, [subVista, cargarCobros, apiFetch])

  async function eliminarCobro(id) {
    const ok = await openConfirm(
      '¿Eliminar este cobro? Los ingresos que cerraba van a volver a quedar pendientes.',
      { confirmLabel: 'Eliminar', confirmVariant: 'destructive' }
    )
    if (!ok) return
    const res = await apiFetch(`/cobros-os/${id}`, { method: 'DELETE' })
    if (res && (res.ok || res.status === 204)) {
      cargarCobros()
      cargar()
    }
  }

  function navMes(dir) {
    setMes(m => {
      const nuevo = m + dir
      if (nuevo < 1) { setAño(a => a - 1); return 12 }
      if (nuevo > 12) { setAño(a => a + 1); return 1 }
      return nuevo
    })
  }

  async function guardarIngresoLibre() {
    if (!form.descripcion.trim() || !form.monto || !form.medioPagoId || !form.consultorioId) return
    setGuardando(true)
    const res = await apiFetch('/finanzas/ingresos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        descripcion:   form.descripcion.trim(),
        monto:         Number(form.monto),
        tipoPago:      form.tipoPago   || null,
        medioPagoId:   form.medioPagoId   ? Number(form.medioPagoId)   : null,
        consultorioId: form.consultorioId ? Number(form.consultorioId) : null,
      }),
    })
    setGuardando(false)
    if (res?.ok) {
      setModal(false)
      setForm(INGRESO_LIBRE_EMPTY)
      cargar()
    }
  }

  async function guardarEgreso() {
    if (!formEgreso.monto || !formEgreso.consultorioId) return
    setGuardandoEgr(true)
    const res = await apiFetch('/finanzas/egresos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fecha:         formEgreso.fecha || new Date().toISOString().slice(0, 10),
        monto:         Number(formEgreso.monto),
        descripcion:   formEgreso.descripcion.trim() || null,
        consultorioId: Number(formEgreso.consultorioId),
      }),
    })
    setGuardandoEgr(false)
    if (res?.ok) { setModalEgreso(false); setFormEgreso(EGRESO_EMPTY); cargar() }
  }

  const ingresosFiltrados = ingresos.filter(i =>
    (!filtroCons || i.consultorioNombre === filtroCons)
  )

  // Reglas espejo del back:
  //  - confirmado: OS con monto > 0 (coseguro cobrado al paciente) o cualquier ingreso con estado=CONFIRMADO.
  //  - pendiente: cualquier ingreso con estado=PENDIENTE (incluye OS con coseguro — la parte OS sigue pendiente).
  // Una consulta OS con coseguro entra a AMBOS buckets: el coseguro aporta al monto confirmado, y la consulta
  // aporta a la cuenta de cobros pendientes (porque la OS todavía no pagó).
  const esConfirmadoEnFinanzas = i => i.tipoPago === 'OBRA_SOCIAL'
    ? Number(i.monto ?? 0) > 0
    : i.estado === 'CONFIRMADO'
  const confirmados        = ingresosFiltrados.filter(esConfirmadoEnFinanzas)
  const pendientes         = ingresosFiltrados.filter(i => i.estado === 'PENDIENTE' && i.origen !== 'cobro_os')
  const totalConfirmadosNum = confirmados.reduce((s, i) => s + Number(i.monto ?? 0), 0)
  const totalGlobalNum     = ingresos.filter(esConfirmadoEnFinanzas).reduce((s, i) => s + Number(i.monto ?? 0), 0)
  const totalCobros        = cargando ? null : fmtPesos(totalConfirmadosNum)
  const pendienteCount     = cargando ? null : pendientes.length
  const pctConsultorio     = (filtroCons && totalGlobalNum > 0)
    ? Math.round(totalConfirmadosNum / totalGlobalNum * 100) + '%'
    : null

  function agrupar(lista, keyFn) {
    const map = {}
    lista.forEach(i => {
      const key = keyFn(i) ?? 'Sin especificar'
      if (!map[key]) map[key] = { total: 0, cantidad: 0 }
      map[key].total    += Number(i.monto ?? 0)
      map[key].cantidad += 1
    })
    return Object.entries(map).sort((a, b) => b[1].total - a[1].total)
  }

  const breakdownMp = agrupar(confirmados, i => i.medioPagoNombre)

  // Ingresos confirmados agrupados por origen: Particular + cada OS como categoría distinta.
  // Es lo que el profesional realmente quiere ver: "cuánto me entró de OSDE, cuánto de Swiss Medical, cuánto particular".
  const claveOrigen = i => {
    if (i.tipoPago === 'OBRA_SOCIAL' && i.obraSocialNombre) return i.obraSocialNombre
    if (i.tipoPago === 'PARTICULAR') return 'Particular'
    if (i.tipoPago === 'OTRO')       return 'Otro'
    return 'Sin especificar'
  }

  // Variante solo para el gráfico "Ingresos por origen": dentro de cada OS distingue coseguro (cobrado
  // al paciente en el momento de la consulta, origen !== 'cobro_os') de cobro real (el pago que registró
  // la obra social vía "Registrar cobro", que llega como ingreso virtual con origen === 'cobro_os').
  // Ambos comparten tipoPago=OBRA_SOCIAL en los datos, así que la única forma de diferenciarlos sin tocar
  // el modelo es por 'origen' + que haya monto > 0. El widget "Cobros pendientes" NO usa esta variante:
  // ahí solo importa de qué obra social es, no si ya se cobró el coseguro.
  const claveOrigenConCoseguro = i => {
    if (i.tipoPago === 'OBRA_SOCIAL' && i.obraSocialNombre) {
      const esCoseguro = i.origen !== 'cobro_os' && Number(i.monto ?? 0) > 0
      return esCoseguro ? `${i.obraSocialNombre} · Coseguro` : i.obraSocialNombre
    }
    return claveOrigen(i)
  }
  const breakdownOrigen = agrupar(confirmados, claveOrigenConCoseguro)

  // Pendientes agrupados por origen simple (Particular + cada OS) — para el card "Cobros pendientes".
  const breakdownPendientes = agrupar(pendientes, claveOrigen)

  const egresosFiltrados  = egresos.filter(e => !filtroCons || e.consultorioNombre === filtroCons)
  const totalEgresosNum   = egresosFiltrados.reduce((s, e) => s + Number(e.monto ?? 0), 0)
  const saldoNum          = totalConfirmadosNum - totalEgresosNum
  const totalPendienteNum = pendientes.reduce((s, i) => s + Number(i.monto ?? 0), 0)

  // Promedio "por consulta": reflejar el valor REAL cobrado por consulta. Reglas:
  //  - Particular CONFIRMADO con monto > 0 → entra con su monto.
  //  - OS con cobro batch asignado → entra con (coseguro + parte del cobro batch que le toca).
  //    La parte del cobro batch se reparte uniforme: cobro.monto / cobro.cantidadIngresos.
  //  - OS pendiente del cobro batch → NO entra (la consulta está incompleta; el coseguro solo
  //    distorsionaría el promedio).
  //  - Cobros virtuales (consultaId=null) → NO entran por sí solos, se imputan vía la regla de arriba.
  //  - Libres → NO entran (no son consultas).
  const cobrosPorId = {}
  for (const i of ingresosFiltrados) {
    if (i.origen === 'cobro_os') cobrosPorId[i.id] = i
  }
  const consultasParaTicket = ingresosFiltrados.filter(i => {
    if (i.origen === 'cobro_os') return false
    if (i.consultaId == null) return false
    if (i.tipoPago === 'OBRA_SOCIAL') return i.cobroObraSocialId != null
    return i.estado === 'CONFIRMADO' && Number(i.monto ?? 0) > 0
  })
  const ticketSuma = consultasParaTicket.reduce((s, i) => {
    let monto = Number(i.monto ?? 0)  // coseguro (OS) o monto cobrado (particular)
    if (i.tipoPago === 'OBRA_SOCIAL' && i.cobroObraSocialId) {
      const cobro = cobrosPorId[i.cobroObraSocialId]
      if (cobro && cobro.cantidadIngresos > 0) {
        monto += Number(cobro.monto ?? 0) / cobro.cantidadIngresos
      }
    }
    return s + monto
  }, 0)
  const ticketPromedioNum = consultasParaTicket.length > 0
    ? ticketSuma / consultasParaTicket.length
    : null

  const resumenPorConsultorio = consultorios.map(c => {
    const ingC = ingresos.filter(i => i.consultorioNombre === c.nombre && i.estado === 'CONFIRMADO')
    const egrC = egresos.filter(e => e.consultorioNombre === c.nombre)
    const totalIng = ingC.reduce((s, i) => s + Number(i.monto ?? 0), 0)
    const totalEgr = egrC.reduce((s, e) => s + Number(e.monto ?? 0), 0)
    return { id: c.id, nombre: c.nombre, totalIng, totalEgr, balance: totalIng - totalEgr }
  })

  const navBtnStyle = { background: 'none', border: `1px solid ${T.gray1}`, cursor: 'pointer', width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: T.gray4, borderRadius: 6 }

  if (subVista === 'cobros') {
    const hoyStr = new Date().toISOString().slice(0, 10)

    // OS tab: filter + group
    const osFiltrados = pendientesOs.filter(p =>
      (!filtroOsCobros   || p.obraSocialNombre  === filtroOsCobros)  &&
      (!filtroConsCobros || p.consultorioNombre  === filtroConsCobros)
    )
    const osGroups = osFiltrados.reduce((acc, p) => {
      const key = p.obraSocialNombre || 'Sin obra social'
      if (!acc[key]) acc[key] = { obraSocialNombre: key, items: [] }
      acc[key].items.push(p)
      return acc
    }, {})
    const osGroupList = Object.values(osGroups)
    const osNombresUniq      = [...new Set(pendientesOs.map(p => p.obraSocialNombre).filter(Boolean))]
    const consNombresUniq    = [...new Set(pendientesOs.map(p => p.consultorioNombre).filter(Boolean))]

    const toggleOsRow = (ingresoId) => {
      setSelectedOs(prev => { const n = new Set(prev); n.has(ingresoId) ? n.delete(ingresoId) : n.add(ingresoId); return n })
    }
    const selectAllOs = () => setSelectedOs(new Set(osFiltrados.map(p => p.ingresoId)))

    async function registrarCobroOs() {
      if (selectedOs.size === 0 || !formCobroOs.fecha || !formCobroOs.monto || !formCobroOs.medioPagoId) return
      setGuardandoCobroOs(true)
      // Group by (obraSocialId, consultorioId) → submit one cobro per group
      const byGroup = {}
      osFiltrados.filter(p => selectedOs.has(p.ingresoId)).forEach(p => {
        const key = `${p.obraSocialNombre}__${p.consultorioId}`
        if (!byGroup[key]) byGroup[key] = { obraSocialNombre: p.obraSocialNombre, consultorioId: p.consultorioId, ids: [] }
        byGroup[key].ids.push(p.ingresoId)
      })
      // Need obraSocialId — find it from obrasSociales list
      const osMap = {}; obrasSociales.forEach(os => { osMap[os.nombre] = os.id })
      const groups = Object.values(byGroup)
      let ok = true
      for (const g of groups) {
        const osId = osMap[g.obraSocialNombre]
        if (!osId || !g.consultorioId) continue
        const res = await apiFetch('/cobros-os', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ obraSocialId: osId, consultorioId: g.consultorioId, fecha: formCobroOs.fecha, montoRecibido: Number(formCobroOs.monto), medioPagoId: Number(formCobroOs.medioPagoId), descripcion: formCobroOs.descripcion || null, ingresoIds: g.ids }),
        })
        if (!res?.ok) { ok = false }
      }
      setGuardandoCobroOs(false)
      if (ok) {
        cargar(); cargarCobros()
        const r1 = await apiFetch('/finanzas/ingresos/pendientes-os')
        if (r1?.ok) setPendientesOs(await r1.json())
        setSelectedOs(new Set())
        setFormCobroOs({ fecha: hoyStr, monto: '', medioPagoId: '', descripcion: '' })
      }
    }

    async function confirmarParticular(ingresoId) {
      const f = formsPart[ingresoId]
      if (!f?.fecha || !f?.monto) return
      setGuardandoPart(prev => new Set(prev).add(ingresoId))
      const res = await apiFetch(`/finanzas/ingresos/${ingresoId}/confirmar-particular`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha: f.fecha, monto: Number(f.monto), medioPagoId: f.medioPagoId ? Number(f.medioPagoId) : null }),
      })
      setGuardandoPart(prev => { const n = new Set(prev); n.delete(ingresoId); return n })
      if (res?.ok) {
        cargar()
        const r2 = await apiFetch('/finanzas/ingresos/pendientes-particulares')
        if (r2?.ok) setPendientesPart(await r2.json())
        setExpandedPart(prev => { const n = new Set(prev); n.delete(ingresoId); return n })
      }
    }

    const fmtFechaCorta = (dateStr) => {
      if (!dateStr) return '—'
      const [, mo, d] = dateStr.split('-')
      return `${parseInt(d,10).toString().padStart(2,'0')}/${mo}`
    }

    const selCount = selectedOs.size
    const canRegistrarOs = selCount > 0 && formCobroOs.fecha && formCobroOs.monto && formCobroOs.medioPagoId

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2, position: 'relative' }}>

        {/* Header */}
        <div style={{ background: T.white, borderBottom: `1px solid ${T.gray1}`, padding: '14px 24px', display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          <BackBtn onClick={() => setSubVista('dash')} />
          <span style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, letterSpacing: '-0.02em' }}>Cobros pendientes</span>
        </div>

        {/* Tabs */}
        <div style={{ background: T.white, borderBottom: `1px solid ${T.gray1}`, padding: '0 24px', display: 'flex', flexShrink: 0 }}>
          {[
            { key: 'os',         label: 'Obra social', count: pendientesOs.length },
            { key: 'particular', label: 'Particular',  count: pendientesPart.length },
          ].map(t => {
            const sel = tabCobros === t.key
            return (
              <button key={t.key} onClick={() => setTabCobros(t.key)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '14px 18px', fontFamily: T.font, fontSize: 14, fontWeight: 600, color: sel ? T.black : T.gray4, borderBottom: sel ? `2px solid ${T.black}` : '2px solid transparent', marginBottom: -1, display: 'flex', alignItems: 'center', gap: 7 }}>
                {t.label}
                <span style={{ fontFamily: T.mono, fontSize: 12, background: sel ? T.black : T.gray2, color: sel ? T.white : T.gray4, border: `1px solid ${sel ? T.black : T.gray1}`, borderRadius: 100, padding: '2px 8px' }}>
                  {t.count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '16px 16px 140px' : '24px 24px 140px' }}>

          {/* ── OBRA SOCIAL TAB ── */}
          {tabCobros === 'os' && (
            <div>
              {/* Filter bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b' }}>Filtrar por</span>
                <select value={filtroOsCobros} onChange={e => setFiltroOsCobros(e.target.value)}
                  style={{ padding: '8px 28px 8px 14px', border: `1.5px solid ${filtroOsCobros ? T.black : T.gray1}`, borderRadius: 100, fontFamily: T.font, fontSize: 12, background: T.white, outline: 'none', color: T.black, cursor: 'pointer', appearance: 'none' }}>
                  <option value="">Todas las obras sociales</option>
                  {osNombresUniq.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
                <select value={filtroConsCobros} onChange={e => setFiltroConsCobros(e.target.value)}
                  style={{ padding: '8px 28px 8px 14px', border: `1.5px solid ${filtroConsCobros ? T.black : T.gray1}`, borderRadius: 100, fontFamily: T.font, fontSize: 12, background: T.white, outline: 'none', color: T.black, cursor: 'pointer', appearance: 'none' }}>
                  <option value="">Todos los consultorios</option>
                  {consNombresUniq.map(n => <option key={n} value={n}>{capitalizar(n)}</option>)}
                </select>
                {osFiltrados.length > 0 && (
                  <button onClick={selectAllOs}
                    style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: 12, color: T.gray4, textDecoration: 'underline', textUnderlineOffset: 2 }}>
                    Seleccionar todas
                  </button>
                )}
              </div>

              {cargandoPendOs ? (
                <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
              ) : osFiltrados.length === 0 ? (
                <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>No hay cobros de OS pendientes</div>
              ) : (
                osGroupList.map(group => (
                  <div key={group.obraSocialNombre} style={{ marginBottom: 24 }}>
                    {/* Group header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', marginBottom: 10, borderBottom: `1px solid #e8e8e4` }}>
                      <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700 }}>{group.obraSocialNombre}</span>
                      <span style={{ fontFamily: T.mono, fontSize: 12, background: '#f0f4f9', color: '#4a7ab0', border: '1px solid #ccdaec', borderRadius: 100, padding: '3px 10px' }}>Obra social</span>
                      <span style={{ fontFamily: T.font, fontSize: 12, color: '#6b6b6b', marginLeft: 'auto' }}>{group.items.length} consulta{group.items.length !== 1 ? 's' : ''} pendiente{group.items.length !== 1 ? 's' : ''}</span>
                    </div>
                    {/* Rows */}
                    {group.items.map(p => {
                      const sel = selectedOs.has(p.ingresoId)
                      return (
                        <div key={p.ingresoId} onClick={() => toggleOsRow(p.ingresoId)}
                          style={{ background: sel ? '#fafafa' : T.white, border: `1.5px solid ${sel ? T.black : '#e0e0dc'}`, borderRadius: 12, padding: '14px 18px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer', userSelect: 'none', transition: 'all 0.12s' }}>
                          {/* Checkbox */}
                          <div style={{ width: 22, height: 22, border: `2px solid ${sel ? T.black : '#d0d0cc'}`, borderRadius: 6, background: sel ? T.black : T.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.12s' }}>
                            {sel && <span style={{ color: T.white, fontSize: 12, fontWeight: 700, lineHeight: 1 }}>✓</span>}
                          </div>
                          {/* Info */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, marginBottom: 3 }}>{capitalizar(p.pacienteApellido)}, {capitalizar(p.pacienteNombre)}</div>
                            {p.descripcion && <div style={{ fontFamily: T.font, fontSize: 12, color: '#555', marginBottom: 5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.descripcion}</div>}
                            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                              {p.fecha && <span style={{ fontFamily: T.mono, fontSize: 12, color: '#6b6b6b', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{fmtFechaCorta(p.fecha?.toString ? p.fecha.toString() : String(p.fecha))}</span>}
                              {p.consultorioNombre && <span style={{ fontFamily: T.mono, fontSize: 12, color: '#6b6b6b', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{capitalizar(p.consultorioNombre)}</span>}
                            </div>
                          </div>
                          {/* Coseguro */}
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            {p.monto != null && Number(p.monto) > 0
                              ? <span style={{ fontFamily: T.mono, fontSize: 12, background: '#d4f0e0', color: '#1a6b3a', border: '1px solid #a8dcc0', borderRadius: 100, padding: '3px 10px', whiteSpace: 'nowrap' }}>coseguro {fmtPesos(p.monto)}</span>
                              : <span style={{ fontFamily: T.font, fontSize: 12, color: '#6b6b6b' }}>Sin coseguro</span>
                            }
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── PARTICULAR TAB ── */}
          {tabCobros === 'particular' && (
            <div>
              <div style={{ background: '#fff8f0', border: '1px solid #f0e0cc', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: '#b07030', lineHeight: 1.55, marginBottom: 20, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <span>⚡</span>
                <span>Estas consultas quedaron pendientes de cobro. Expandí cada una para registrar el pago cuando lo recibas.</span>
              </div>

              {cargandoPendPart ? (
                <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
              ) : pendientesPart.length === 0 ? (
                <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>No hay cobros particulares pendientes</div>
              ) : (
                pendientesPart.map(p => {
                  const isOpen = expandedPart.has(p.ingresoId)
                  const f = formsPart[p.ingresoId] ?? {}
                  const isGuardando = guardandoPart.has(p.ingresoId)
                  const canGuardar = f.fecha && f.monto && !isGuardando
                  const fechaStr = p.fecha ? String(p.fecha) : ''
                  const [fy, fm, fd] = fechaStr.split('-')
                  const fechaFmt = fechaStr ? `${fd}/${fm}/${fy}` : '—'
                  return (
                    <div key={p.ingresoId} style={{ background: T.white, border: `1.5px solid ${isOpen ? T.black : '#e0e0dc'}`, borderRadius: 12, marginBottom: 10, overflow: 'hidden' }}>
                      {/* Head */}
                      <div onClick={() => {
                        setExpandedPart(prev => { const n = new Set(prev); n.has(p.ingresoId) ? n.delete(p.ingresoId) : n.add(p.ingresoId); return n })
                        setFormsPart(prev => prev[p.ingresoId] ? prev : { ...prev, [p.ingresoId]: { fecha: hoyStr, monto: p.monto != null ? String(p.monto) : '', medioPagoId: '' } })
                      }}
                        style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, marginBottom: 3 }}>{capitalizar(p.pacienteApellido)}, {capitalizar(p.pacienteNombre)}</div>
                          {p.descripcion && <div style={{ fontFamily: T.font, fontSize: 12, color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 4 }}>{p.descripcion}{p.consultorioNombre ? ` · ${capitalizar(p.consultorioNombre)}` : ''}</div>}
                          <div style={{ fontFamily: T.mono, fontSize: 12, color: '#6b6b6b', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{fechaFmt}</div>
                        </div>
                        <div style={{ textAlign: 'right', marginRight: 8 }}>
                          <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700 }}>{fmtPesos(p.monto)}</div>
                          <div style={{ fontFamily: T.font, fontSize: 12, color: '#d97742', fontWeight: 600, marginTop: 2 }}>Monto original</div>
                        </div>
                        <span style={{ color: '#6b6b6b', fontSize: 14, transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.18s', display: 'inline-block' }}>›</span>
                      </div>
                      {/* Body */}
                      {isOpen && (
                        <div onClick={e => e.stopPropagation()} style={{ padding: '16px 18px', borderTop: `1px solid #f0f0ec`, background: '#fafafa', display: 'flex', flexDirection: 'column', gap: 14 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 12 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Fecha del cobro *</label>
                              <FechaInput value={f.fecha ?? ''}
                                onChange={e => setFormsPart(prev => ({ ...prev, [p.ingresoId]: { ...prev[p.ingresoId], fecha: e.target.value } }))}
                                style={{ padding: '10px 12px', borderRadius: 9, fontSize: 14 }} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Monto cobrado *</label>
                              <MontoInput value={f.monto ?? ''}
                                onChange={e => setFormsPart(prev => ({ ...prev, [p.ingresoId]: { ...prev[p.ingresoId], monto: e.target.value } }))}
                                style={{ padding: '10px 12px', borderRadius: 9, fontSize: 14 }} />
                              {p.monto != null && <span style={{ fontFamily: T.font, fontSize: 12, color: '#6b6b6b' }}>Pre-cargado con <strong style={{ color: '#d97742' }}>{fmtPesos(p.monto)}</strong> · podés modificarlo</span>}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Medio de pago</label>
                              <select value={f.medioPagoId ?? ''}
                                onChange={e => setFormsPart(prev => ({ ...prev, [p.ingresoId]: { ...prev[p.ingresoId], medioPagoId: e.target.value } }))}
                                style={{ padding: '10px 12px', border: '1.5px solid #e0e0dc', borderRadius: 9, fontFamily: T.font, fontSize: 14, background: T.white, outline: 'none', color: f.medioPagoId ? T.black : T.gray4, cursor: 'pointer', appearance: 'none' }}>
                                <option value="">Seleccionar…</option>
                                {mediosPago.map(mp => <option key={mp.id} value={mp.id}>{mp.nombre}</option>)}
                              </select>
                            </div>
                          </div>
                          <button onClick={() => confirmarParticular(p.ingresoId)} disabled={!canGuardar}
                            style={{ background: canGuardar ? T.black : '#d0d0cc', color: T.white, border: 'none', borderRadius: 100, padding: '10px 22px', fontFamily: T.font, fontWeight: 700, fontSize: 14, cursor: canGuardar ? 'pointer' : 'not-allowed', alignSelf: 'flex-end' }}>
                            {isGuardando ? 'Registrando…' : 'Registrar cobro'}
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>

        {/* ── Sticky footer OS (aparece cuando hay seleccionados) ── */}
        {tabCobros === 'os' && selCount > 0 && (
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: T.white, borderTop: `1px solid ${T.gray1}`, padding: '16px 24px', zIndex: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'auto 1fr 1fr 1fr 1fr auto', gap: 14, alignItems: 'start', maxWidth: 1200 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <span style={{ visibility: 'hidden', fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em' }}>&nbsp;</span>
                <div>
                  <span style={{ fontFamily: T.font, fontSize: 17, fontWeight: 700, lineHeight: 1 }}>{selCount} consulta{selCount !== 1 ? 's' : ''}</span>
                  <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, marginLeft: 5 }}>seleccionada{selCount !== 1 ? 's' : ''}</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Fecha del cobro *</label>
                <FechaInput value={formCobroOs.fecha}
                  onChange={e => setFormCobroOs(f => ({ ...f, fecha: e.target.value }))}
                  style={{ padding: '10px 12px', borderRadius: 9, fontSize: 14, height: 40 }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Monto recibido *</label>
                <MontoInput value={formCobroOs.monto}
                  onChange={e => setFormCobroOs(f => ({ ...f, monto: e.target.value }))}
                  style={{ padding: '10px 12px', borderRadius: 9, fontSize: 14, height: 40 }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Medio de pago *</label>
                <select value={formCobroOs.medioPagoId}
                  onChange={e => setFormCobroOs(f => ({ ...f, medioPagoId: e.target.value }))}
                  style={{ padding: '10px 12px', border: `1.5px solid ${T.gray1}`, borderRadius: 9, fontFamily: T.font, fontSize: 14, background: T.white, outline: 'none', color: formCobroOs.medioPagoId ? T.black : T.gray5, boxSizing: 'border-box', height: 40, appearance: 'none' }}>
                  <option value="" disabled>Seleccionar…</option>
                  {mediosPago.map(mp => <option key={mp.id} value={mp.id}>{mp.nombre}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Descripción (opcional)</label>
                <input type="text" value={formCobroOs.descripcion}
                  onChange={e => setFormCobroOs(f => ({ ...f, descripcion: e.target.value }))}
                  style={{ padding: '10px 12px', border: `1.5px solid ${T.gray1}`, borderRadius: 9, fontFamily: T.font, fontSize: 14, background: T.white, outline: 'none', color: T.black, boxSizing: 'border-box', height: 40 }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <span style={{ visibility: 'hidden', fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em' }}>&nbsp;</span>
                <button onClick={registrarCobroOs} disabled={!canRegistrarOs}
                  style={{ background: canRegistrarOs ? T.black : '#d0d0cc', color: T.white, border: 'none', borderRadius: 100, padding: '0 22px', height: 40, fontFamily: T.font, fontWeight: 700, fontSize: 14, cursor: canRegistrarOs ? 'pointer' : 'not-allowed', whiteSpace: 'nowrap' }}>
                  {guardandoCobroOs ? 'Registrando…' : `Registrar cobro · ${selCount} consulta${selCount !== 1 ? 's' : ''}`}
                </button>
              </div>
            </div>
          </div>
        )}

        {confirmDialog}
      </div>
    )
  }

  if (subVista === 'nuevo-cobro') {
    return (
      <VistaNuevoCobroOs
        apiFetch={apiFetch}
        obrasSociales={obrasSociales}
        consultorios={consultorios}
        mediosPago={mediosPago}
        isMobile={isMobile}
        onVolver={() => setSubVista('dash')}
        onCreado={() => { cargar(); cargarCobros(); setSubVista('cobros') }}
      />
    )
  }

  if (subVista === 'anual') {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
        <PageBar>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <BackBtn onClick={() => setSubVista('dash')} />
            <PageTitle>Estadísticas anuales</PageTitle>
          </div>
        </PageBar>
        <div style={{ padding: isMobile ? '12px 16px 8px' : '12px 24px 8px', display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
          {[{ id: '', nombre: 'Total' }, ...consultorios].map(c => {
            const sel = filtroCons === (c.id === '' ? '' : c.nombre)
            return (
              <button key={c.id === '' ? '__total' : c.id}
                onClick={() => { setFiltroCons(c.id === '' ? '' : c.nombre); setFiltroConsId(c.id === '' ? null : c.id) }}
                style={{ background: sel ? T.black : T.white, color: sel ? T.white : T.black, border: `1px solid ${sel ? T.black : T.gray1}`, borderRadius: 20, padding: '0 14px', height: 30, fontFamily: T.font, fontSize: 12, fontWeight: sel ? 600 : 400, cursor: 'pointer', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
                {capitalizar(c.nombre)}
              </button>
            )
          })}
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '4px 16px 24px' : '8px 24px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {cargandoAnual ? (
            <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
          ) : (
            <>
              <DashBarChart datos={estAnuales} isMobile={isMobile} titulo="Ingresos últimos 12 meses" valorField="ingresosTotales" resumenTipo="suma" />
              <DashBarChart datos={estAnuales} isMobile={isMobile} titulo="Consulta promedio últimos 12 meses" valorField="consultaPromedio" resumenTipo="promedio" />
            </>
          )}
        </div>
      </div>
    )
  }

  if (subVista === 'movimientos') {
    // Group movements by date (already sorted desc from backend); skip pending rows
    const movGroups = (() => {
      const groups = []
      let cur = null
      for (const m of movs.filter(m => m.tipo !== 'pendiente')) {
        if (!cur || cur.fecha !== m.fecha) {
          cur = { fecha: m.fecha, items: [] }
          groups.push(cur)
        }
        cur.items.push(m)
      }
      return groups
    })()

    const fmtGrupoFecha = (fechaStr) => {
      if (!fechaStr) return '—'
      const [, mo, d] = fechaStr.split('-')
      return `${parseInt(d, 10)} de ${MESES_LABEL[parseInt(mo, 10) - 1].toLowerCase()}`
    }

    const movIconStyle = (m) => {
      if (m.origen === 'egreso') return { bg: '#fde8e8', color: '#9a2020' }
      if (m.origen === 'consulta') return { bg: '#d4f0e0', color: '#1a6b3a' }
      return { bg: '#e8f0fe', color: '#1a56b0' }
    }
    const movIcon = (m) => m.origen === 'egreso' ? '↓' : '↑'

    const movBadge = (m) => {
      if (m.origen === 'consulta') return { label: 'Consulta',       bg: '#d4f0e0', color: '#1a6b3a' }
      if (m.origen === 'cobro_os') return { label: 'Cobro OS',       bg: '#e8f0fe', color: '#1a56b0' }
      if (m.origen === 'egreso')   return { label: 'Egreso',         bg: '#fde8e8', color: '#9a2020' }
      return                              { label: 'Ingreso manual',  bg: '#e8f0fe', color: '#1a56b0' }
    }

    const movTipoTexto = (m) => {
      if (m.origen === 'egreso' || m.origen === 'cobro_os') return null
      const base = m.obraSocialNombre ?? 'Particular'
      return m.medioPagoNombre ? `${base} · ${m.medioPagoNombre}` : base
    }

    const movAmountStyle = (m) => {
      if (m.tipo === 'egreso') return '#e05a4a'
      if (m.tipo === 'pendiente') return '#b45309'
      return '#1a7a40'
    }

    const movAmountText = (m) => {
      if (m.tipo === 'pendiente' && m.monto == null) return 'Cobro pend.'
      const signo = m.tipo === 'egreso' ? '−' : m.tipo === 'pendiente' ? '≈' : '+'
      return `${signo} ${fmtPesos(m.monto)}`
    }

    // Eliminables: egresos, ingresos manuales ("libre") y cobros de OS (que además revierten los
    // ingresos asociados a PENDIENTE). Las filas de origen "consulta" no se eliminan desde acá
    // — para eso hay que ir a la consulta.
    const esEliminable = (m) => m.id != null && m.origen !== 'consulta'

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
        <PageBar>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <BackBtn onClick={() => setSubVista('dash')} />
            <div>
              <span style={{ fontFamily: T.font, fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em', color: T.black }}>Movimientos</span>
              <span style={{ fontFamily: T.font, fontSize: 17, fontWeight: 300, color: T.gray4, letterSpacing: '-0.02em' }}> · {MESES_LABEL[mes - 1]} {año}</span>
            </div>
          </div>
        </PageBar>
        <div style={{ flex: 1, overflow: 'hidden', padding: isMobile ? '12px 16px 16px' : '16px 24px 24px', display: 'flex', flexDirection: 'column' }}>

          {/* ── Toolbar (mobile: input arriba, filtros+count abajo) ── */}
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', gap: 10, marginBottom: 20, flexShrink: 0 }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: isMobile ? 'none' : 1, maxWidth: isMobile ? 'none' : 400, width: '100%' }}>
              <span style={{ position: 'absolute', left: 12, color: '#6b6b6b', fontSize: 15, lineHeight: 1, pointerEvents: 'none' }}>⌕</span>
              <input value={buscarMov} onChange={e => setBuscarMov(e.target.value)} placeholder="Buscar por paciente o descripción…"
                style={{ width: '100%', padding: '10px 14px 10px 36px', border: `1px solid ${T.gray1}`, borderRadius: 10, fontFamily: T.font, fontSize: 13, background: T.white, outline: 'none', color: T.black, letterSpacing: '0.02em', boxSizing: 'border-box' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: isMobile ? 'space-between' : 'flex-start', flex: isMobile ? 'none' : 'initial' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { key: null,      label: 'Todos' },
                  { key: 'ingreso', label: 'Ingresos' },
                  { key: 'egreso',  label: 'Egresos' },
                ].map(({ key, label }) => {
                  const sel = filtroTipo === key
                  return (
                    <button key={key ?? 'todos'} onClick={() => setFiltroTipo(key)}
                      style={{ fontFamily: T.font, fontSize: 12, fontWeight: 600, background: sel ? T.black : T.white, color: sel ? T.white : T.gray4, border: `1.5px solid ${sel ? T.black : T.gray1}`, borderRadius: 100, padding: '6px 14px', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.12s' }}>
                      {label}
                    </button>
                  )
                })}
              </div>
              {metaMov && <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.06em', marginLeft: isMobile ? 0 : 'auto', whiteSpace: 'nowrap' }}>{metaMov.totalElements} movimientos</span>}
            </div>
          </div>

          {/* ── List ── */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {cargandoMovs ? (
              <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
            ) : movGroups.length === 0 ? (
              <div style={{ padding: '4rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>{buscarMov ? 'Sin resultados' : 'Sin movimientos'}</div>
            ) : (
              <div>
                {movGroups.map(group => (
                  <div key={group.fecha} style={{ marginBottom: 20 }}>
                    {/* Date label with extending line */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b6b6b', whiteSpace: 'nowrap', flexShrink: 0 }}>{fmtGrupoFecha(group.fecha)}</span>
                      <div style={{ flex: 1, height: 1, background: '#e8e8e4' }} />
                    </div>
                    {/* Rows */}
                    {group.items.map((m, idx) => {
                      const iconSt  = movIconStyle(m)
                      const badge   = movBadge(m)
                      const tipoTxt = movTipoTexto(m)
                      const eliminable = esEliminable(m)
                      const irAConsulta = m.tipo === 'pendiente' && m.origen === 'consulta' && m.consultaId != null && onIrAConsulta
                      return (
                        <div key={idx}
                          onClick={irAConsulta ? () => onIrAConsulta(m.consultaId, m.pacienteId) : undefined}
                          style={{ background: T.white, border: `1px solid #e0e0dc`, borderRadius: 12, padding: '14px 18px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 14, cursor: irAConsulta ? 'pointer' : 'default' }}>
                          {/* Icon */}
                          <div style={{ width: 36, height: 36, borderRadius: 10, background: iconSt.bg, color: iconSt.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, flexShrink: 0 }}>
                            {movIcon(m)}
                          </div>
                          {/* Info */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontFamily: T.font, fontSize: 14, fontWeight: 600, color: T.black, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 4 }}>
                              {m.descripcion}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span style={{ fontFamily: T.mono, fontSize: 12, padding: '2px 8px', borderRadius: 100, background: badge.bg, color: badge.color, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>
                                {badge.label}
                              </span>
                              {tipoTxt && (
                                <span style={{ fontFamily: T.mono, fontSize: 12, color: '#6b6b6b', letterSpacing: '0.06em' }}>{tipoTxt}</span>
                              )}
                              {m.consultorioNombre && (
                                <span style={{ fontFamily: T.mono, fontSize: 12, color: '#6b6b6b', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{capitalizar(m.consultorioNombre)}</span>
                              )}
                            </div>
                          </div>
                          {/* Amount */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: movAmountStyle(m), whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                              {movAmountText(m)}
                            </span>
                            {eliminable && (
                              <button onClick={e => { e.stopPropagation(); eliminarMovimiento(m) }}
                                title={`Eliminar ${m.origen === 'egreso' ? 'egreso' : m.origen === 'cobro_os' ? 'cobro' : 'ingreso'}`}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: T.gray3, display: 'flex', alignItems: 'center', opacity: 0.5 }}
                                onMouseEnter={e => { e.currentTarget.style.color = '#e05a4a'; e.currentTarget.style.opacity = 1 }}
                                onMouseLeave={e => { e.currentTarget.style.color = T.gray3; e.currentTarget.style.opacity = 0.5 }}>
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ))}
                {!cargandoMovs && !metaMov?.last && movs.length > 0 && (
                  <div style={{ padding: '8px 0 16px', display: 'flex', justifyContent: 'center' }}>
                    <Btn variant="outline" onClick={() => cargarMovs(buscarMov, (metaMov?.number ?? 0) + 1)} disabled={cargandoMasMov}>
                      {cargandoMasMov ? 'Cargando…' : 'Cargar más'}
                    </Btn>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
        {confirmDialog}
      </div>
    )
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto', background: T.gray2 }}>

      {/* ── header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: isMobile ? '16px 16px 12px' : '20px 24px 16px', flexShrink: 0, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 10 : 16, flexWrap: 'wrap' }}>
          <span style={{ fontFamily: T.font, fontSize: isMobile ? 18 : 20, fontWeight: 700, letterSpacing: '-0.02em', color: T.black }}>Finanzas</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button style={navBtnStyle} onClick={() => navMes(-1)}>‹</button>
            <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 500, color: T.black, minWidth: 110, textAlign: 'center' }}>
              {MESES_LABEL[mes - 1]} {año}
            </span>
            <button style={navBtnStyle} onClick={() => navMes(1)}>›</button>
          </div>
        </div>
      </div>

      {/* ── botones consultorio ── */}
      <div style={{ padding: '0 24px 12px', display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
        {[{ id: '', nombre: 'Total' }, ...consultorios].map(c => {
          const sel = filtroCons === (c.id === '' ? '' : c.nombre)
          return (
            <button key={c.id === '' ? '__total' : c.id}
              onClick={() => { setFiltroCons(c.id === '' ? '' : c.nombre); setFiltroConsId(c.id === '' ? null : c.id) }}
              style={{ background: sel ? T.black : T.white, color: sel ? T.white : T.black, border: `1px solid ${sel ? T.black : T.gray1}`, borderRadius: 20, padding: '0 14px', height: 30, fontFamily: T.font, fontSize: 12, fontWeight: sel ? 600 : 400, cursor: 'pointer', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
              {capitalizar(c.nombre)}
            </button>
          )
        })}
      </div>

      {/* ── HERO: Card negro grande con el balance del mes + CTAs + variación ── */}
      {(() => {
        const balance      = totalConfirmadosNum - totalEgresosNum
        const variacionPct = resumen?.variacionPct
        const mesAntNombre = MESES_LABEL[(mes - 2 + 12) % 12].toLowerCase()
        const positivo     = variacionPct != null && variacionPct >= 0
        return (
          <div style={{ padding: isMobile ? '0 16px 12px' : '0 24px 12px', flexShrink: 0 }}>
            <div style={{
              background: T.black, borderRadius: 16, padding: isMobile ? '22px 22px' : '30px 34px',
              display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'flex-start',
              gap: isMobile ? 20 : 24, boxShadow: '0 4px 20px rgba(0,0,0,0.1)', position: 'relative', overflow: 'hidden',
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)' }}>
                  Balance del mes · Ingreso − Egreso
                </span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: T.font, fontSize: isMobile ? 36 : 56, fontWeight: 300, color: 'rgba(255,255,255,0.35)', letterSpacing: '-0.02em', lineHeight: 1 }}>$</span>
                  <span style={{ fontFamily: T.font, fontSize: isMobile ? 42 : 64, fontWeight: 800, color: T.white, letterSpacing: '-0.04em', lineHeight: 1 }}>
                    {cargando ? '—' : fmtPesos(balance).replace('$', '').trim()}
                  </span>
                </div>
                {variacionPct != null && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      background: positivo ? 'rgba(22,163,74,0.18)' : 'rgba(220,38,38,0.18)',
                      color: positivo ? '#4ade80' : '#f87171',
                      padding: '5px 12px', borderRadius: 100,
                      fontFamily: T.font, fontSize: 12, fontWeight: 700,
                    }}>
                      {positivo ? '↑' : '↓'} {Math.abs(variacionPct).toFixed(0)}%
                    </span>
                    <span style={{ fontFamily: T.font, fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
                      vs {mesAntNombre}
                    </span>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0, minWidth: isMobile ? 'auto' : 130 }}>
                <button onClick={() => setModal(true)}
                  style={{ fontFamily: T.font, fontSize: 13, fontWeight: 700, background: T.white, color: T.black, border: 'none', borderRadius: 100, padding: '0 22px', height: 40, cursor: 'pointer', letterSpacing: '-0.005em', whiteSpace: 'nowrap' }}>
                  + Ingreso
                </button>
                <button onClick={() => setModalEgreso(true)}
                  style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, background: 'transparent', color: T.white, border: '1px solid rgba(255,255,255,0.35)', borderRadius: 100, padding: '0 22px', height: 40, cursor: 'pointer', letterSpacing: '-0.005em', whiteSpace: 'nowrap' }}>
                  + Egreso
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* ── 3 KPIs secundarios en cards blancos ── */}
      <div style={{ padding: isMobile ? '0 16px 12px' : '0 24px 12px', flexShrink: 0 }}>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 12 }}>
          {[
            { label: 'Ingreso cobrado',   value: totalConfirmadosNum, sub: 'cobrado del mes',   variacion: 'auto' },
            { label: 'Egreso',            value: totalEgresosNum,     sub: 'del mes',           color: totalEgresosNum > 0 ? '#dc2626' : T.black },
            { label: 'Consulta promedio', value: ticketPromedioNum,   sub: 'por consulta cobrada', color: T.black, allowNull: true },
          ].map(kpi => {
            const val = kpi.value
            const esNull = val == null
            const partes = esNull ? { entero: '—', dec: '' } : (() => {
              const s = fmtPesos(val).replace('$', '').trim()
              return { entero: s, dec: '' }
            })()
            const mostrarVarIngreso = kpi.variacion === 'auto' && resumen?.variacionPct != null && resumen.variacionPct >= 0
            return (
              <div key={kpi.label} style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>{kpi.label}</span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
                  <span style={{ fontFamily: T.font, fontSize: 22, fontWeight: 400, color: T.gray4, letterSpacing: '-0.02em', lineHeight: 1 }}>$</span>
                  <span style={{ fontFamily: T.font, fontSize: 28, fontWeight: 800, color: kpi.color ?? T.black, letterSpacing: '-0.03em', lineHeight: 1 }}>
                    {cargando ? '—' : partes.entero}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4 }}>{kpi.sub}</span>
                  {mostrarVarIngreso && (
                    <span style={{ fontFamily: T.font, fontSize: 12, color: '#16a34a', fontWeight: 700 }}>↑ vs {MESES_LABEL[(mes - 2 + 12) % 12].toLowerCase()}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Widget Cobros pendientes + CTA "Ver todos los movimientos" ──
             Grid 2fr / 1fr en desktop (card izq con la data + CTA negra a la derecha).
             En mobile stackea: card arriba, CTA abajo. ── */}
      <div style={{ padding: isMobile ? '0 16px 12px' : '0 24px 12px', flexShrink: 0 }}>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 2fr) minmax(0, 1fr)', gap: 12, alignItems: 'stretch' }}>
          {/* Card izquierda: Cobros pendientes */}
          {!cargando && pendientes.length === 0 ? (
            <div style={{ background: T.white, border: '1px solid #e0e0dc', borderLeft: '4px solid #e0e0dc', borderRadius: 16, padding: isMobile ? '18px 20px' : '22px 26px', display: 'flex', alignItems: 'flex-start', gap: '1.4rem', opacity: 0.6 }}>
              <span style={{ fontFamily: T.font, fontSize: '2.8rem', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, color: '#6b6b6b', flexShrink: 0, minWidth: 44 }}>0</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: '#6b6b6b', marginBottom: '0.25rem' }}>Sin cobros pendientes</div>
                <div style={{ fontFamily: T.mono, fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b6b6b' }}>Todo al día ✓</div>
              </div>
            </div>
          ) : (
            <button onClick={() => setSubVista('cobros')}
              onMouseEnter={e => { if (obrasSociales.length > 0) { e.currentTarget.style.boxShadow = '0 4px 20px rgba(17,17,17,.07)'; e.currentTarget.style.transform = 'translateY(-1px)' } }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'translateY(0)' }}
              style={{ all: 'unset', width: '100%', boxSizing: 'border-box', cursor: obrasSociales.length === 0 ? 'default' : 'pointer', background: T.white, border: '1px solid #e0e0dc', borderLeft: '4px solid #d97742', borderRadius: 16, padding: isMobile ? '18px 20px' : '22px 26px', display: 'flex', alignItems: 'flex-start', gap: '1.4rem', transition: 'all .15s' }}>
              <span style={{ fontFamily: T.font, fontSize: '2.8rem', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, color: cargando ? '#ccc' : T.black, flexShrink: 0, minWidth: 44 }}>
                {cargando ? '—' : pendientes.length}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, marginBottom: '0.35rem' }}>Cobros pendientes</div>
                <div style={{ fontFamily: T.mono, fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6b6b6b', marginBottom: !cargando && breakdownPendientes.length > 0 ? '0.85rem' : 0 }}>
                  {MESES_LABEL[mes - 1]} {año} · solo este mes
                </div>
                {!cargando && breakdownPendientes.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {breakdownPendientes.map(([key, val], i) => {
                      const paleta = ['#4a90d9', '#5baee0', '#7ec2e8', '#2e7fd6', '#3b6ea8']
                      const color = key === 'Particular' ? '#111' : paleta[i % paleta.length]
                      return (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{ width: 8, height: 8, borderRadius: 3, background: color, flexShrink: 0 }} />
                          <span style={{ fontFamily: T.font, fontSize: '0.88rem', fontWeight: 700, color: '#111' }}>{val.cantidad}</span>
                          <span style={{ fontFamily: T.font, fontSize: '0.85rem', color: '#555' }}>{key}</span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
              <span style={{ color: '#6b6b6b', fontSize: '1.3rem', marginTop: '0.2rem', flexShrink: 0 }}>→</span>
            </button>
          )}

          {/* Card derecha: CTA "Ver todos los movimientos" — negra, misma altura */}
          <button onClick={() => setSubVista('movimientos')}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(0,0,0,0.20)' }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.10)' }}
            style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', background: T.black, color: T.white, borderRadius: 16, padding: isMobile ? '18px 20px' : '22px 26px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12, boxShadow: '0 2px 10px rgba(0,0,0,0.10)', transition: 'all .15s', minHeight: isMobile ? 'auto' : 140 }}>
            <div>
              <div style={{ fontFamily: T.mono, fontSize: '0.75rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)', marginBottom: 10 }}>
                Detalle del mes
              </div>
              <div style={{ fontFamily: T.font, fontSize: isMobile ? 18 : 20, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                Ver todos los<br />movimientos
              </div>
              <div style={{ fontFamily: T.font, fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 8, lineHeight: 1.5 }}>
                Ingresos, cobros y egresos, con búsqueda y filtros.
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.65)' }}>
              Abrir <span style={{ fontSize: 16 }}>→</span>
            </div>
          </button>
        </div>
      </div>

      {/* ── Breakdowns por origen y medio de pago (donuts con total arriba a la derecha) ── */}
      <div style={{ padding: isMobile ? '0 16px 12px' : '0 24px 12px', flexShrink: 0 }}>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12 }}>
          {[
            { titulo: 'Ingresos por origen',  items: breakdownOrigen },
            { titulo: 'Por medio de pago',    items: breakdownMp     },
          ].map(({ titulo, items }) => {
            const total = items.reduce((s, [, v]) => s + v.total, 0)
            return (
              <div key={titulo} style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 200 }}>
                <div style={{ padding: '16px 22px 0', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexShrink: 0 }}>
                  <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3 }}>{titulo}</span>
                  <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, letterSpacing: '-0.01em' }}>{cargando ? '—' : fmtPesos(total)}</span>
                </div>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', minWidth: 0, width: '100%' }}>
                  {cargando && <div style={{ padding: '0 20px', fontSize: 12, color: T.gray4, fontFamily: T.font }}>Cargando…</div>}
                  {!cargando && items.length === 0 && <EmptyChart />}
                  {!cargando && items.length > 0 && <PieChart items={items} />}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Gráfico anual: siempre últimos 12 meses, independiente del selector de mes ── */}
      <div style={{ padding: isMobile ? '0 16px 20px' : '0 24px 20px', flexShrink: 0 }}>
        <div style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.gray1}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', padding: isMobile ? '16px 18px' : '20px 24px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray3 }}>Evolución anual · Ingresos</span>
            <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, letterSpacing: '-0.005em' }}>Últimos 12 meses · no depende del selector de mes</span>
          </div>
          {cargandoAnual ? (
            <div style={{ padding: '2rem', textAlign: 'center', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray5, fontFamily: T.font }}>Cargando…</div>
          ) : (
            <DashBarChart datos={estAnuales} isMobile={isMobile} titulo="" valorField="ingresosTotales" resumenTipo="suma" />
          )}
        </div>
      </div>

      {/* El CTA "Ver todos los movimientos" se movió arriba, al lado del widget de
          Cobros pendientes. En mobile, dejamos algo de padding al pie para respirar. */}
      {isMobile && <div style={{ height: 80, flexShrink: 0 }} />}

      {/* ── modal ingreso libre ── */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
             onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div style={{ background: T.white, borderRadius: 16, width: 'min(420px, 100%)', maxHeight: '92vh', overflowY: 'auto', padding: isMobile ? 20 : 28, display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.18)' }}>
            <span style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, color: T.black, letterSpacing: '-0.02em' }}>Nuevo ingreso</span>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.gray4 }}>Descripción *</label>
              <input value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
                     placeholder="Ej: Honorarios sesión particular"
                     style={{ fontFamily: T.font, fontSize: 13, border: `1px solid ${T.gray1}`, borderRadius: 8, padding: '8px 12px', outline: 'none', color: T.black }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.gray4 }}>Monto *</label>
              <MontoInput value={form.monto} onChange={e => setForm(f => ({ ...f, monto: e.target.value }))}
                     style={{ fontSize: 13, borderRadius: 8, padding: '8px 12px' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.gray4 }}>Medio de pago *</label>
              <select value={form.medioPagoId} onChange={e => setForm(f => ({ ...f, medioPagoId: e.target.value }))}
                      style={{ fontFamily: T.font, fontSize: 13, border: `1px solid ${T.gray1}`, borderRadius: 8, padding: '8px 12px', outline: 'none', color: T.black, background: T.white }}>
                <option value="">Seleccionar…</option>
                {mediosPago.map(mp => <option key={mp.id} value={mp.id}>{mp.nombre}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.gray4 }}>Consultorio *</label>
              <select value={form.consultorioId} onChange={e => setForm(f => ({ ...f, consultorioId: e.target.value }))}
                      style={{ fontFamily: T.font, fontSize: 13, border: `1px solid ${T.gray1}`, borderRadius: 8, padding: '8px 12px', outline: 'none', color: T.black, background: T.white }}>
                <option value="">Seleccionar…</option>
                {consultorios.map(c => <option key={c.id} value={c.id}>{capitalizar(c.nombre)}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <button onClick={() => { setModal(false); setForm(INGRESO_LIBRE_EMPTY) }}
                      style={{ fontFamily: T.font, fontSize: 13, fontWeight: 500, background: 'none', border: `1px solid ${T.gray1}`, borderRadius: 8, padding: '8px 18px', cursor: 'pointer', color: T.gray4 }}>
                Cancelar
              </button>
              <button onClick={guardarIngresoLibre} disabled={guardando || !form.descripcion.trim() || !form.monto || !form.medioPagoId || !form.consultorioId}
                      style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, background: T.black, color: T.white, border: 'none', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', opacity: (guardando || !form.descripcion.trim() || !form.monto || !form.medioPagoId || !form.consultorioId) ? 0.5 : 1 }}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── modal egreso ── */}
      {modalEgreso && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
             onClick={e => e.target === e.currentTarget && setModalEgreso(false)}>
          <div style={{ background: T.white, borderRadius: 16, width: 'min(400px, 100%)', maxHeight: '92vh', overflowY: 'auto', padding: isMobile ? 20 : 28, display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.18)' }}>
            <span style={{ fontFamily: T.font, fontSize: 16, fontWeight: 700, color: T.black, letterSpacing: '-0.02em' }}>Nuevo egreso</span>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.gray4 }}>Fecha *</label>
                <FechaInput value={formEgreso.fecha} onChange={e => setFormEgreso(f => ({ ...f, fecha: e.target.value }))}
                       style={{ fontSize: 13, borderRadius: 8, padding: '8px 12px' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.gray4 }}>Monto *</label>
                <MontoInput value={formEgreso.monto} onChange={e => setFormEgreso(f => ({ ...f, monto: e.target.value }))}
                       style={{ fontSize: 13, borderRadius: 8, padding: '8px 12px' }} />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.gray4 }}>Descripción</label>
              <input value={formEgreso.descripcion} onChange={e => setFormEgreso(f => ({ ...f, descripcion: e.target.value }))}
                     placeholder="Ej: Materiales, alquiler, insumos…"
                     style={{ fontFamily: T.font, fontSize: 13, border: `1px solid ${T.gray1}`, borderRadius: 8, padding: '8px 12px', outline: 'none', color: T.black }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.gray4 }}>Consultorio *</label>
              <select value={formEgreso.consultorioId} onChange={e => setFormEgreso(f => ({ ...f, consultorioId: e.target.value }))}
                      style={{ fontFamily: T.font, fontSize: 13, border: `1px solid ${T.gray1}`, borderRadius: 8, padding: '8px 12px', outline: 'none', color: T.black, background: T.white }}>
                <option value="">Seleccionar…</option>
                {consultorios.map(c => <option key={c.id} value={c.id}>{capitalizar(c.nombre)}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <button onClick={() => { setModalEgreso(false); setFormEgreso(EGRESO_EMPTY) }}
                      style={{ fontFamily: T.font, fontSize: 13, fontWeight: 500, background: 'none', border: `1px solid ${T.gray1}`, borderRadius: 8, padding: '8px 18px', cursor: 'pointer', color: T.gray4 }}>
                Cancelar
              </button>
              <button onClick={guardarEgreso} disabled={guardandoEgr || !formEgreso.monto || !formEgreso.consultorioId}
                      style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, background: T.black, color: T.white, border: 'none', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', opacity: (guardandoEgr || !formEgreso.monto || !formEgreso.consultorioId) ? 0.5 : 1 }}>
                {guardandoEgr ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FAB mobile-only: ingreso / egreso / cobrar OS ── */}
      {isMobile && (
        <FabAcciones acciones={[
          { label: 'Ingreso', onClick: () => setModal(true), variant: 'primary' },
          { label: 'Egreso',  onClick: () => setModalEgreso(true), variant: 'outline' },
          ...(obrasSociales.length > 0 ? [{ label: 'Registrar cobro', onClick: () => setSubVista('nuevo-cobro'), variant: 'outline' }] : []),
        ]} />
      )}

    </div>
  )
}

/* ─── CobroOsCard ────────────────────────────────────────────── */

export function CobroOsCard({ c, fmtPesos, onAbrir, onEliminar }) {
  const [hov, setHov] = useState(false)
  return (
    <div onClick={onAbrir} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ background: T.white, border: `1px solid ${hov ? T.black : T.gray1}`, borderRadius: 10, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer', boxShadow: hov ? '0 2px 12px rgba(0,0,0,0.07)' : '0 1px 3px rgba(0,0,0,0.04)', transition: 'all 0.15s' }}
    >
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontFamily: T.font, fontSize: 14, fontWeight: 700, color: T.black, letterSpacing: '-0.01em' }}>{c.obraSocialNombre}{c.consultorioNombre ? ` · ${capitalizar(c.consultorioNombre)}` : ''}</span>
        <span style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.08em' }}>{fmtFecha(c.fecha)} · {c.cantidadIngresos} {c.cantidadIngresos === 1 ? 'consulta' : 'consultas'}{c.medioPagoNombre ? ` · ${c.medioPagoNombre}` : ''}</span>
      </div>
      <span style={{ fontFamily: T.font, fontSize: 15, fontWeight: 600, color: T.black, flexShrink: 0 }}>{fmtPesos(c.montoRecibido)}</span>
      <button onClick={e => { e.stopPropagation(); onEliminar() }}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: T.gray5, display: 'flex', flexShrink: 0 }}
        onMouseEnter={e => { e.stopPropagation(); e.currentTarget.style.color = T.red }}
        onMouseLeave={e => e.currentTarget.style.color = T.gray5}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
      </button>
    </div>
  )
}

/* ─── ModalCobroOsDetalle ───────────────────────────────────── */

export function ModalCobroOsDetalle({ apiFetch, cobroId, onCerrar, fmtPesos }) {
  const [detalle, setDetalle] = useState(null)
  const [cargando, setCargando] = useState(true)
  useEffect(() => {
    setCargando(true)
    apiFetch(`/cobros-os/${cobroId}`).then(async res => {
      if (res?.ok) setDetalle(await res.json())
      setCargando(false)
    })
  }, [apiFetch, cobroId])

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
         onClick={e => e.target === e.currentTarget && onCerrar()}>
      <div style={{ background: T.white, borderRadius: 16, width: 'min(560px, 100%)', maxHeight: '92vh', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.18)' }}>
        {cargando || !detalle ? (
          <div style={{ padding: '2rem', textAlign: 'center', fontSize: 12, color: T.gray5, fontFamily: T.font }}>Cargando…</div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>Cobro de obra social</span>
                <div style={{ fontFamily: T.font, fontSize: 18, fontWeight: 700, color: T.black, letterSpacing: '-0.02em', marginTop: 4 }}>{detalle.obraSocialNombre}</div>
                <div style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.08em', marginTop: 2 }}>{fmtFecha(detalle.fecha)}{detalle.consultorioNombre ? ` · ${capitalizar(detalle.consultorioNombre)}` : ''}{detalle.medioPagoNombre ? ` · ${detalle.medioPagoNombre}` : ''}</div>
              </div>
              <button onClick={onCerrar} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: T.gray4, padding: 4 }}>×</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: T.gray2, borderRadius: 10, padding: '12px 14px' }}>
              <div>
                <div style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Monto recibido</div>
                <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, marginTop: 2 }}>{fmtPesos(detalle.montoRecibido)}</div>
              </div>
              <div>
                <div style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Consultas cubiertas</div>
                <div style={{ fontFamily: T.font, fontSize: 15, fontWeight: 700, color: T.black, marginTop: 2 }}>{detalle.ingresos.length}</div>
              </div>
            </div>

            {detalle.descripcion && (
              <div style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, padding: '0 4px', lineHeight: 1.5 }}>{detalle.descripcion}</div>
            )}

            <div>
              <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>Consultas cubiertas ({detalle.ingresos.length})</span>
              <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {detalle.ingresos.map(i => (
                  <div key={i.ingresoId} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 10px', background: T.gray2, borderRadius: 6 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontFamily: T.font, fontSize: 12, color: T.black, fontWeight: 500 }}>
                        {i.pacienteApellido && (capitalizar(i.pacienteApellido) + (i.pacienteNombre ? `, ${capitalizar(i.pacienteNombre)}` : ''))}
                        {!i.pacienteApellido && (i.descripcion || 'Sin descripción')}
                      </div>
                      {i.pacienteApellido && i.descripcion && (
                        <div style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, lineHeight: 1.3, marginTop: 1 }}>{i.descripcion}</div>
                      )}
                      <div style={{ fontFamily: T.mono, fontSize: 12, color: T.gray4, letterSpacing: '0.06em', marginTop: 2 }}>{fmtFecha(i.fecha)}</div>
                    </div>
                    <span style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: T.black, alignSelf: 'center' }}>{fmtPesos(i.monto)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
              <Btn variant="outline" onClick={onCerrar}>Cerrar</Btn>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ─── ModalRegistrarCobroOs ─────────────────────────────────── */

export const COBRO_OS_EMPTY = { obraSocialId: '', consultorioId: '', fecha: hoyISO(), montoRecibido: '', medioPagoId: '', descripcion: '' }

export function VistaNuevoCobroOs({ apiFetch, obrasSociales, consultorios, mediosPago, onVolver, onCreado, isMobile }) {
  const [tab,          setTab]          = useState('os') // 'os' | 'particular'
  const [form,         setForm]         = useState(COBRO_OS_EMPTY)
  const [pendientes,   setPendientes]   = useState([])
  const [seleccionados, setSeleccionados] = useState(new Set())
  const [cargandoPend, setCargandoPend] = useState(false)
  const [guardando,    setGuardando]    = useState(false)
  const [error,        setError]        = useState(null)
  // Pestaña Particular: lista read-only de los pendientes con tipoPago=PARTICULAR.
  const [pendientesPart,setPendientesPart] = useState([])
  const [cargandoPart,  setCargandoPart]   = useState(false)

  useEffect(() => {
    if (!form.obraSocialId || !form.consultorioId) { setPendientes([]); setSeleccionados(new Set()); return }
    setCargandoPend(true)
    apiFetch(`/finanzas/ingresos/pendientes-por-os?obraSocialId=${form.obraSocialId}&consultorioId=${form.consultorioId}`).then(async res => {
      if (res?.ok) {
        const data = await res.json()
        setPendientes(data)
        // Por defecto: arranca con todos seleccionados (lo común es que el pago cubra todos los pendientes del mes).
        setSeleccionados(new Set(data.map(p => p.ingresoId)))
      }
      setCargandoPend(false)
    })
  }, [apiFetch, form.obraSocialId, form.consultorioId])

  useEffect(() => {
    if (tab !== 'particular') return
    setCargandoPart(true)
    apiFetch('/finanzas/ingresos/pendientes-particulares').then(async res => {
      if (res?.ok) setPendientesPart(await res.json())
      setCargandoPart(false)
    })
  }, [tab, apiFetch])

  function toggleIngreso(id) {
    setSeleccionados(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }
  function toggleTodos() {
    if (seleccionados.size === pendientes.length) setSeleccionados(new Set())
    else setSeleccionados(new Set(pendientes.map(p => p.ingresoId)))
  }

  const fmtPesos = n => n == null ? '—' : new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)

  const puedeGuardar = form.obraSocialId && form.consultorioId && form.fecha && form.montoRecibido && form.medioPagoId && seleccionados.size > 0 && !guardando

  async function guardar() {
    if (!puedeGuardar) return
    setGuardando(true); setError(null)
    const res = await apiFetch('/cobros-os', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        obraSocialId:  Number(form.obraSocialId),
        consultorioId: Number(form.consultorioId),
        fecha:         form.fecha,
        montoRecibido: Number(form.montoRecibido),
        medioPagoId:   Number(form.medioPagoId),
        descripcion:   form.descripcion || null,
        ingresoIds:    Array.from(seleccionados),
      }),
    })
    setGuardando(false)
    if (res?.ok) onCreado?.()
    else {
      const err = await res?.json().catch(() => null)
      setError(err?.error || 'Error al registrar el cobro')
    }
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.gray2 }}>
      <PageBar>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
          <BackBtn onClick={onVolver} />
          <PageTitle>Registrar cobro</PageTitle>
        </div>
      </PageBar>

      {/* ── tabs ── */}
      <div style={{ padding: isMobile ? '0 16px' : '0 24px', borderBottom: `1px solid ${T.gray1}`, background: T.white, flexShrink: 0 }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', gap: 0 }}>
          {[
            { key: 'os',         label: 'Obra social' },
            { key: 'particular', label: 'Particular'  },
          ].map(t => {
            const sel = tab === t.key
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '14px 18px', fontFamily: T.font, fontSize: 13, fontWeight: sel ? 600 : 400, letterSpacing: '-0.01em', color: sel ? T.black : T.gray4, borderBottom: sel ? `2px solid ${T.black}` : '2px solid transparent', marginBottom: -1 }}>
                {t.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* OBRA SOCIAL: layout contable de 3 capas (selector arriba / lista scrolleable / cobro flotante abajo) */}
      {tab === 'os' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>

          {/* Capa 1: card con los selectores de OS y consultorio — fijo arriba */}
          <div style={{ flexShrink: 0, padding: isMobile ? '14px 16px 8px' : '18px 24px 8px' }}>
            <div style={{ maxWidth: 720, margin: '0 auto' }}>
              <div style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 12, padding: '14px 18px', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Obra social *</label>
                  <select value={form.obraSocialId} onChange={e => setForm(f => ({ ...f, obraSocialId: e.target.value }))}
                    style={{ width: '100%', marginTop: 7, fontFamily: T.font, fontSize: 15, border: '1px solid #e0e0dc', borderRadius: 10, padding: '13px 16px', outline: 'none', color: form.obraSocialId ? T.black : T.gray5, background: T.white, boxSizing: 'border-box', appearance: 'none' }}>
                    <option value="">Seleccionar…</option>
                    {obrasSociales.map(os => <option key={os.id} value={os.id}>{os.nombre}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Consultorio *</label>
                  <select value={form.consultorioId} onChange={e => setForm(f => ({ ...f, consultorioId: e.target.value }))}
                    style={{ width: '100%', marginTop: 7, fontFamily: T.font, fontSize: 15, border: '1px solid #e0e0dc', borderRadius: 10, padding: '13px 16px', outline: 'none', color: form.consultorioId ? T.black : T.gray5, background: T.white, boxSizing: 'border-box', appearance: 'none' }}>
                    <option value="">Seleccionar…</option>
                    {(consultorios || []).map(c => <option key={c.id} value={c.id}>{capitalizar(c.nombre)}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Capa 2: card con la lista de pendientes — scrolleable, ocupa el espacio que queda */}
          <div style={{ flex: 1, overflow: 'hidden', minHeight: 0, padding: isMobile ? '4px 16px 8px' : '8px 24px 8px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ maxWidth: 720, margin: '0 auto', width: '100%', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
              <div style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 12, padding: '14px 18px 12px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflow: 'hidden', minHeight: 0 }}>
                {!form.obraSocialId || !form.consultorioId ? (
                  <div style={{ padding: '32px 16px', textAlign: 'center', fontSize: 12, color: T.gray4, fontFamily: T.font }}>
                    Elegí una obra social y un consultorio para ver las consultas pendientes.
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                      <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>
                        Consultas pendientes ({pendientes.length})
                      </span>
                      {pendientes.length > 0 && (
                        <button type="button" onClick={toggleTodos}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4, padding: 0, textDecoration: 'underline' }}>
                          {seleccionados.size === pendientes.length ? 'Desmarcar todos' : 'Marcar todos'}
                        </button>
                      )}
                    </div>
                    {cargandoPend ? (
                      <div style={{ padding: '24px', textAlign: 'center', fontSize: 12, color: T.gray5, fontFamily: T.font }}>Cargando…</div>
                    ) : pendientes.length === 0 ? (
                      <div style={{ padding: '32px 16px', textAlign: 'center', fontSize: 12, color: T.gray4, fontFamily: T.font, background: T.gray2, borderRadius: 8 }}>
                        Esta obra social no tiene consultas pendientes de cobro.
                      </div>
                    ) : (
                      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingRight: 2 }}>
                        {pendientes.map(p => {
                          const sel = seleccionados.has(p.ingresoId)
                          const consultaLike = { ...p, tipoPago: 'OBRA_SOCIAL', estadoIngreso: 'PENDIENTE' }
                          return (
                            <ConsultaCard
                              key={p.ingresoId}
                              a={consultaLike}
                              fmtMonto={fmtPesos}
                              fmtTipo={t => t}
                              fullWidth
                              selectable
                              selected={sel}
                              onToggleSelect={() => toggleIngreso(p.ingresoId)}
                            />
                          )
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Capa 3: panel flotante con los datos del cobro — visible cuando hay OS + consultorio elegidos */}
          {form.obraSocialId && form.consultorioId && (
            <div style={{ flexShrink: 0, background: T.white, borderTop: `1px solid ${T.gray1}`, boxShadow: '0 -4px 14px rgba(0,0,0,0.06)' }}>
              <div style={{ maxWidth: 720, margin: '0 auto', padding: isMobile ? '12px 16px' : '14px 24px', display: 'flex', flexDirection: 'column', gap: 10 }}>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>
                    Datos del cobro
                  </span>
                  <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4 }}>
                    {seleccionados.size > 0
                      ? `${seleccionados.size} ${seleccionados.size === 1 ? 'consulta seleccionada' : 'consultas seleccionadas'}`
                      : 'Tildá las consultas que cubre este pago'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'minmax(140px, 1fr) minmax(140px, 1fr) minmax(160px, 1fr) minmax(180px, 1.4fr)', gap: 10 }}>
                  <div>
                    <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Fecha *</label>
                    <FechaInput value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))}
                      style={{ marginTop: 7, fontSize: 15, borderRadius: 10, padding: '13px 16px' }} />
                  </div>
                  <div>
                    <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Monto *</label>
                    <MontoInput value={form.montoRecibido}
                      onChange={e => setForm(f => ({ ...f, montoRecibido: e.target.value }))}
                      style={{ marginTop: 7, fontSize: 15, borderRadius: 10, padding: '13px 16px' }} />
                  </div>
                  <div>
                    <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Medio *</label>
                    <select value={form.medioPagoId} onChange={e => setForm(f => ({ ...f, medioPagoId: e.target.value }))} required
                      style={{ width: '100%', marginTop: 7, fontFamily: T.font, fontSize: 15, border: '1px solid #e0e0dc', borderRadius: 10, padding: '13px 16px', outline: 'none', color: form.medioPagoId ? T.black : T.gray5, background: T.white, boxSizing: 'border-box', appearance: 'none' }}>
                      <option value="" disabled>Seleccionar…</option>
                      {mediosPago.map(mp => <option key={mp.id} value={mp.id}>{mp.nombre}</option>)}
                    </select>
                  </div>
                  <div style={{ gridColumn: isMobile ? '1 / -1' : 'auto' }}>
                    <label style={{ fontFamily: T.font, fontSize: 13, fontWeight: 600, color: '#555' }}>Notas</label>
                    <input value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
                      placeholder="Ej: comprobante 1234"
                      style={{ width: '100%', marginTop: 7, fontFamily: T.font, fontSize: 15, border: '1px solid #e0e0dc', borderRadius: 10, padding: '13px 16px', outline: 'none', color: T.black, boxSizing: 'border-box' }} />
                  </div>
                </div>

                {error && (
                  <div style={{ fontFamily: T.font, fontSize: 12, color: T.red, padding: '8px 12px', background: '#fef2f2', border: '1px solid #fee2e2', borderRadius: 8 }}>{error}</div>
                )}

                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <Btn variant="outline" onClick={onVolver} disabled={guardando}>Cancelar</Btn>
                  <Btn onClick={guardar} disabled={!puedeGuardar}>{guardando ? 'Guardando…' : 'Registrar cobro'}</Btn>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* PARTICULAR: queda con el layout actual (solo lectura por ahora) */}
      {tab === 'particular' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '16px 16px 24px' : '20px 24px 24px' }}>
          <div style={{ maxWidth: 720, margin: '0 auto' }}>
            <div style={{ background: T.white, border: `1px solid ${T.gray1}`, borderRadius: 12, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <span style={{ fontFamily: T.font, fontSize: 12, color: T.gray4, lineHeight: 1.5 }}>Estas son las consultas particulares pendientes de cobro. Por ahora se muestran a modo informativo.</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: T.mono, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.gray4 }}>
                  Consultas pendientes ({pendientesPart.length})
                </span>
              </div>
              {cargandoPart ? (
                <div style={{ padding: '24px', textAlign: 'center', fontSize: 12, color: T.gray5, fontFamily: T.font }}>Cargando…</div>
              ) : pendientesPart.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', fontSize: 12, color: T.gray4, fontFamily: T.font, background: T.gray2, borderRadius: 8 }}>
                  No hay consultas particulares pendientes de cobro.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {pendientesPart.map(p => {
                    const consultaLike = { ...p, tipoPago: 'PARTICULAR', estadoIngreso: 'PENDIENTE' }
                    return (
                      <ConsultaCard
                        key={p.ingresoId}
                        a={consultaLike}
                        fmtMonto={fmtPesos}
                        fmtTipo={t => t}
                        fullWidth
                      />
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
