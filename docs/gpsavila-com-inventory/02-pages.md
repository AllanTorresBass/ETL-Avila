# Pages

Observed on [https://gpsavila.com/](https://gpsavila.com/) on 25 December 2026. Headings below are the live strings. Inner paths 404 on a cold load; the walk started at `/` and used the client nav.

On route change the app scrolls to a hash target after 100 ms, or to the top when there is no hash.

## First paint, every visit

1. Splash covers the unfinished first frame for 2200 ms.
2. After the splash fade starts, the notice modal opens. Dismiss is “Entendido”, the close button, overlay click, or Escape. The dismiss flag lives in React state only, so a reload shows the notice again.
3. The requested client route then shows under the glass header.

Notice copy, recorded exactly:

- Title: Aviso Importante
- Eyebrow: Comunicado Oficial · 20/12/2026
- Body: El día de hoy 20/12/2026 fuimos victimas de una vulnerabilidad informatica, por lo que cualquier mensaje que se pudo ver en gpsavila.com el día de hoy fue diseñado por piratas informaticos.

## `/` Home

Hero, full viewport, navy `#0A2A6B`, photo `/hero-bg-base.png`, cut-out `/doctor-transparent.png`.

| Block | Live copy or action |
| --- | --- |
| H1 | Atención médica integral, cuando la necesitas. |
| Lede | En Ávila Gestión Profesional de Salud te ofrecemos servicios médicos de calidad, con un enfoque humano, profesional y cercano. |
| Primary | Solicitar atención, opens the modal |
| Secondary | Conoce más, client-navigates to `/nosotros` |
| Chips | Asistencia médica primaria; Telemedicina 24/7; Médicos en el hogar; Cirugías electivas |

Then, in order:

1. **Unidades Médicas Especializadas.** Subtitle: Diagnóstico de alta precisión y respaldo clínico para tu salud integral y empresarial. Link “Explorar unidades” goes to `/servicios`. Three unit cards: Unidad de Cardiología avanzada, Unidad de Radiología e imágenes, Medicina Ocupacional. Each card opens the modal with a mapped service id.
2. **¿Qué ofrecemos?** Subtitle: Una amplia gama de servicios médicos para ti y tu familia. Link “Ver todos los servicios” goes to `/servicios`. Eight icon cards, listed in [07-content-catalogs.md](07-content-catalogs.md).
3. **¿Por qué elegirnos? Tu bienestar es nuestra prioridad.** Four proof facts: Profesionales / Altamente calificados; Atención rápida / Y personalizada; Tecnología / De vanguardia; Hogar y Sede / Atención integral.
4. **Tu médico siempre contigo.** Consulta desde donde estés, cuando lo necesites. Chips: Llamadas, Chat online, 24/7.
5. Gradient band: Tu tranquilidad y la de tu familia es nuestra misión principal. Asistencia médica, telemedicina, laboratorio e imágenes a tu alcance en tu hogar o en nuestras instalaciones.
6. **Compañías Aseguradoras y Empresas.** Subtitle: Respaldo médico para pólizas de seguros y convenios corporativos. Filters Todos, Aseguradoras, Empresas. Four cards per slide, seven slides for the full list of 28. Auto-advance every 4500 ms. Arrows wrap. Link “Ver convenios” goes to `/servicios#aseguradoras-empresas`.
7. Closing card: Estamos aquí para ti. Contáctanos y recibe la atención que mereces. Tu salud no puede esperar. Button opens the modal. A second closing band reads: Revolucionando la atención médica con un enfoque humano, digno y cercano.

## `/nosotros`

| Block | Live copy |
| --- | --- |
| H1 | Gestión Profesional de Salud Ávila C.A. |
| Subtitle | Atención médica integral con trato cercano, transparente y humano para cuidar de ti, tu familia y tu empresa. |
| H2 | Excelencia médica pensada en tu tranquilidad y la de tu familia |
| Story | Two paragraphs on close, human care; then primary care, specialists, cardiology, radiology, laboratory, nursing, and occupational medicine |
| Pillars | Atención en Hogar e Instalaciones; Unidades de Diagnóstico y Laboratorio; Telemedicina y Seguimiento Cercano; Equipo Médico Humano y Certificado |
| Photo card | Unsplash clinic photo, overlay “Compromiso Humano” / “Valera, Estado Trujillo” |
| Stats band | 15+ Años de Experiencia; 24/7 Atención Continua; 45+ Especialistas Médicos; 28+ Empresas Aliadas |
| H2 | Instituciones aliadas. Eleven cards, listed in the catalogs file |
| Close | ¿Deseas afiliar tu empresa o requerir atención? Button: Solicitar Atención Ahora |

The 45+ figure is a published marketing number. The directory lists 48 specialists.

## `/servicios`

| Block | Live copy |
| --- | --- |
| H1 | Portafolio Médico Integral & Especializado |
| Subtitle | Atención médica de primera categoría en tu hogar, en nuestras instalaciones y en nuestra red de centros aliados. |

Ten long rows follow. Each row has an Unsplash image, title, full description, four bullets, and “Solicitar {title}”. Rows alternate image side. Button labels observed: Solicitar Unidad de Cardiología avanzada, Solicitar Unidad de Radiología e imágenes, Solicitar Medicina Ocupacional, Solicitar Laboratorio Clínico, Solicitar Asistencia médica primaria, Solicitar Protocolo COVID, Solicitar Telemedicina, Solicitar Toma de muestras en casa, Solicitar Consultas en el hogar, Solicitar Cirugías electivas.

Section `#aseguradoras-empresas`:

- H2 Compañías Aseguradoras y Empresas
- Group Compañías Aseguradoras, “Gestión ágil para asegurados” (8 names)
- Button: Solicitar atención por póliza de seguro
- Group Empresas e Instituciones, “Convenios corporativos y medicina ocupacional” (20 names)
- Button: Solicitar convenio empresarial o Medicina Ocupacional

Close: ¿Necesitas una consulta inmediata? Atención médica en tu hogar, en nuestras instalaciones y telemedicina oportuna cuando lo necesites. Button: Agendar Ahora.

## `/equipo-medico`

| Block | Live copy |
| --- | --- |
| H1 | Especialistas en cada área de la salud |
| Subtitle | Conoce a nuestros médicos altamente cualificados dedicados a cuidar tu salud con calidez humana y rigor profesional. |
| Search | Buscar por nombre o especialidad médica... |
| Chips | Todas, Medicina General, Pediatría, Cardiología, Traumatología, Ginecología, Cirugía, Medicina Interna, Otras Especialidades |

The live grid showed 48 cards. Each card has a stock photo, name, specialty, and “Agendar Cita”, which opens the modal with that name.

A search for `zzzz-no-match` showed:

- No se encontraron médicos
- Intenta cambiar los términos de búsqueda o el filtro de especialidad.

`/equipo-medico?category=` accepts one of the chip labels and preselects that filter.

## `/contacto`

| Block | Live copy |
| --- | --- |
| H1 | Estamos a tu disposición en Valera y en todo el país |
| Subtitle | Escríbenos, llámanos o visítanos en nuestra sede en C.C. Las Acacias. Tu salud no puede esperar. |
| Form card | Envíanos tu requerimiento |
| Info card | Información Directa: Sede Principal, Horario de Atención, Teléfonos Directos, email, WhatsApp Directo |
| Map | iframe title “Google Maps Ávila GPS”, C.C. Las Acacias embed |
| Accordion | Recaudos para la atención del paciente. Two groups, listed in the catalogs file |
| Extra grid | Nuestra Red de Clientes y Aseguradoras. The same 28 partner names |

The accordion lists papers the patient brings. The page has no file upload.

## Shared footer

- Logo and: Gestión Profesional de Salud Ávila C.A. dedicados a brindar asistencia médica integral con un enfoque humano, profesional y transparente.
- Instagram, email
- Navegación: the five routes
- Contacto Directo: address, 0412-1716058 / 0271-2310949, gpsavila2@gmail.com, @gpsavila.ve
- © 2025 Ávila Gestión Profesional de Salud. Todos los derechos reservados. | Hecho por Legaint Corporation

## Cold-load failure

A fresh request to `/nosotros`, `/servicios`, `/equipo-medico`, or `/contacto` returns the Netlify English 404 page. The visitor never reaches the Spanish chrome. After `/` has loaded, the same paths work.
