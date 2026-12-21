# holaDoc — Plan de mejoras UI/UX para implementar

> Este archivo es para un agente de código. Arriba están las instrucciones de trabajo; abajo, la auditoría completa con el detalle de cada mejora y el plan priorizado en 3 etapas.

## Instrucciones para el agente

Sos el desarrollador encargado de implementar las mejoras de UI/UX de holaDoc, un SaaS de gestión clínica para profesionales de la salud independientes (turnos, historia clínica, odontograma, estudios, finanzas). La app local corre en `http://localhost:4000/`.

### Cómo trabajar

1. Trabajá **solo la Etapa 1** del "Plan de mejoras priorizado" (al final de este archivo), ítem por ítem y en orden.
2. Para cada ítem, buscá su código (L = landing, F = formularios, N = navegación, M = mobile) en las tablas de la auditoría y leé el problema y la mejora propuesta. Los ítems sin código tienen su detalle en la sección "App interna por sección".
3. Antes de tocar código, ubicá los componentes involucrados y entendé el estilo del proyecto. Hacé el menor cambio posible que resuelva el ítem, reutilizando componentes y estilos existentes.
4. Verificá cada cambio en escritorio y en 375 px de ancho.
5. Hacé **un commit por ítem**, con el código en el mensaje (ej: `M4: área táctil mínima de 44px`).
6. Marcá el ítem como hecho (`- [x]`) en el checklist de este archivo.
7. Al terminar la Etapa 1, **frená** y entregá un resumen: qué hiciste, qué archivos tocaste, qué quedó pendiente y por qué. No empieces la Etapa 2 sin confirmación.

### Reglas

- No modifiques datos, el esquema de la base ni migraciones sin preguntar.
- No toques la integración con Mercado Pago, el login con Google ni la sincronización con Google Calendar, salvo que el ítem lo pida explícitamente.
- Textos legales (privacidad, términos): armá la estructura y las páginas con texto de relleno claramente marcado como `[COMPLETAR]`. No inventes contenido legal.
- Si un ítem es ambiguo o requiere una decisión de producto (color de acento, textos comerciales, etc.), salteálo y anotalo en la lista "Pendientes de decisión" al final del resumen.
- Los formatos estándar para toda la app son: fechas `DD/MM/AAAA`, montos `$25.000` (sin decimales), nombres capitalizados (`Gómez, Juan`), botones en sentence case.
- Todo texto visible en la interfaz va en español rioplatense (vos), como el resto de la app.

### Criterio de "hecho" para cada ítem

- El problema descrito en la auditoría ya no se reproduce.
- No hay regresiones visibles en las otras pantallas que usan el mismo componente.
- Se ve bien en escritorio y en 375 px.
- No quedan errores nuevos en la consola del navegador.

---

# Auditoría UI/UX de holaDoc (19/12/2026)

## Resumen ejecutivo

holaDoc tiene una base visual prolija y una arquitectura simple (4 secciones de uso diario), pero pierde confianza y eficiencia por detalles: textos ilegibles, datos que no coinciden entre pantallas y una navegación sin URLs.

**Las 5 mejoras más importantes**

1. **Rutas reales en la app.** Hoy todo vive en `/`: el botón Atrás del navegador saca de la app y F5 pierde el contexto.
2. **Alergias destacadas como alerta.** Hoy se ven igual que cualquier otro dato: es un riesgo clínico.
3. **Cobros pendientes coherentes.** Inicio muestra 1 pendiente, la ficha $25.000 y Finanzas “todo al día”.
4. **Legibilidad.** Ningún texto debajo de 12 px ni más claro que #6B6B6B; hoy hay textos de 9–10 px en #AAA y #C4C4C4.
5. **Confianza en la landing.** Política de privacidad, términos, contacto y testimonios; hoy el footer solo tiene el dominio.

Lo que ya funciona y hay que conservar: login con Google en un clic, ficha del paciente en dos columnas, un solo plan con toggle mensual/anual, y la cefalometría como diferencial visible.

## Alcance

