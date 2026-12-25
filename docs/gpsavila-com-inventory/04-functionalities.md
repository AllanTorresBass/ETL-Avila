# Functionalities

Observed on [https://gpsavila.com/](https://gpsavila.com/) on 25 December 2026. Behavior is taken from the production bundle and confirmed in the running app where noted.

## Splash

- Full-screen `#0A1F4D`, logo, ECG path with `animate-ecg` (2.5 s loop), “Cargando tu bienestar...”, and a 2 s progress bar.
- Holds 2200 ms, then fades out over 0.8 s with ease `[0.76, 0, 0.24, 1]`.
- Timer only. It does not wait for images.
- Runs on every full load. There is no session flag.
- When the timer fires, the notice modal opens.

## Notice modal

- Opens after splash. `z-[60]`, overlay `#0A1F4D` at 75% with blur.
- Panel `max-w-lg`, `rounded-3xl`. Header gradient from `#033CA0` via `#0A2A6B` to `#0A1F4D`.
- Copy is in [02-pages.md](02-pages.md).
- Dismiss: Entendido, Cerrar aviso, overlay click, Escape.
- State is in memory. A reload shows the notice again. `localStorage` and `sessionStorage` stayed empty during the walk.

## Header and drawer

- Fixed, inset, glass. Idle: `bg-white/55`. After `scrollY > 20`: `bg-white/90` with stronger blur and shadow.
- Logo links to `/`.
- Desktop nav from `md`. Active link is `#033CA0`.
- `tel:0412-1716058` icon from `sm`.
- “Solicitar Atención” opens the appointment modal with no preset.
- Below `md`, a round menu button opens the drawer. Below `sm`, the CTA is an icon button labeled “Solicitar atención”.

## Appointment modal

Opened from the header, home cards, service rows, partner-group buttons, doctor cards, and closing bands.

- Overlay `#0A1F4D` at 70% with blur. Panel spring from scale 0.92.
- Title: Solicitud de Atención Médica.
- Fields and required flags are in [08-visitor-data.md](08-visitor-data.md).
- Opening from a service sets the service id. Opening from a doctor sets the specialist name.
- Submit calls `preventDefault`, fires confetti (90 particles), builds the WhatsApp text, and calls `window.open` to `wa.me/584121716058` with `noopener,noreferrer`.
- Success panel: ¡Solicitud Registrada! plus the patient name and phone already on screen.
- Cancel, overlay click, and close reset the success flag.
- Escape closes the notice modal. The appointment overlay also dismisses on overlay click.

## Contact form

- Required: Nombre y Apellido, Teléfono de Contacto, Mensaje o Consulta.
- Optional: Correo Electrónico, Tipo de Requerimiento.
- Default requirement value in state is `Consulta General`, shown as “Consulta Médica en Casa”.
- Submit calls `preventDefault`, sets the thank-you flag, fires confetti (70 particles), and `window.open`s WhatsApp.
- Thank-you: ¡Mensaje Enviado con Éxito! Gracias, {nombre}. Hemos recibido tu mensaje. Nos comunicaremos contigo al {teléfono} en la brevedad posible.
- Fallback link: Abrir WhatsApp (0412-1716058). Secondary: Enviar Otro Mensaje.
- There is no field-level error text and no phone pattern. HTML `required` is the only gate.

## Partner carousel on home

- 28 records. Four cards per slide. Seven slides when the filter is Todos.
- Filters: Todos, Aseguradoras, Empresas.
- Aseguradoras keeps sectors whose lowercase text contains `aseguradora`. Mapfre (“Aseguradora Internacional”) is in that group. Count: 8 insurers, 20 companies.
- Auto-advance every 4500 ms when more than one slide exists. Changing filter resets to slide 0.
- Previous from the first slide goes to the last. Next from the last goes to the first.
- Current catalogs always leave both filters with matches, so the empty track was not observed. The filter code has no empty sentence.

## Doctor directory

- Search matches name or specialty, case-insensitive substring, combined with the active category.
- Nine chips. Counts are in the catalogs file.
- Empty state confirmed in the browser with a nonsense query.
- Optional query `?category=` preselects a chip when the value is one of the nine labels.
- Grid is 1 / 2 / 3 / 4 columns across breakpoints.

## Document accordion

- Two groups, titular open by default.
- Height animation. It does not submit and it does not upload files.

## Map

- Lazy iframe, title “Google Maps Ávila GPS”, Google embed for C.C. Las Acacias.

## WhatsApp button

- Fixed control. Accessible name observed: Contactar por WhatsApp. Visible label from `sm`: WhatsApp 24/7.
- Href: `https://wa.me/584121716058?text=` plus “Hola Ávila GPS, quisiera solicitar información sobre la atención médica integral.”
- `target=_blank`, `rel=noopener noreferrer`.
- Enters with a scale animation. A ping ring sits behind it.

## Scroll and hash

- Route change with a hash: after 100 ms, `scrollIntoView({behavior:'smooth', block:'start'})` on the element whose id matches the hash without `#`.
- Route change without a hash: `window.scrollTo` to the top, instant.
- Home “Ver convenios” targets `/servicios#aseguradoras-empresas`.

## Other outbound actions

- Header phone icon: `tel:0412-1716058`.
- Footer and contact email: `mailto:gpsavila2@gmail.com`.
- Instagram: `https://instagram.com/gpsavila.ve`.
- Contact “WhatsApp Directo” opens `https://wa.me/584121716058` with no preset text.

## What the site does not do

- No login, no account, no cart, no file upload, no CMS fetch, no analytics snippet in the HTML shell.
- No persistence of visitor fields.
- No server error page other than the Netlify 404 on a cold inner URL.
