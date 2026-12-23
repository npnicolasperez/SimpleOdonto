import { capitalizar, formatHora } from './format.js'

/**
 * Recordatorio manual por WhatsApp: armamos un link wa.me con el mensaje escrito y el
 * profesional lo envía desde su propio WhatsApp. Sin API ni costo.
 *
 * wa.me necesita el número internacional solo con dígitos. En Argentina, para celulares:
 * 54 + 9 + característica sin 0 + número sin 15  →  0351 15 704-4827 = 5493517044827.
 * El teléfono se guarda como lo escribió el profesional; acá lo convertimos.
 */

/** Devuelve el número listo para wa.me, o null si no se puede (falta característica, etc.). */
export function numeroWhatsApp(tel) {
  if (!tel) return null
  const crudo = String(tel).trim()
  let d = crudo.replace(/\D/g, '')
  if (!d) return null
  const conMas = crudo.startsWith('+') || d.startsWith('00')
  if (d.startsWith('00')) d = d.slice(2)
  // Número de otro país escrito con + (ej. +598 ...): lo usamos tal cual.
  if (conMas && !d.startsWith('54')) return d.length >= 8 && d.length <= 15 ? d : null
  if (d.startsWith('54') && d.length >= 12) {
    d = d.slice(2)
    if (d.startsWith('9')) d = d.slice(1)
  }
  if (d.startsWith('0')) d = d.slice(1)
  // característica (2 a 4 dígitos) + 15 + número: sacamos el 15.
  if (d.length === 12) {
    for (const i of [2, 3, 4]) {
      if (d.slice(i, i + 2) === '15') { d = d.slice(0, i) + d.slice(i + 2); break }
    }
  }
  // En Argentina característica + número siempre suman 10 dígitos.
  return d.length === 10 ? '549' + d : null
}

/** Para el aviso debajo del campo teléfono. */
export function estadoTelefono(tel) {
  if (!tel || !String(tel).trim()) return 'vacio'
  if (numeroWhatsApp(tel)) return 'ok'
  const n = String(tel).replace(/\D/g, '').replace(/^0/, '').length
  return n >= 6 && n <= 9 ? 'sinCaracteristica' : 'invalido'
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const dd = n => String(n).padStart(2, '0')

export function mensajeRecordatorio(t, usuario, ahora = new Date()) {
  const f = new Date(t.fechaHora)
  const diaTurno = new Date(f.getFullYear(), f.getMonth(), f.getDate())
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  const dif = Math.round((diaTurno - hoy) / 86400000)
  const fecha = `${DIAS[f.getDay()]} ${dd(f.getDate())}/${dd(f.getMonth() + 1)}`
  const cuando = dif === 0 ? `hoy, ${fecha},` : dif === 1 ? `mañana, ${fecha},` : `el ${fecha}`
  const nombre = capitalizar((t.pacienteNombre || '').trim().split(/\s+/)[0] || '')
  const prof = [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ').trim()
  const con = prof ? ` con ${capitalizar(prof)}` : ''
  const lugar = t.consultorioNombre ? ` en ${capitalizar(t.consultorioNombre)}` : ''
  return `¡Hola${nombre ? ' ' + nombre : ''}! Te recuerdo tu turno${con} ${cuando} a las ${formatHora(t.fechaHora)}${lugar}. ` +
    'Si no podés venir, avisame por acá. ¡Gracias!'
}

/** Turnos con paciente registrado y celular válido, que no estén cancelados (aunque el horario ya haya pasado). */
export function puedeRecordar(t) {
  return !!t && !!t.pacienteId && t.estado !== 'CANCELADO' && !!numeroWhatsApp(t.pacienteTelefono)
}

export function linkRecordatorio(t, usuario) {
  const num = numeroWhatsApp(t.pacienteTelefono)
  return num ? `https://wa.me/${num}?text=${encodeURIComponent(mensajeRecordatorio(t, usuario))}` : null
}
