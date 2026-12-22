export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api'

// Cloudflare Turnstile — sitekey pública (va en el HTML, no es secreta).
export const TURNSTILE_SITEKEY = import.meta.env.VITE_TURNSTILE_SITEKEY ?? '0x4AAAAAADaI7NQj1V3qw4BK'

// Token de la URL de la guía pública. Vive en /bienvenida/{TOKEN}. No es secreto duro
// (se comparte por mail), pero al ser un UUID no es adivinable + Google no lo indexa por
// robots.txt. Para rotarlo: setear VITE_GUIA_TOKEN en Railway (front) + GUIA_TOKEN en el
// back (con el mismo valor) y redeploy.
export const GUIA_TOKEN = import.meta.env.VITE_GUIA_TOKEN ?? '2f89a8b7-fde0-4fff-af9e-f63adcad8c68'
