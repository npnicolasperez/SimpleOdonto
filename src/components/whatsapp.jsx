import { useContext } from 'react'
import { DemoContext } from '../demo/DemoContext.js'
import { T } from '../lib/theme.js'
import { estadoTelefono, linkRecordatorio, mensajeRecordatorio, puedeRecordar } from '../lib/whatsapp.js'
import { useAlert } from './ui.jsx'

export const VERDE_WA = '#25D366'
const VERDE_WA_TEXTO = '#128C4B' // más oscuro: el verde de marca no llega a contraste AA como texto

/** Logo de WhatsApp (Simple Icons, CC0). */
export function IcoWhatsApp({ size = 16, color = VERDE_WA }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  )
}

/**
 * Abre WhatsApp con el recordatorio escrito. No se muestra si el turno no tiene un
 * paciente con celular válido o si está cancelado.
 * compacto: solo el ícono (para listas).
 */
export function BtnRecordarWhatsApp({ turno, usuario, compacto = false, onAbrir }) {
  const demoMode = useContext(DemoContext)
  const { openAlert, dialog } = useAlert()
  if (!puedeRecordar(turno)) return null
  function abrir(e) {
    e.stopPropagation()
    // En la demo los teléfonos son inventados (podrían ser de alguien real): mostramos el mensaje sin abrir WhatsApp.
    if (demoMode) {
      openAlert(`En tu cuenta se abre WhatsApp con este mensaje listo para enviar:\n\n"${mensajeRecordatorio(turno, usuario)}"`, { title: 'Recordatorio por WhatsApp', buttonLabel: 'Entendido' })
      return
    }
    const url = linkRecordatorio(turno, usuario)
    if (url) window.open(url, '_blank', 'noopener')
    onAbrir?.()
  }
  if (compacto) {
    return (<>
      <button type="button" onClick={abrir} title="Recordar por WhatsApp" aria-label="Recordar por WhatsApp"
        style={{ width: 36, height: 36, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, cursor: 'pointer' }}>
        <IcoWhatsApp size={18} />
      </button>
      {dialog}
    </>)
  }
  return (<>
    <button type="button" onClick={abrir}
      style={{ width: '100%', padding: '0.6rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: T.white, color: VERDE_WA_TEXTO, border: '1px solid #bbf7d0', borderRadius: 8, fontFamily: T.font, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
      <IcoWhatsApp size={16} /> Recordar por WhatsApp
    </button>
    {dialog}
  </>)
}

/** Aviso debajo del campo celular: para qué sirve y si el número está bien. */
export function AyudaTelefono({ valor }) {
  const estado = estadoTelefono(valor)
  const base = { fontFamily: T.font, fontSize: 12, lineHeight: 1.4, marginTop: 6, display: 'flex', alignItems: 'flex-start', gap: 6 }
  if (estado === 'ok') {
    return <div style={{ ...base, color: VERDE_WA_TEXTO }}><IcoWhatsApp size={13} /> Listo para mandarle recordatorios de turnos por WhatsApp.</div>
  }
  if (estado === 'sinCaracteristica') {
    return <div style={{ ...base, color: '#b45309' }}>Falta la característica (ej.: 351). Sin ella no se le pueden mandar recordatorios por WhatsApp.</div>
  }
  if (estado === 'invalido') {
    return <div style={{ ...base, color: '#b45309' }}>Revisá el número: así no se le pueden mandar recordatorios por WhatsApp.</div>
  }
  return <div style={{ ...base, color: T.gray3 }}>Con característica, ej.: 351 704-4827. Sirve para mandarle recordatorios de turnos por WhatsApp.</div>
}
