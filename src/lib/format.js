export const PARTICULAS_NOMBRE = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'das', 'do', 'dos', 'di', 'van', 'von'])

/**
 * Muestra nombres con mayúscula inicial ("perez, nicolas" → "Perez, Nicolas") sin tocar lo guardado.
 * Respeta palabras que ya traen mayúsculas (OSDE, McDonald) y partículas internas ("de la").
 */
export function capitalizar(txt) {
  if (txt == null || txt === '') return txt
  return String(txt).split(/(\s+|-)/).map((w, i) => {
    if (!w || /^(\s+|-)$/.test(w) || w !== w.toLocaleLowerCase('es')) return w
    if (i > 0 && PARTICULAS_NOMBRE.has(w)) return w
    return w.charAt(0).toLocaleUpperCase('es') + w.slice(1)
  }).join('')
}

/** Fecha en formato DD/MM/AAAA. Acepta 'AAAA-MM-DD' (sin pasar por Date, que la tomaría como UTC
 *  y mostraría el día anterior en Argentina) o un ISO con hora. */
export function fmtFecha(iso) {
  if (!iso) return '—'
  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso))
  if (soloFecha) return `${soloFecha[3]}/${soloFecha[2]}/${soloFecha[1]}`
  const d = new Date(iso)
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Monto en pesos: $25.000 (sin decimales salvo que tenga centavos: $45,50). */
export function fmtMonto(m) {
  if (m == null || m === '' || isNaN(Number(m))) return '—'
  const n = Number(m)
  const conCentavos = Math.round(n * 100) % 100 !== 0
  return `$${n.toLocaleString('es-AR', { minimumFractionDigits: conCentavos ? 2 : 0, maximumFractionDigits: 2 })}`
}

export function fmtFechaHora(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' +
         d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
}

/* ─── App ─────────────────────────────────────────────────────── */

export const fmtMontoFirma = m => m != null && !isNaN(Number(m))
  ? `$${Number(m).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  : null

export const fmtPrecio = (n) => n.toLocaleString('es-AR')

/** Devuelve edad en años a partir de un ISO YYYY-MM-DD. Null si no hay fecha. */
export function calcularEdad(fechaNacISO) {
  if (!fechaNacISO) return null
  const [y, m, d] = fechaNacISO.split('-').map(Number)
  if (!y) return null
  const hoy = new Date()
  let edad = hoy.getFullYear() - y
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) edad--
  return edad
}

/** "Hace 3 días", "Hace 2 meses", "Hoy", "Ayer" — a partir de un ISO YYYY-MM-DD. */
export function relativeDias(fechaISO) {
  if (!fechaISO) return null
  const [y, m, d] = fechaISO.split('-').map(Number)
  if (!y) return null
  const t = new Date(y, m - 1, d).getTime()
  const hoy = new Date(); hoy.setHours(0,0,0,0)
  const diff = Math.round((hoy.getTime() - t) / (1000 * 60 * 60 * 24))
  if (diff === 0)  return 'Hoy'
  if (diff === 1)  return 'Ayer'
  if (diff < 7)    return `Hace ${diff} días`
  if (diff < 30)   { const s = Math.floor(diff / 7); return s === 1 ? 'Hace 1 semana' : `Hace ${s} semanas` }
  if (diff < 365)  { const m2 = Math.floor(diff / 30); return m2 === 1 ? 'Hace 1 mes' : `Hace ${m2} meses` }
  const a = Math.floor(diff / 365)
  return a === 1 ? 'Hace 1 año' : `Hace ${a} años`
}

/** "10/7" a partir de ISO YYYY-MM-DD. */
export function fechaCorta(fechaISO) {
  if (!fechaISO) return null
  const [, m, d] = fechaISO.split('-').map(Number)
  return `${d}/${m}`
}

// Fecha local (no UTC: después de las 21 h en Argentina, toISOString ya devuelve el día siguiente).
export const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** Consultorio sugerido para una consulta o turno nuevo: el último usado, o el único que haya. */
export const CLAVE_ULTIMO_CONSULTORIO = 'ultimo-consultorio-id'

export function consultorioHabitual(consultorios) {
  if (!Array.isArray(consultorios) || consultorios.length === 0) return ''
  let ultimo = null
  try { ultimo = localStorage.getItem(CLAVE_ULTIMO_CONSULTORIO) } catch {}
  if (ultimo && consultorios.some(c => String(c.id) === ultimo)) return ultimo
  return consultorios.length === 1 ? String(consultorios[0].id) : ''
}

export function recordarConsultorio(id) {
  if (!id) return
  try { localStorage.setItem(CLAVE_ULTIMO_CONSULTORIO, String(id)) } catch {}
}

export function startOfWeek(date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

export function addDays(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

export function toLocalISOString(date) {
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`
}

export function formatFechaHoraInput(fechaHora) {
  if (!fechaHora) return ''
  const d = new Date(fechaHora)
  if (isNaN(d)) return ''
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const DIAS_SEMANA_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export const MESES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export function nombrePaciente(t) {
  if (t.pacienteNombre) return capitalizar(`${t.pacienteApellido ?? ''} ${t.pacienteNombre}`.trim())
  return capitalizar(t.nombrePacienteLibre) || 'Sin nombre'
}

export function formatHora(fechaHora) {
  const d = new Date(fechaHora)
  if (isNaN(d)) return ''
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export const fmtPesos = n => n == null ? '—' : new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)

export const MESES_LABEL = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

export function mesStr(year, month) {
  return `${String(year)}-${String(month).padStart(2, '0')}`
}
