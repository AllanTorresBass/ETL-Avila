# Site overview

Observed on [https://gpsavila.com/](https://gpsavila.com/) on 25 December 2026.

## 1. What the site is

Ávila GPS (Gestión Profesional de Salud Ávila C.A.) is the public Spanish marketing site for a medical provider in Valera, estado Trujillo. A visitor reads services, specialists, partners, and contact data, then leaves a request through WhatsApp.

The page is a client-rendered React single-page app. Content is compiled into the JavaScript bundle. There is no database read, no `localStorage`, and no `sessionStorage`. A live check of both stores after load returned an empty key list.

The site does not share a login with the staff reader, the patient portal, or the doctor portal. Those surfaces live in [`web/`](../../web/) and are indexed in [../avila-ui.md](../avila-ui.md). Visitor forms never write to Neon or Blob. Staff CMS writes public marketing content only. A public appointment does not create an `avila.cita`.

```mermaid
flowchart LR
  visitor[Visitor on gpsavila.com]
  bundle[Compiled catalogs in the JS bundle]
  forms[Appointment modal and contact form]
  wa[WhatsApp wa.me/584121716058]
  visitor --> bundle
  bundle --> forms
  forms --> wa
```

## 2. Host

| Fact | Value on 25 December 2026 |
| --- | --- |
| Canonical host | `https://gpsavila.com/` |
| `https://www.gpsavila.com/` | 301 to `https://gpsavila.com/` |
| `http://gpsavila.com/` | 301 to `https://gpsavila.com/` |
| Server | Netlify |
| HTML cache | `public,max-age=0,must-revalidate` |
| HSTS | `max-age=31536000` |
| Other security headers | No CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, or `Permissions-Policy` on the HTML response |

## 3. SPA behavior

The HTML shell is 1766 bytes. It contains meta tags, font links, one hashed script, one hashed stylesheet, and `<div id="root">`. Inner paths are client routes.

| Request | Result |
| --- | --- |
| `/` and `/index.html` | 200, the SPA shell |
| `/nosotros`, `/servicios`, `/equipo-medico`, `/contacto` | Netlify 404 “Page not found” on a cold load |
| Same inner paths after `/` has loaded | Client router renders the screen |
| Unknown path after the app is running | Catch-all `*` renders the home screen and leaves the unknown path in the address bar |
| `/robots.txt`, `/sitemap.xml`, `/favicon.ico` | 404 |

[`marketing/netlify.toml`](../../marketing/netlify.toml) already rewrites `/*` to `/index.html`. Production is not serving that rewrite. A cold load of `/servicios` on `gpsavila.com` still returns the Netlify 404.

## 4. Shared chrome on every route

These pieces mount once around the route outlet:

1. Splash, `#0A1F4D`, logo, ECG stroke, “Cargando tu bienestar...”, 2200 ms, then a 0.8 s fade.
2. Notice modal **Aviso Importante**, opened when the splash completes. Copy is in [04-functionalities.md](04-functionalities.md).
3. Fixed glass header with logo, five links, a `tel:` button, and “Solicitar Atención”. Below `md`, a round menu button opens the drawer. Below `sm`, the header CTA collapses to an icon button.
4. Route content.
5. Footer in `#0A1F4D` with logo, short company line, Instagram, email, navigation, and contact.
6. Fixed WhatsApp control, labeled “WhatsApp 24/7” from the `sm` breakpoint.
7. Appointment modal, opened from header, cards, service rows, and doctor cards.

The document title stays “ÁVILA GPS - Gestión Profesional de Salud | Atención Médica Integral” on every client route.

## 5. Routes

| Path | Screen |
| --- | --- |
| `/` | Home |
| `/nosotros` | About, stats, allied institutions |
| `/servicios` | Ten service rows and partner groups |
| `/equipo-medico` | Doctor directory, optional `?category=` |
| `/contacto` | Contact form, sede, map, document accordion, partner name grid |
| `*` | Home screen, URL unchanged |

Nav labels: Inicio, Nosotros, Servicios, Equipo Médico, Contacto.

## 6. What a visitor can do

- Read the five screens.
- Filter partners and search the 48-person directory.
- Open the appointment modal with a service or a specialist already chosen.
- Send the appointment or the contact message to WhatsApp `584121716058`.
- Call `0412-1716058`, write `gpsavila2@gmail.com`, open Instagram `@gpsavila.ve`, or open the Google Maps embed of C.C. Las Acacias.

The only outbound channel for visitor name, phone, cédula, email, date, and message is that WhatsApp handoff. Detail is in [08-visitor-data.md](08-visitor-data.md).
