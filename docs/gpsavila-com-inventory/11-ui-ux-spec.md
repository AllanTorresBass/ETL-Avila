# UI/UX spec

Observed on [https://gpsavila.com/](https://gpsavila.com/) on 25 December 2026. Production is the source of truth. Bundle `/assets/index-fkUSMRVU.js` (514072 bytes). Stylesheet `/assets/index-DNV_qHMV.css` (71905 bytes). Source maps 404. Production source paths are `[UNVERIFIED]`. Minified names below are from the bundle. Local [`marketing/src/`](../../marketing/src/) is a rebuild analog only.

Catalogs, copy, and field lists: [02-pages.md](02-pages.md), [04-functionalities.md](04-functionalities.md), [05-style-guidance.md](05-style-guidance.md), [07-content-catalogs.md](07-content-catalogs.md), [08-visitor-data.md](08-visitor-data.md).

Shared tokens where a ticket needs them: Montserrat, `#0A2A6B`, `#0A1F4D`, `#033CA0`, `#5BB2F5`, `#6CC24A`→`#0F7A33`, page `#F4F8FC`, pills `rounded-full`, cards `rounded-3xl`, glass header, `.btn-green-gradient`. Breakpoints in the stylesheet: `sm` 40rem, `md` 48rem, `lg` 64rem, `xl` 80rem. Content width `max-w-6xl`. Page padding `px-4 sm:px-6`. At 360px every multi-column grid below is one column unless a ticket says otherwise. Query keys: none, except `/equipo-medico?category=`. On the live Netlify host, catalogs are compile-time. The Next.js public site reads the published Neon snapshot and falls back to the seed catalogs. List loading and error states are `n/a`. Permission denied is `n/a` (no login). Visitor name, phone, cédula, email, date, and message stay in component state and leave only through `https://wa.me/584121716058`. No optimistic server updates. No `localStorage` / `sessionStorage` on production.

Staff reader, patient portal, and doctor portal are out of scope.

---

## Splash

**Screen Flow**  
`Full load of / or any SPA shell -> 2200 ms hold -> fade 0.8 s -> notice modal`

**Layout & Breakpoints**  
`fixed inset-0 z-50`, `#0A1F4D`, column, centered. Inner `max-w-sm px-6`. Logo `h-20 sm:h-24`. ECG well `w-64 h-16`. Progress `w-48 h-1`. At 360px the same centered stack; logo stays `h-20`.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Splash `d8` | `onComplete`. Logo `/logo.png`. Copy “Cargando tu bienestar...”. Timer 2200 ms. Rebuild analog: [`marketing/src/components/Splash.tsx`](../../marketing/src/components/Splash.tsx) | default: visible. loading: this is the only loading UI. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
Timer only. Does not wait for images. Runs on every full load. No session flag. Body font Montserrat. ECG stroke `#6CC24A`, `animate-ecg` 2.5 s loop. Fade ease `[0.76, 0, 0.24, 1]`.

**Edge Cases**  
- No data: n/a. Splash has no catalog.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: splash still runs on the timer. A failed `/logo.png` leaves a broken image in the well. Font fail falls back to `sans-serif`.

---

## Notice modal

**Screen Flow**  
`Splash onComplete -> notice open -> Entendido / Cerrar aviso / overlay / Escape -> route under header`

**Layout & Breakpoints**  
Overlay `fixed inset-0 z-[60]`, `#0A1F4D` at 75%, `backdrop-blur-md`, `p-4 sm:p-6`, `overflow-y-auto`. Panel `max-w-lg`, `rounded-3xl`. Header gradient `#033CA0` via `#0A2A6B` to `#0A1F4D`. At 360px the panel is full width minus `p-4`.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Notice `s5` | `isOpen`, `onClose`. Copy in [02-pages.md](02-pages.md). `role=dialog`, `aria-labelledby=notice-modal-title`. Rebuild: no notice component in [`marketing/src/`](../../marketing/src/) | default: open after splash. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
Title “Aviso Importante”. Eyebrow “Comunicado Oficial · 20/12/2026”. Body is the 20/12/2026 incident sentence in [02-pages.md](02-pages.md). Dismiss flag is React state only. Reload shows the notice again. Spring from scale 0.92, 20px down.

**Edge Cases**  
- No data: n/a. Copy is compiled.  
- Stale data: dated 20/12/2026 copy stays until a new bundle ships.  
- Permission denied: n/a.  
- Network fail: n/a after the SPA has loaded. Cold inner URL never reaches this modal; see Host 404.

---

## Header + mobile drawer

**Screen Flow**  
`Any SPA route -> nav / tel / Solicitar Atención / drawer -> client route or appointment modal`

**Layout & Breakpoints**  
Header `fixed top-3 sm:top-5 inset-x-0 z-40 px-3 sm:px-6`. Inner pill `max-w-6xl rounded-full`. Idle `bg-white/55 backdrop-blur-md border-white/70`. After `scrollY > 20`: `bg-white/90 backdrop-blur-xl`. Logo `h-10 sm:h-12 md:h-14`. Desktop nav `hidden md:flex`. `tel:` and labeled “Solicitar Atención” sit in `hidden sm:flex`. Icon CTA `aria-label=Solicitar atención` and menu `aria-label=Toggle menu` sit in `flex sm:hidden`. Drawer panel `md:hidden mt-3 max-w-sm mx-auto rounded-3xl`. At 360px: logo + icon CTA + menu; drawer stacks five links then “Solicitar Atención Médica”. From `sm` to below `md` the labeled CTA and `tel:` show; nav and menu stay hidden.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Header `e5` | `onOpenAppointment`. Nav: Inicio `/`, Nosotros `/nosotros`, Servicios `/servicios`, Equipo Médico `/equipo-medico`, Contacto `/contacto`. Active path `#033CA0`. Rebuild analog: [`marketing/src/components/SiteHeader.tsx`](../../marketing/src/components/SiteHeader.tsx) | default: idle glass. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Drawer | Same five links. Link click sets drawer closed. Toggle lives in `flex sm:hidden` | default: closed. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Phone | `tel:0412-1716058`, title “Llamar a Ávila GPS”. Wrapper `hidden sm:flex` | default: visible from `sm`. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
Logo links to `/`. Active link is exact `pathname` match. Catch-all unknown path leaves no nav item active. Scroll manager `h5`: hash after 100 ms `scrollIntoView({behavior:'smooth', block:'start'})`; otherwise `window.scrollTo` top, instant.

**Edge Cases**  
- No data: n/a. Nav is compiled.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: failed `/logo.png` leaves a broken header image. `tel:` still works if the OS handles it.

---

## Footer

**Screen Flow**  
`Any SPA route -> footer link / tel / mailto / Instagram -> client route or outbound app`

**Layout & Breakpoints**  
`bg-[#0A1F4D]`, `pt-14 pb-8`. Inner `max-w-6xl mx-auto px-4 sm:px-6`. Grid `grid-cols-1 md:grid-cols-3 gap-10`. Logo `h-12 sm:h-14`. At 360px the three columns stack: brand, Navegación, Contacto Directo.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Footer `t5` | `onOpenAppointment`. Contact record in [07-content-catalogs.md](07-content-catalogs.md). Rebuild analog: [`marketing/src/components/SiteFooter.tsx`](../../marketing/src/components/SiteFooter.tsx) | default: always mounted. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
Brand line, five nav links, address, `0412-1716058 / 0271-2310949`, `gpsavila2@gmail.com`, `@gpsavila.ve`. Copyright “© 2025 Ávila Gestión Profesional de Salud. Todos los derechos reservados. | Hecho por Legaint Corporation”. Hover `#6CC24A`. No truncation.

**Edge Cases**  
- No data: n/a.  
- Stale data: copyright year stays 2025 until a new bundle ships.  
- Permission denied: n/a.  
- Network fail: failed `/logo.png` leaves a broken footer image. `mailto:` / Instagram fail at the OS or browser.

---

## WhatsApp FAB

**Screen Flow**  
`Any SPA route -> tap FAB -> new tab https://wa.me/584121716058 with preset text`

**Layout & Breakpoints**  
`fixed bottom-6 right-6 z-40`, `rounded-full`, `#6CC24A`. Padding `p-3.5 sm:px-5 sm:py-3.5`. Label “WhatsApp 24/7” from `sm`. At 360px the control is icon-only; `aria-label=Contactar por WhatsApp`.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| FAB `n5` | Href `https://wa.me/${c8.whatsappNumber}?text=` plus “Hola Ávila GPS, quisiera solicitar información sobre la atención médica integral.” `target=_blank`, `rel=noopener noreferrer`. Rebuild analog: [`marketing/src/components/WhatsAppFab.tsx`](../../marketing/src/components/WhatsAppFab.tsx) | default: visible after scale-in delay 1 s. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
No visitor fields. Ping ring behind the control. Does not open the appointment modal.

**Edge Cases**  
- No data: n/a.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: blocked popup or WhatsApp unreachable leaves the visitor on the page. No on-page error.

---

## Appointment modal

**Screen Flow**  
`CTA / card / row / doctor -> modal open -> HTML required submit -> preventDefault, confetti 90, window.open wa.me -> success panel`

**Layout & Breakpoints**  
Overlay `fixed inset-0 z-50`, `#0A1F4D` at 70%, blur, `p-3 sm:p-6`, `overflow-y-auto`. Panel `max-w-3xl rounded-3xl`. Inner `grid-cols-1 md:grid-cols-12 min-h-[460px]`: side `md:col-span-5`, form `md:col-span-7`. Name/phone `grid-cols-1 sm:grid-cols-2`. At 360px the side panel stacks above the form; fields are one column.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Modal `o5` | `isOpen`, `onClose`, `initialServiceId`, `initialDoctorName`. Services `r8` (10). Doctors `a8` (48). Fields in [08-visitor-data.md](08-visitor-data.md). Rebuild analog: [`marketing/src/components/AppointmentModal.tsx`](../../marketing/src/components/AppointmentModal.tsx) | default: form. loading: n/a. empty: n/a. error: n/a (HTML `required` only). disabled: n/a |
| Success panel | Name, phone, service, doctor if any, modality already in state | default: after submit. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
Title “Solicitud de Atención Médica”. Required: service, patient name, WhatsApp phone. Optional: cédula, date, specialist. Modality default `home` (“En el Hogar”) or `clinic` (“En Consultorio”). Specialist default “-- Triaje por Ávila GPS --”. Opening from a service sets the service id. Opening from a doctor sets the specialist name. Submit: `preventDefault`, confetti 90, WhatsApp body in [08-visitor-data.md](08-visitor-data.md), `window.open(..., "_blank", "noopener,noreferrer")`. Success: “¡Solicitud Registrada!” plus name and phone on screen. Cancel, overlay, and close reset the success flag. Escape does not close this modal. No field-level error text. No `pattern` on phone or cédula. Values stay in component state.

**Edge Cases**  
- No data: n/a. Options are compiled.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: blocked WhatsApp popup still shows the success panel. No blocked-popup sentence.

---

## `/` Home

**Screen Flow**  
`/ -> splash -> notice -> hero / units / offer / proof / carousel / close -> /nosotros, /servicios, /servicios#aseguradoras-empresas, or appointment modal`

**Layout & Breakpoints**  
Hero `min-h-[92vh] lg:min-h-screen`, `pt-28 sm:pt-36 pb-20`, `#0A2A6B`. H1 `text-4xl sm:text-6xl lg:text-7xl`. Chips `flex-wrap`. Units `grid-cols-1 md:grid-cols-3`. Offer `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`. Proof `grid-cols-1 sm:grid-cols-2`. Carousel slide `grid-cols-1 sm:grid-cols-2`, four cards per slide. Sections `max-w-6xl px-4 sm:px-6`. At 360px: hero stack, chips wrap, units/offer/proof/carousel one column.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Home `l5` | `onOpenAppointment`. Rebuild analog: [`marketing/src/pages/HomePage.tsx`](../../marketing/src/pages/HomePage.tsx) | default: full page. loading: n/a (splash only). empty: n/a. error: n/a. disabled: n/a |
| Hero `c5` | `onOpenAppointment`, `onLearnMoreClick`. Photos `/hero-bg-base.png`, `/doctor-transparent.png` | default. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Unit cards `t8` | 3 records. Click opens modal with `modalServiceId` | default: 3 cards. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Offer cards `n8` | 8 records. Click opens modal with service id | default: 8 cards. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Proof row | 4 compiled facts | default. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Partner carousel | `o8` 28 records. Filters Todos / Aseguradoras / Empresas. Aseguradoras: sector lowercase includes `aseguradora` | default: Todos, slide 0, 7 slides. loading: n/a. empty: no empty sentence in code; current catalogs always match. error: n/a. disabled: n/a |

**Data Display Rules**  
Hero H1 “Atención médica integral, cuando la necesitas.” Primary “Solicitar atención” opens the modal. Secondary “Conoce más” goes to `/nosotros`. Unit and offer copy: [07-content-catalogs.md](07-content-catalogs.md). Partner name `truncate`. Sector full. Auto-advance 4500 ms when more than one slide. Filter change resets slide 0. Previous from first wraps to last. Next from last wraps to first. “Ver convenios” -> `/servicios#aseguradoras-empresas`. Home telemedicine chip on hero is “Telemedicina 24/7”; offer card `telemedicine` is “12 h/7”. Closing card opens the modal. No sort. No pagination of units or offer.

**Edge Cases**  
- No data: partner empty track was not observed; no empty sentence.  
- Stale data: compiled catalogs until reload.  
- Permission denied: n/a.  
- Network fail: failed Unsplash or local hero images leave broken `<img>`. Cold `/` is 200.

---

## `/nosotros`

**Screen Flow**  
`Client /nosotros -> read story / stats / allies -> Solicitar Atención Ahora opens modal`

**Layout & Breakpoints**  
Inner banner `u5`: `pt-32 pb-14 sm:pt-40 sm:pb-16`. Story `grid-cols-1 lg:grid-cols-12`: copy `lg:col-span-7`, photo `lg:col-span-5`. Pillars `grid-cols-1 sm:grid-cols-2`. Stats `grid-cols-2 lg:grid-cols-4`. Allies `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`. At 360px every grid is one column except stats, which stay two columns.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Nosotros `d5` | `onOpenAppointment`. Stats `u8`. Allies `s8` (11). Rebuild analog: [`marketing/src/pages/NosotrosPage.tsx`](../../marketing/src/pages/NosotrosPage.tsx) | default: full page. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Banner `u5` | `title`, `subtitle`. Unsplash `photo-1519494026892-80bbd2d6fd0d` w=1600 | default. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Allied cards | Name, city, tag. No link. No modal | default: 11 cards. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
H1 “Gestión Profesional de Salud Ávila C.A.” Stats: 15+, 24/7, 45+, 28+. Directory length is 48; this screen shows 45+. Allies: [07-content-catalogs.md](07-content-catalogs.md). Photo overlay “Compromiso Humano” / “Valera, Estado Trujillo”. No filter. No sort.

**Edge Cases**  
- No data: n/a. Catalogs compiled.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: cold `/nosotros` is Host 404. After SPA load, failed Unsplash leaves a broken photo.

---

## `/servicios`

**Screen Flow**  
`Client /servicios -> row CTA or partner-group CTA or Agendar Ahora -> appointment modal. Hash #aseguradoras-empresas scrolls after 100 ms`

**Layout & Breakpoints**  
Banner `u5`. Each row `grid-cols-1 lg:grid-cols-12`; image `lg:col-span-5`, `h-64 sm:h-80`, `rounded-2xl`. Even rows `lg:order` swap. Partner groups `grid-cols-1 sm:grid-cols-2`. At 360px rows stack image then copy; partner tiles one column.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Servicios `f5` | `onOpenAppointment`. 10 service rows. Partners `o8` split by `aseguradora`. Rebuild analog: [`marketing/src/pages/ServiciosPage.tsx`](../../marketing/src/pages/ServiciosPage.tsx) | default: 10 rows + two groups. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Service row | Title, full text, 4 bullets, Unsplash, modal service id. Button “Solicitar {title}” | default. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Partner groups | 8 insurers, 20 companies. Buttons open modal | default. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
H1 “Portafolio Médico Integral & Especializado”. Row copy and modal ids: [07-content-catalogs.md](07-content-catalogs.md). Telemedicine row badge “12h / 7 días”. Section id `aseguradoras-empresas`. No search. No sort. Partner names not truncated on this page.

**Edge Cases**  
- No data: n/a.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: cold `/servicios` is Host 404. Failed Unsplash leaves a broken row image. Missing hash id skips smooth scroll and jumps to top.

---

## `/equipo-medico`

**Screen Flow**  
`Client /equipo-medico or /equipo-medico?category= -> search and/or chip -> Agendar Cita opens modal with that name. Zero matches -> empty copy`

**Layout & Breakpoints**  
Banner `u5`. Filter card `rounded-3xl p-6`. Search `rounded-full`. Chips `overflow-x-auto pb-2`, `justify-start sm:justify-center`. Grid `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`. Card photo `h-56`. At 360px: one column; chips scroll horizontally.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Directory `p5` | `onOpenAppointment`. Query `category` via `URLSearchParams.get('category')`. Chips `i8`. Doctors `a8` (48). Rebuild analog: [`marketing/src/pages/EquipoMedicoPage.tsx`](../../marketing/src/pages/EquipoMedicoPage.tsx) (rebuild does not read `?category=`) | default: Todas, 48 cards. loading: n/a. empty: “No se encontraron médicos” + hint. error: n/a. disabled: n/a |
| Search | Placeholder “Buscar por nombre o especialidad médica...”. Case-insensitive substring on name or specialty | default: empty query. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Category chips | Todas, Medicina General, Pediatría, Cardiología, Traumatología, Ginecología, Cirugía, Medicina Interna, Otras Especialidades | default: Todas, unless `?category=` is one of the nine labels. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Doctor card | Photo w=400, name, specialty, category chip, “Agendar Cita” | default. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
H1 “Especialistas en cada área de la salud”. Filter is category AND search. Counts: [07-content-catalogs.md](07-content-catalogs.md). Unknown `?category=` is ignored; chip stays Todas. Photos are Unsplash stock, reused. No pagination. No column sort. Empty copy: “No se encontraron médicos” / “Intenta cambiar los términos de búsqueda o el filtro de especialidad.”

**Edge Cases**  
- No data: nonsense query shows the empty copy. Confirmed with `zzzz-no-match`.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: cold `/equipo-medico` is Host 404. Failed Unsplash leaves a broken portrait; name and CTA still show.

---

## `/contacto`

**Screen Flow**  
`Client /contacto -> fill form -> HTML required submit -> preventDefault, thank-you, confetti 70, window.open wa.me. Accordion toggles. Map is read-only`

**Layout & Breakpoints**  
Banner `u5`. Split `grid-cols-1 lg:grid-cols-12 gap-10`: form `lg:col-span-7`, side `lg:col-span-5` (info, map `h-64`, accordion). Name/phone and email/type `grid-cols-1 sm:grid-cols-2`. Partner grid `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`. At 360px: form then side stack; name/phone one column; partner names stay two columns.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Contacto `m5` | Contact record `c8`. Partners `o8`. Fields in [08-visitor-data.md](08-visitor-data.md). Rebuild analog: [`marketing/src/pages/ContactoPage.tsx`](../../marketing/src/pages/ContactoPage.tsx) | default: form. loading: n/a. empty: n/a. error: n/a (HTML `required` only). disabled: n/a |
| Thank-you | Name and phone already in state. Fallback `<a>` “Abrir WhatsApp (0412-1716058)”. “Enviar Otro Mensaje” | default: after submit. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Map iframe | title “Google Maps Ávila GPS”, `loading=lazy`, embed in [03-assets.md](03-assets.md) | default. loading: browser iframe. empty: n/a. error: blank/failed frame `[UNVERIFIED]` visual. disabled: n/a |
| Accordion | Titular open by default. Two groups in [07-content-catalogs.md](07-content-catalogs.md). No upload | default: titular open. loading: n/a. empty: n/a. error: n/a. disabled: n/a |
| Partner name grid | Same 28 names. Name `truncate` | default: 28 tiles. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
H1 “Estamos a tu disposición en Valera y en todo el país”. Required: Nombre y Apellido, Teléfono de Contacto, Mensaje o Consulta. Optional: email, Tipo de Requerimiento. Default stored type `Consulta General`, label “Consulta Médica en Casa”. Thank-you: “¡Mensaje Enviado con Éxito! Gracias, {nombre}. …” plus phone on screen. WhatsApp bodies: [08-visitor-data.md](08-visitor-data.md). “WhatsApp Directo” opens `https://wa.me/584121716058` with no text. Accordion lists papers the patient brings. Values stay in component state.

**Edge Cases**  
- No data: n/a.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: cold `/contacto` is Host 404. Blocked popup still shows thank-you; fallback link is the recovery path. No blocked-popup sentence. Failed map or font stays on the page.

---

## Host 404 (cold inner URL)

**Screen Flow**  
`Cold GET /nosotros|/servicios|/equipo-medico|/contacto or unknown path -> Netlify 404 -> visitor must open /`

**Layout & Breakpoints**  
Not the SPA. Netlify English card: title “Page not found”, body “Looks like you’ve followed a broken link or entered a URL that doesn’t exist on this site.” No glass header, footer, FAB, splash, or notice. At 360px the Netlify card remains a single column. Exact Netlify CSS layout `[UNVERIFIED]` beyond the live HTML.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Netlify 404 | Host response, HTTP 404, `lang=en`. Confirmed 25 December 2026 on `/nosotros`, `/servicios`, `/no-such-page` | default: 404 page. loading: n/a. empty: n/a. error: this is the error page. disabled: n/a |

**Data Display Rules**  
No Spanish chrome. No GPS tokens. `/` and `/index.html` return 200 with the SPA shell. [`marketing/netlify.toml`](../../marketing/netlify.toml) already rewrites `/*` to `/index.html`; production is not serving that rewrite.

**Edge Cases**  
- No data: n/a.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: a failed document request is this host 404 or a browser network error page `[UNVERIFIED]`.

---

## Client catch-all `*`

**Screen Flow**  
`SPA already loaded -> unknown client path -> home l5 renders -> URL stays on the unknown path`

**Layout & Breakpoints**  
Same as `/` Home, including header, footer, FAB. At 360px the home single-column rules apply.

**Component Inventory**

| Component | Data Source/Props | States: default, loading, empty, error, disabled |
| --- | --- | --- |
| Catch-all route | `path:*` element `l5` with `onOpenAppointment`. Rebuild analog [`marketing/src/App.tsx`](../../marketing/src/App.tsx) uses `Navigate to="/"` instead | default: home UI. loading: n/a. empty: n/a. error: n/a. disabled: n/a |

**Data Display Rules**  
Home copy and catalogs. No nav item is active unless the path equals a known route. Document title stays “ÁVILA GPS - Gestión Profesional de Salud | Atención Médica Integral”. A cold unknown path never reaches this view; it is Host 404.

**Edge Cases**  
- No data: same as Home.  
- Stale data: n/a.  
- Permission denied: n/a.  
- Network fail: cold unknown URL is Host 404. After SPA load, third-party image fail matches Home.
