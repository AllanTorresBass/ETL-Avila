# Gaps and drift

Three records of the public site exist. They do not describe the same product.

| Record | Date | What it is |
| --- | --- | --- |
| Live [https://gpsavila.com/](https://gpsavila.com/) | 25 December 2026 | Production SPA on Netlify. This inventory. |
| [`avila-gps-ui-display-standards.md`](../../avila-gps-ui-display-standards.md) | 13 November 2026 | Display inventory of a Netlify preview |
| [`marketing/`](../../marketing/) | current tree | Local rebuild with shorter copy and placeholder doctors |

Use production as the source of truth for what a visitor sees today. Use the standards file for brand rules. Do not deploy the local rebuild as a replacement until its catalogs match production.

## Production vs November standards

The November file is still close to production on brand, routes, WhatsApp, and the 48-person directory length. Production on 25 December 2026 differs in these places:

| Topic | November standards | Production 25 December 2026 |
| --- | --- | --- |
| Observation host | `calm-paprenjak-88c7de.netlify.app` | `gpsavila.com` |
| Notice modal | Not recorded | Aviso Importante, 20/12/2026, opens after splash |
| Catch-all `*` | Client redirect back to `/` | Renders the home screen and keeps the unknown path |
| Header | Logo, five links, Solicitar Atención | Also a `tel:` button; glass opacity changes after scroll |
| Hero secondary | Link “Conoce más” | Button that navigates to `/nosotros` |
| Carousel | Manual arrows and dots | Also auto-advances every 4500 ms |
| Partner sectors | Shorter labels such as Banca, Salud | Longer labels such as Banca & Finanzas, Servicios de Salud |
| Allied clinic | Centro Médico Quirúrgico Carvajal listed as Valera | City Carvajal, tag Quirófano & Hospitalización |
| Contact map | `maps.google.com/maps?q=C.C. Las Acacias` | Google Maps embed URL for C.C. Las Acacias |
| Contact extra | Form, info, map, accordion | Also “Nuestra Red de Clientes y Aseguradoras” |
| Appointment success | WhatsApp open | Also an on-screen “¡Solicitud Registrada!” panel |
| Contact thank-you | Thank-you sentence | Title “¡Mensaje Enviado con Éxito!” plus fallback WhatsApp link |
| Deep links | Netlify 404 | Still 404 on `gpsavila.com` |
| Telemedicine hours | 12 h/7 and 24/7 both appear | Still mixed |
| Specialist count | 45+ vs 48 | Still mixed |
| Doctor photos | Unsplash stock | Still Unsplash stock, reused across names |

[`marketing/netlify.toml`](../../marketing/netlify.toml) already contains the SPA rewrite. Production still 404s those paths.

## Production vs local `marketing/`

The local rebuild is a different surface. Deploying it as-is would replace the live directory and photography.

| Topic | Production | Local `marketing/` |
| --- | --- | --- |
| Doctor names | 48 published specialists | Placeholder names such as Dra. María González |
| Doctor photos | Unsplash portraits | Initials tiles, no photos |
| Hero | `/hero-bg-base.png` and `/doctor-transparent.png` | Navy panel, no those photos |
| Header | Logo image | Text “Ávila GPS” |
| Notice modal | Present | Absent |
| Splash | Every full load, no storage | Writes `sessionStorage` key `avilaSplashSeen` |
| Service copy | Long live paragraphs and four bullets | Short summaries and three bullets |
| Service photos | Unsplash | Colored title tiles |
| Partner sectors | Live long labels | Short labels |
| Allied Carvajal clinic | City Carvajal | City Valera |
| Telemedicine | Mixed 12 h/7 and 24/7 | 12 h/7 on the screens that were edited |
| Nosotros stats | 24/7 Atención Continua | 12 h/7 Atención Continua |
| Phone / cédula | HTML required only | Format checks and field errors |
| Popup blocked | Thank-you still shows | Warning plus WhatsApp link |
| Partner empty filter | No empty sentence | Empty sentence “No se encontraron convenios” |
| Directory empty | Live empty sentence | Same empty sentence |
| Catch-all | Renders home | `Navigate` to `/` |
| Maps | Google embed URL | `maps.google.com` query embed |
| Netlify rewrite | Not active on production | Present in `marketing/netlify.toml` |
| Reduced motion | No CSS block | CSS block present |
| Caveat | Loaded, unused | Not loaded |

Local splash writes a session flag. That flag is not a visitor identity field. Production writes neither storage.

## Copy that disagrees with itself on production

| Claim | Where 24/7 or 45+ appears | Where the other figure appears |
| --- | --- | --- |
| Telemedicine hours | Meta description; hero chip “Telemedicina 24/7”; home band “24/7”; contact option “Telemedicina 24/7”; FAB “WhatsApp 24/7”; Nosotros stat 24/7 | Service short and full copy “12 h/7”; home grid “12 h/7”; telemedicine badge “12h / 7 días” |
| Home care hours | Consultas en el hogar full copy: “asistencia médica las 24 horas” | Sede hours: Lunes a viernes de 7:00 am a 5:00 pm |
| Specialist count | Nosotros “45+” | Directory length 48 |
| Partner count | Nosotros “28+” | Partner array length 28 |
| Copyright year | Footer “© 2025” | Observation date 25 December 2026 |

## Edge cases confirmed on 25 December 2026

| Case | What production does |
| --- | --- |
| Direct URL such as `/servicios` | Netlify 404 |
| Return visit | Splash and notice run again |
| Doctor search with no matches | “No se encontraron médicos” plus the hint |
| Directory length | 48 cards |
| Storage | Empty `localStorage` and `sessionStorage` |
| Modal open | Appointment labels match the catalogs |
| Map | Google embed iframe present on `/contacto` |
| WhatsApp | FAB and direct links use 584121716058 |