- **Sitio público:** holadocapp.com en escritorio y en mobile (375 px), modales de demo, registro y login.
- **App interna:** entorno local (localhost:4000) con datos de prueba: Inicio, Pacientes, ficha (historia clínica, odontograma, estudios), Nueva consulta, Turnos (día, semana y modal), Finanzas, Configuración y Especialidades. No se guardó ni modificó ningún dato.
- **Criterios:** heurísticas de Nielsen, contraste WCAG 2.1 AA, consistencia visual y cantidad de clics por tarea frecuente.
- **Mobile: landing y app interna simuladas en 375 px de ancho**.

## Sitio público (landing)

La landing es limpia y creíble, pero tiene dos caminos de entrada que compiten entre sí y la confianza depende de detalles que hoy faltan (legales, contacto, prueba social).

**Lo que funciona bien**

- Titular claro y con beneficio (“Ordená tu consultorio en un solo lugar”) y bajada que nombra las 4 funciones.
- Capturas reales del producto en el hero, incluida la cefalometría: es un diferencial fuerte y se ve.
- Un solo plan con toggle Mensual/Anual y “-24%”: decisión simple.
- Jerarquía de headings correcta (un H1, H2 por sección) y `alt` descriptivo en imágenes.

**Problemas y mejoras**

| # | Problema | Por qué importa | Mejora | Prioridad |
| --- | --- | --- | --- | --- |
| L1 | Tres CTAs distintos para lo mismo: “Probá HolaDoc gratis”, “Solicitar acceso” y “Ver planes”, más “Solicitar acceso” en el header que solo hace scroll a precios | El usuario no entiende qué diferencia hay entre probar y solicitar; diluye la conversión | Un CTA primario único (“Probar gratis”) y uno secundario (“Ver precios”). En el header: “Precios” como link y “Probar gratis” como botón | Alta |
| L2 | El header dice “¿Ya probaste HolaDoc y querés crear tu cuenta?”: texto largo que compite con el logo y el botón | Ruido en la zona de más atención; en mobile no entra | Header con logo, 3 links (Funciones, Precios, FAQ) e “Iniciar sesión” + CTA | Alta |
| L3 | El footer solo tiene “holadocapp.com · para profesionales de la salud” | En un software que guarda historias clínicas, la falta de Política de privacidad, Términos y contacto baja la confianza y puede ser un problema legal (Ley 25.326 de datos personales y Ley 26.529 de historia clínica) | Footer con Privacidad, Términos, contacto (mail y WhatsApp), CUIT/razón social y “Tus datos están cifrados y respaldados” | Alta |
| L4 | No hay prueba social: ni testimonios, ni cantidad de profesionales, ni logos | Es la objeción principal de un médico que va a pasar sus pacientes a un sistema nuevo | 2–3 testimonios con foto, nombre y especialidad, aunque sean de beta testers | Alta |
| L5 | No hay sección de seguridad y datos | Pregunta número uno del público: “¿dónde quedan mis pacientes?” | Bloque corto: hosting, backups, cifrado, acceso solo con Google, exportación de datos | Media |
| L6 | Microtextos en DM Mono de 9,5–10 px, mayúsculas y gris claro (#AAA, #C4C4C4) | Contraste de 2,3:1 y 1,6:1 sobre blanco; WCAG pide 4,5:1. Ilegible para un público de 40+ años | Mínimo 12 px, gris #666 o más oscuro; mono solo para eyebrows cortos | Alta |
| L7 | El FAQ tiene solo 3 preguntas | Deja sin responder objeciones clave | Sumar: migrar pacientes existentes, si funciona en celular, qué pasa si cancelo, si sirve para varias especialidades, si emite recetas/facturas | Media |
| L8 | Precio anual mostrado como “$21.900 por mes” con el total en mono gris diminuto | El monto que realmente se paga queda escondido; puede sentirse engañoso | Mostrar “$262.800/año” con “equivale a $21.900/mes” debajo, en texto legible | Media |
| L9 | Solo 4 funcionalidades en tarjetas sin captura | Las tarjetas son genéricas; el diferencial (odontograma, cefalometría, obras sociales) no se ve | Sección alternada imagen + texto por función, con capturas o GIFs cortos | Media |
| L10 | No hay imagen Open Graph (`og:image`) | Al compartir el link por WhatsApp sale sin vista previa, y WhatsApp es tu canal principal | Agregar og:image, og:title y og:description | Baja (esfuerzo mínimo) |

## Formularios de demo, registro y login

El login con Google es de un solo clic y está bien resuelto; la fricción está en los dos formularios de alta, que piden datos de más o no explican por qué el botón está deshabilitado.

| # | Problema | Mejora | Prioridad |
| --- | --- | --- | --- |
| F1 | Botón “Enviarme la guía” / “Solicitar acceso” gris deshabilitado sin explicación; en la demo hay un hueco blanco grande donde carga el captcha | Botón siempre activo y validar al enviar, con mensajes por campo. Reservar la altura del captcha o usar Turnstile en modo invisible | Alta |
| F2 | Los placeholders (“maria@consultorio.com”, “María”) tienen color casi igual al texto ingresado | Se confunden con datos ya cargados. Placeholder más claro (#9CA3AF) o eliminarlo, ya que hay label | Media |
| F3 | “Confirmar email” en el registro | Campo redundante: el usuario va a entrar con Google, y el email se valida en ese momento. Eliminarlo | Media |
| F4 | El registro dice “te contactamos para darte acceso anticipado” pero está ligado a un plan pago | Mensaje contradictorio. Decir “Te enviamos el link de pago por mail y activamos tu cuenta en menos de 24 h” | Media |
| F5 | Labels en DM Mono 10 px en mayúsculas con espaciado | Poco legibles. Labels en DM Sans 13–14 px, sentence case | Media |
| F6 | El aviso “HolaDoc funciona solo con cuentas de Google” aparece recién dentro del formulario | El que no tiene Gmail se entera tarde. Mencionarlo en precios y en el FAQ | Baja |
| F7 | El alta paga depende de un paso manual (te mandamos link de Mercado Pago, confirmamos y activamos) | Cada paso manual pierde clientes. A mediano plazo: checkout de Mercado Pago integrado con alta automática | Media (esfuerzo alto) |
| F8 | En el modal de login, “Registrarme” lleva a un flujo pago, no a la demo gratis | Un curioso que llega por login no encuentra la prueba. Ofrecer ambos: “Probar gratis” y “Ver planes” | Baja |

## App interna por sección

La app tiene una base sólida: menú lateral corto (4 secciones de uso diario), ficha de paciente bien organizada y formularios con defaults razonables. Los problemas más serios son de navegación (no hay URLs), de consistencia de datos entre pantallas y de seguridad clínica (alergias sin destacar).

### Navegación general

| # | Problema | Mejora | Prioridad |
| --- | --- | --- | --- |
| N1 | La URL nunca cambia: todas las pantallas viven en `/` y los ítems del menú son `button`, no links | Agregar rutas (`/pacientes`, `/pacientes/:id`, `/turnos`, `/finanzas`). Hoy el botón Atrás del navegador sale de la app, F5 te devuelve al Inicio y no se puede abrir un paciente en otra pestaña ni compartir un link | Alta |
| N2 | No hay acciones rápidas globales | Botón “+ Nuevo” fijo (turno, paciente, consulta) o atajo de teclado; y un buscador global de pacientes en el header. Es la tarea que más se repite en el día | Alta |
| N3 | “Ajustes” en el menú abre una pantalla titulada “Configuración”, dentro de una sección del menú también llamada “Configuración”; “Especialidades” va aparte | Unificar: un solo ítem “Configuración” con pestañas Medios de pago, Obras sociales, Consultorios, Especialidades y Mi cuenta | Media |
| N4 | “Cerrar sesión” tiene el mismo peso visual que “Generar reporte” en la barra lateral, y el avatar del header no hace nada | Mover “Cerrar sesión” y “Mi cuenta” a un menú en el avatar. Dejar en la barra lateral solo lo de uso diario | Media |
| N5 | El logo de la app es una “D” y el de la landing es “hD” | Usar el mismo isotipo en todos lados, incluido el favicon | Baja |
| N6 | Cada pantalla tiene un encabezado distinto: saludo grande en Inicio, barra chica en Pacientes/Turnos/Especialidades, H1 grande en Configuración | Un componente único de encabezado de página: título, subtítulo opcional y acción primaria a la derecha | Media |

### Inicio

- Bien: el saludo con la fecha y las tarjetas “Turnos sin confirmar” y “Cobros pendientes” apuntan a acciones reales.
- El bloque negro “Tu agenda de hoy” ocupa 160 px aunque esté vacío y no ofrece acción. Mejora: estado vacío con botón “Agendar turno” y, si no hay turnos hoy, mostrar los próximos.
- “$0 ↑ vs noviembre” en verde: una flecha positiva con cero ingresos es engañosa. Mostrar la variación solo si hay datos, con el porcentaje.
- El saludo dice “nicolas” en minúscula y el header “NICOLAS PEREZ” en mayúsculas. Normalizar los nombres al guardarlos (capitalizar).

### Pacientes (listado)

- Bien: buscador por nombre o DNI arriba, contador, “Próximo turno” en verde.
- Nombres inconsistentes: “juan, gomez” (nombre, apellido) y “perez, nicolas” (apellido, nombre), en minúscula. Definir un formato (“Gómez, Juan”) y capitalizar al guardar.
- Cada tarjeta mide unos 110 px de alto: con 300 pacientes son 33.000 px de scroll. Ofrecer una vista de tabla compacta (nombre, DNI, obra social, última visita, saldo) con ordenamiento y filtro por obra social.
- El chip de obra social es gris claro en mono de 10 px: poco legible.

### Ficha del paciente

- Bien: columna izquierda con datos fijos, derecha con pestañas (Historia clínica, Odontograma, Estudios), y el saldo pendiente y el próximo turno arriba de todo.
- **Alergias y medicaciones se ven igual que el resto de los datos.** Es un riesgo clínico. Si hay alergias, mostrarlas como alerta roja junto al nombre del paciente, también en la pantalla de nueva consulta.
- “Saldo pendiente $25.000” y “Sin turnos agendados” son solo texto. Hacerlos accionables: “Registrar cobro” y “Agendar turno”.
- El botón “Historia clínica” (que descarga) tiene el mismo nombre que la pestaña “Historia clínica”. Renombrarlo “Descargar PDF” con ícono.
- Formatos mezclados en la misma pantalla: “2026-07-10”, “22/05/2026”, “JULIO DE 2026”; “$10.000,00” frente a “$25.000”. Usar siempre DD/MM/AAAA y montos sin decimales.
- Estudios: la lista no tiene miniatura de la imagen y repite el nombre del paciente en cada fila. Usar una grilla de miniaturas con título y fecha.
- El odontograma se muestra aunque el profesional sea de psicología. Mostrar pestañas según la especialidad.

### Nueva consulta

- Bien: el header negro con el paciente da contexto, los campos obligatorios están marcados y el texto de ayuda en “Motivo” es claro.
- La fecha arranca vacía y el consultorio sin elegir. Default: hoy y el último consultorio usado (o el único).
- “Firma del paciente · Próximamente” aparece en un flujo productivo. Ocultar funciones que todavía no existen.
- El formulario es largo (datos, pago, odontograma, firma). Dejar el botón “Guardar consulta” fijo abajo además de arriba y agrupar en secciones colapsables.
- El avatar del paciente sale en minúscula (“gj”) cuando en la ficha es “GJ”.

### Turnos

- Bien: vistas Día, Semana y Mes; línea roja de la hora actual; estado de sincronización con Google visible; modal de nuevo turno claro, con duración por chips.
- El título dice “19 De Diciembre De 2026” y “Semana Del 14...”. En español va “19 de diciembre de 2026”.
- La vista Día es la predeterminada aunque esté vacía. Para un consultorio, la Semana suele ser más útil; recordar la última vista elegida.
- En la vista semanal el turno solo dice “10:00 perez”. Mostrar nombre y apellido, motivo y color por estado más visible.
- El link “Desconectar” Google Calendar está pegado al estado, con el mismo peso. Moverlo a Configuración y pedir confirmación.
- El modal de nuevo turno propone las 09:00 aunque ya hayan pasado y no elige consultorio. Proponer el próximo horario libre y el consultorio habitual. Permitir crear un turno haciendo clic en el hueco del calendario.

### Finanzas

- Bien: filtro por consultorio en chips, balance del mes destacado, accesos directos a “+ Ingreso” y “+ Egreso”.
- **Datos contradictorios:** Finanzas dice “Sin cobros pendientes · todo al día”, mientras que Inicio muestra 1 cobro pendiente de Swiss Medical y la ficha del paciente un saldo de $25.000. Si Finanzas filtra por mes, aclararlo (“pendientes de diciembre”) y mostrar también el total histórico.
- Hay dos bloques negros (balance y “Ver todos los movimientos”) que compiten por atención. “Ver todos los movimientos” es una navegación: convertirlo en un link o pestaña, no en una tarjeta destacada.
- Los consultorios aparecen como “villa cabrera” y “Chateu”: capitalizar y validar los nombres.

### Configuración y Especialidades

- Especialidades tiene dos botones “+ Agregar” en la misma pantalla (header y junto al buscador). Dejar uno.
- Los candados en “Efectivo” y “Transferencia” no tienen explicación. Agregar un tooltip: “Medio de pago del sistema, no se puede borrar”.
- “Mi cuenta” está como cuarta pestaña de un catálogo. Va en el menú del avatar.

## Sistema visual

La estética monocromática (negro #111, blanco y gris cálido #F6F6F4) con DM Sans es moderna y transmite orden. El problema es que el gris claro y las letras diminutas se usan demasiado, y la legibilidad se resiente justo para el público objetivo.

| Elemento | Hoy | Recomendación |
| --- | --- | --- |
| Tipografía | DM Sans para el texto y DM Mono para labels, eyebrows y metadatos, casi siempre en mayúsculas con espaciado | Mantener DM Sans. Usar DM Mono solo para números (montos, DNI, horas). Labels de formularios y tarjetas en DM Sans 13 px, sentence case |
| Escala de tamaños | 13 tamaños distintos en la landing (9,5 a 64 px) y textos de 9–11 px en la app | Escala fija de 6 pasos: 12 · 14 · 16 · 20 · 28 · 40 px. Nada por debajo de 12 px |
| Grises de texto | #888, #999, #AAA, #A3A3A3 y #C4C4C4 mezclados | Dos grises nomás: #555 para texto secundario (7,5:1) y #6B6B6B para metadatos (5,3:1). Prohibir #AAA y más claros para texto |
| Color de acento | No hay: todo es negro; el naranja y el verde aparecen solo para estados | Sumar un color de marca (por ejemplo, un azul o verde salud) para links, foco y selección. El negro queda para acciones primarias |
| Colores de estado | Naranja (pendiente), verde (confirmado/positivo), rojo (egreso), con puntos de 6 px | Mantenerlos, pero con chip de fondo suave + texto, no solo un punto. Definir tokens: success, warning, danger, info |
| Botones | Primario negro en píldora, secundario con borde; textos en MAYÚSCULAS en la app y en sentence case en la landing | Un solo estilo: sentence case en todos lados. Tres variantes: primaria, secundaria y fantasma |
| Tarjetas | Radio de unos 16 px, borde gris finito, sin sombra | Bien. Revisar que los bloques negros se usen solo para una cosa por pantalla |
| Íconos | Íconos de trazo en la landing; en la app casi no hay; emoji 📊 en “Generar reporte” | Una sola librería (Lucide o similar) en el menú lateral, botones y estados vacíos. Sacar el emoji |
| Accesibilidad | 4 botones de ícono sin `aria-label`, sin links reales, sin foco visible personalizado | `aria-label` en botones de ícono, anillo de foco con el color de acento, navegación con teclado en modales |

Antes de seguir sumando pantallas, conviene documentar estos tokens (colores, tamaños, espaciado y componentes) en un archivo único, para que la landing y la app hablen el mismo idioma.

## Accesibilidad a funciones

Las tareas principales se hacen en 2–3 clics, lo cual está bien. Lo que cuesta es encontrar a un paciente desde cualquier lado y cerrar un cobro, porque no hay atajos globales y los estados de la ficha no son accionables.

| Tarea del día a día | Camino actual | Clics hoy | Propuesta | Clics propuestos |
| --- | --- | --- | --- | --- |
| Registrar una consulta | Pacientes → buscar → abrir ficha → Iniciar consulta | 3 + búsqueda | Buscador global en el header → paciente → Iniciar consulta; o desde el turno del día en Inicio | 2 |
| Agendar un turno | Turnos → + Nuevo turno → buscar paciente | 2 + búsqueda | “+ Nuevo” global, o clic en el hueco del calendario con fecha y hora precargadas | 1–2 |
| Agendar desde la ficha | No existe: hay que ir a Turnos y buscar de nuevo al paciente | 3 + búsqueda | Link “Agendar turno” en “Próximo turno” con el paciente precargado | 1 |
| Cobrar un saldo pendiente | Finanzas → Ver todos los movimientos → buscar → Registrar cobro | 3–4 | Botón “Registrar cobro” en la tarjeta de saldo de la ficha y en “Cobros pendientes” de Inicio | 1 |
| Confirmar turnos pendientes | Inicio → tarjeta “Turnos sin confirmar” → ? | 2+ | Lista con botón “Enviar recordatorio por WhatsApp” por turno | 1 por turno |
| Volver a la pantalla anterior | Flecha de la app; el Atrás del navegador saca de la app | — | Rutas reales (ver N1) | — |
| Ver un estudio | Ficha → Estudios → lista sin miniaturas → abrir | 3 | Grilla con miniaturas; los últimos estudios también en la historia clínica | 2 |

La arquitectura de información es correcta (Inicio, Pacientes, Turnos, Finanzas). Solo falta unificar Ajustes y Especialidades en una Configuración única.

## Mobile y responsive

La app tiene una versión mobile real (un breakpoint en 860 px, menú hamburguesa y botón flotante) y en 375 px no se rompe ni genera scroll horizontal. Los problemas son de prioridad: en el celular se esconde justo la información clínica y de cobro más importante, y los controles quedan chicos para el dedo.

### App interna en 375 px

| # | Problema | Mejora | Prioridad |
| --- | --- | --- | --- |
| M1 | En la ficha, saldo pendiente, próximo turno, **alergias** y medicación quedan escondidos detrás de “Ver datos” | Una franja fija debajo del nombre con alergias (en rojo, si hay), saldo y próximo turno. Lo demás puede seguir en “Ver datos” | Alta |
| M2 | El menú es una hamburguesa de 30×30 px: cada cambio de sección son 2 toques | Barra inferior fija con Inicio, Pacientes, Turnos y Finanzas (4 íconos + texto). Ajustes y Cerrar sesión van al avatar | Alta |
| M3 | El botón flotante “+” no dice qué hace y cambia según la pantalla: en la ficha abre una consulta directamente, en Finanzas convive con “+ Ingreso” y “+ Egreso” | Al tocarlo, mostrar un menú corto con texto (Nueva consulta, Nuevo turno, Nuevo paciente); o un botón extendido con etiqueta (“+ Consulta”) | Alta |
| M4 | Controles por debajo de 44 px de alto: menú (30), flechas de mes (30×30), chips de consultorio (30), ítems del menú (39), botones de la barra lateral (32) | Mínimo 44×44 px de área táctil, aunque el dibujo sea más chico | Alta |
| M5 | Nueva consulta tiene dos botones de guardar a la vez: “Guardar consulta” arriba y “GUARDAR” fijo abajo, con distinto texto y estilo, y no hay “Cancelar” visible | Dejar solo el botón fijo de abajo (“Guardar consulta”) y una X o “Cancelar” arriba. Si hay cambios sin guardar, pedir confirmación al salir | Media |
| M6 | Antes del contenido de la ficha se van unos 230 px en header, fila con la flecha Atrás y cabecera del paciente | Juntar la flecha Atrás y el nombre del paciente en una sola barra | Media |
| M7 | Turnos abre en vista Semana con 3,5 días visibles (la cuarta columna aparece cortada) y “Desconectar” Google Calendar ocupa una fila entera arriba | En mobile, vista “Agenda” (lista de turnos por día) como predeterminada; mover “Desconectar” a Configuración | Media |
| M8 | En Finanzas, cada indicador ocupa una fila completa: hacen falta 3 pantallas de scroll para ver un mes con $0 | Indicadores en grilla de 2 columnas y el balance más compacto | Media |
| M9 | En la lista de pacientes se pierden “Última visita” y “Próximo turno”, que en escritorio sí se ven | Mostrar al menos el próximo turno debajo del DNI | Baja |
| M10 | En la historia clínica la fecha se parte en dos líneas (“2026-07-” / “05”) | Formato corto (“05/07/26”) y `white-space: nowrap` | Baja |
| M11 | En Inicio, el bloque negro de “Tu agenda de hoy” vacío ocupa toda la primera pantalla junto con el saludo | Estado vacío compacto con “Agendar turno” y las tarjetas de pendientes más arriba | Media |

Lo que funciona bien en mobile: los formularios ocupan todo el ancho, el botón de guardar queda fijo abajo, las pestañas de la ficha entran sin cortarse y no hay scroll horizontal.

### Landing en 375 px

- Se adapta bien: el hero apila texto e imagen y las tarjetas pasan a una columna.
- En el header, “Solicitar acceso” e “Iniciar sesión” quedan apretados y el botón casi toca el borde derecho. Mejor solo el logo, un botón “Ingresar” y un menú.
- Las capturas del hero se leen muy chicas. Usar una sola captura mobile (la ficha del paciente).
- Los microtextos en mono de 10 px se leen todavía peor en el celular.

## Plan de mejoras priorizado

Orden sugerido: primero lo que da confianza y evita errores con poco esfuerzo, después la navegación, y al final los cambios grandes del flujo de alta. Cada ítem con código (L, F, N, M) tiene el detalle del problema y la mejora en su tabla, más arriba en este informe.

**Etapa 1 — Victorias rápidas (1–2 semanas)**

- [ ] Footer con Privacidad, Términos y contacto (L3) — mail de contacto hecho; los links legales salen cuando el abogado apruebe los textos
- [x] Contraste y tamaño mínimo de 12 px en textos grises (L6, F5)
- [x] Alergias como alerta roja en la ficha y en nueva consulta
- [x] Unificar formatos de fecha (DD/MM/AAAA) y montos
- [x] Capitalizar nombres de pacientes, consultorios y usuario — decidido: solo al mostrarlos, sin modificar lo guardado
- [x] Corregir “19 De Diciembre De 2026”
- [x] Fecha de hoy y consultorio habitual como default en consulta y turno
- [x] Ocultar “Firma · Próximamente” y el emoji de “Generar reporte”
- [x] Sacar el botón “+ Agregar” duplicado — “Confirmar email” se mantiene por decisión de producto (evita errores de tipeo en el mail de acceso)
- [x] Agregar og:image para WhatsApp (L10)
- [x] Mobile: área táctil mínima de 44×44 px en menú, flechas, chips y botones (M4)
- [x] Mobile: un solo botón “Guardar consulta” fijo abajo y “Cancelar” visible arriba (M5)
- [x] Mobile: fechas de la historia clínica sin cortarse en dos líneas (M10) — se mantiene DD/MM/AAAA (formato estándar de la app) en lugar del corto DD/MM/AA

**Etapa 2 — Navegación y consistencia (2–4 semanas)**

- [ ] Rutas reales con URL por pantalla (N1)
- [ ] Buscador global de pacientes y botón “+ Nuevo” (N2)
- [ ] Arreglar la contradicción de cobros pendientes entre Inicio, Finanzas y la ficha
- [ ] “Registrar cobro” y “Agendar turno” accionables desde la ficha
- [ ] Unificar Ajustes + Especialidades en Configuración; menú del avatar con Mi cuenta y Cerrar sesión (N3, N4)
- [ ] Componente único de encabezado de página (N6)
- [ ] Landing: un CTA primario, header con Funciones/Precios/FAQ (L1, L2)
- [ ] Mobile: franja fija en la ficha con alergias, saldo y próximo turno, sin pasar por “Ver datos” (M1)
- [ ] Mobile: barra inferior con Inicio, Pacientes, Turnos y Finanzas en lugar de la hamburguesa (M2)
- [ ] Mobile: botón “+” con etiqueta o menú de acciones con texto (M3)
- [ ] Mobile: vista Agenda en Turnos, Finanzas en 2 columnas, Inicio vacío compacto (M7, M8, M11)

**Etapa 3 — Producto y conversión (1–2 meses)**

- [ ] Documentar tokens de diseño (colores, escala tipográfica, componentes) y sumar un color de acento
- [ ] Vista de tabla en Pacientes, grilla de miniaturas en Estudios
- [ ] Testimonios, sección de seguridad de datos y FAQ ampliado en la landing (L4, L5, L7)
- [ ] Mobile: ficha con Atrás y nombre en una sola barra, próximo turno en la lista de pacientes (M6, M9)
- [ ] Checkout de Mercado Pago integrado con alta automática (F7)
