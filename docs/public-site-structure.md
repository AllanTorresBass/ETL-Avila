# Public website structure

How the Ávila GPS public site is built in this repo. Observed from the live code on 26 December 2026.

The public site is the visitor marketing surface of the Next.js app in [`web/`](../web/). It is Spanish, server-rendered, and open without a login. Staff, patients, and doctors use separate portals on the same host. Those portals are linked from the public footer. They are not part of the public site.

| Surface | Who | Routes | Code |
| --- | --- | --- | --- |
| Public site | Visitors | `/`, `/nosotros`, `/servicios`, `/equipo-medico`, `/contacto` | [`web/src/app/(public)/`](../web/src/app/(public)/) |
| Staff reader | Signed-in staff | `/inicio` and the rest of `(reader)` | [`web/src/app/(reader)/`](../web/src/app/(reader)/) |
| Patient portal | Signed-in patients | `/portal/entrar`, `/portal` | [`web/src/app/portal/`](../web/src/app/portal/) |
| Doctor portal | Signed-in doctors | `/medico/entrar`, `/medico` | [`web/src/app/medico/`](../web/src/app/medico/) |

The live host [https://gpsavila.com/](https://gpsavila.com/) stays on Netlify until an ops cutover. That dated production record is [gpsavila-com-inventory/](gpsavila-com-inventory/README.md). [`marketing/`](../marketing/) is an older local SPA rebuild and is not the source of truth.

This file describes the Next.js public site. Display tokens and card models live in [avila-gps-ui-display-standards.md](../avila-gps-ui-display-standards.md). The UI index is [avila-ui.md](avila-ui.md).

## 1. How a request is served

```mermaid
flowchart TD
  browser["Visitor opens a public URL"] --> proxy["web/src/proxy.ts"]
  proxy -->|"/, /nosotros, /servicios, /equipo-medico, /contacto"| publicLayout["(public)/layout.tsx"]
  publicLayout --> load["getPublishedPublicSite"]
  load --> neon["avila.public_site.published"]
  load -->|"row missing or read fails"| seed["seedPublicSite from public-content.ts"]
  neon --> chrome["Header, footer, splash, WhatsApp, appointment modal"]
  seed --> chrome
  chrome --> page["Route page.tsx"]
  page --> screen["Public screen component"]
```

1. [`web/src/proxy.ts`](../web/src/proxy.ts) lets the five public routes through with no session check. Staff, portal, and doctor paths stay gated.
2. The root layout [`web/src/app/layout.tsx`](../web/src/app/layout.tsx) sets Spanish, Montserrat, and the skip link.
3. The public layout [`web/src/app/(public)/layout.tsx`](../web/src/app/(public)/layout.tsx) loads the published snapshot, wraps the tree in `AppointmentProvider`, and mounts the shared chrome.
4. Each route file sets metadata and renders one screen. Pages stay thin. Screens live in [`web/src/components/public/`](../web/src/components/public/).
5. Every public route is `force-dynamic`, so a publish is visible on the next request.

`(public)` is a Next.js route group. It does not appear in the URL. `/nosotros` is served by `web/src/app/(public)/nosotros/page.tsx`.

Unknown paths use the root [`web/src/app/not-found.tsx`](../web/src/app/not-found.tsx). Crawlers read [`web/src/app/sitemap.ts`](../web/src/app/sitemap.ts) and [`web/src/app/robots.ts`](../web/src/app/robots.ts). The sitemap lists only the five public routes. Robots allow those routes and disallow staff, portal, doctor, sign-in, and `/api`.

## 2. Folder map

```
web/
  public/                         Static files: logo, favicon, hero, doctor cut-out
  src/app/
    layout.tsx                    Root HTML, Montserrat, skip link
    public.css                    Public page tokens and the green action
    not-found.tsx                 Public 404
    sitemap.ts                    Five public URLs
    robots.ts                     Allow public, disallow staff and portals
    (public)/
      layout.tsx                  Chrome + published snapshot
      page.tsx                    /
      nosotros/page.tsx
      servicios/page.tsx
      equipo-medico/page.tsx
      contacto/page.tsx
    (reader)/contenido/           Staff CMS for draft, preview, publish
  src/components/public/          Header, footer, pages, forms, modal
  src/lib/
    public-site-data.ts           Neon read/write for avila.public_site
    public-site.ts                Document types, seed, parse, validation
    public-content.ts             Seed catalogs, nav links, WhatsApp number
    public-whatsapp.ts            Message templates and wa.me open
    public-origin.ts              Origin used by the sitemap
sql/029_public_content.sql        Draft/published table and seed row
```

Public screens never call Neon. The layout and the data module do. Components receive the published document through `AppointmentProvider`.

## 3. Shared chrome

Every public page sits inside the same shell from the public layout:

| Piece | File | Role |
| --- | --- | --- |
| Splash | `splash.tsx` | Full-screen navy intro for 2200 ms, then fades |
| Hash scroll | `hash-scroll.tsx` | After a route change, scroll to `#id` or to the top |
| Header | `site-header.tsx` | Glass pill, logo, five nav links, call button, “Solicitar Atención” |
| Main | `layout.tsx` | `#contenido` wraps the page |
| Footer | `site-footer.tsx` | Blurb, nav, contact, portal links |
| WhatsApp button | `whatsapp-fab.tsx` | Fixed green button, preset message |
| Appointment modal | `appointment-modal.tsx` | Shared request form on every public page |
| Appointment state | `appointment-provider.tsx` | Holds the published site, modal open state, preset service or specialist |

Nav links come from `NAV_LINKS` in `public-content.ts`: Inicio, Nosotros, Servicios, Equipo Médico, Contacto. Footer portal links come from `PORTAL_LINKS`: Personal (`/sign-in`), Pacientes (`/portal/entrar`), Médicos (`/medico/entrar`).

The header is fixed and glass: white at 55% until scroll, then 90%, with blur. On small screens the nav becomes a drawer. The primary action is `.btn-green-gradient`.

`AppointmentProvider` is the public client context. Home, Nosotros, Servicios, the directory, the contact form, the header, and the footer all read `site` from it. Opening the modal can prefill a service id or a specialist name.

## 4. The five pages

Each route file is a thin server page. Home, Nosotros, and Servicios hand off to a client screen that reads the snapshot from context. Equipo Médico and Contacto also load the snapshot on the server for the banner and metadata.

### `/` Inicio

File: [`web/src/app/(public)/page.tsx`](../web/src/app/(public)/page.tsx) → [`home-page.tsx`](../web/src/components/public/home-page.tsx)

Section order:

1. Hero with `/hero-bg-base.png`, `/doctor-transparent.png`, headline, two actions, and chips.
2. Unidades Médicas Especializadas. Visible unit cards open the modal with that unit’s `modalServiceId`.
3. ¿Qué ofrecemos? Visible offer cards, same modal pattern.
4. Proof band over a photo: visible proof facts.
5. Telemedicine chips: Llamadas, Chat online, 24/7.
6. Mission gradient band.
7. Partner carousel: Todos / Aseguradoras / Empresas, four cards per slide, auto-advance every 4500 ms.
8. Closing card that opens the modal, then the tagline.

### `/nosotros`

File: [`nosotros/page.tsx`](../web/src/app/(public)/nosotros/page.tsx) → [`nosotros-page.tsx`](../web/src/components/public/nosotros-page.tsx)

1. `PageBanner` with the Nosotros title and subtitle.
2. Story card, four pillars, and the photo card.
3. Published stats band. “45+ Especialistas Médicos” is a published figure. The directory length is a separate count.
4. Allied clinic cards.
5. Closing action that opens the modal.

### `/servicios`

File: [`servicios/page.tsx`](../web/src/app/(public)/servicios/page.tsx) → [`servicios-page.tsx`](../web/src/components/public/servicios-page.tsx)

1. `PageBanner`.
2. Visible service rows. Image and copy alternate sides. Each row opens the modal with that row’s `modalServiceId`.
3. `#aseguradoras-empresas`: insurers are partners whose sector contains “Aseguradora”. Empresas is every other visible partner.
4. Closing action that opens the modal.

### `/equipo-medico`

File: [`equipo-medico/page.tsx`](../web/src/app/(public)/equipo-medico/page.tsx) → [`doctor-directory.tsx`](../web/src/components/public/doctor-directory.tsx)

1. `PageBanner`.
2. Helper text that states both the live directory length and the published Nosotros figure.
3. Search by name or specialty, plus category chips. `?category=` can preselect a chip.
4. Doctor cards. “Agendar Cita” opens the modal with that doctor’s name.
5. Empty copy: “No se encontraron médicos” and a hint to change the search or the filter.

Photos are Unsplash URLs built from each doctor’s `photoId`.

### `/contacto`

File: [`contacto/page.tsx`](../web/src/app/(public)/contacto/page.tsx) → [`contact-form.tsx`](../web/src/components/public/contact-form.tsx)

1. `PageBanner`.
2. Contact form on the left.
3. Direct info, Google Maps iframe, and the document accordion on the right. The accordion lists papers the patient brings. It is not an upload.
4. Partner grid.

## 5. Content model

Visitors always read the **published** JSON document in `avila.public_site` where `id = 1`. Staff edit a **draft** copy of the same document. Saving a draft does not change the public site. Publishing copies draft onto published.

[`getPublishedPublicSite()`](../web/src/lib/public-site-data.ts) returns the published document. If the row is missing or the read fails, it returns [`seedPublicSite()`](../web/src/lib/public-site.ts), which is built from [`public-content.ts`](../web/src/lib/public-content.ts). That seed matches the 25 December 2026 gpsavila.com inventory.

The document holds:

| Field | Used on |
| --- | --- |
| `contact` | Footer, contact page, maps, phones |
| `copy` | Headlines, banners, helper text, footer blurb |
| `heroChips`, `homeUnits`, `homeOffers`, `proofFacts` | Home |
| `publishedStats`, `nosotrosPillars`, `alliedClinics` | Nosotros |
| `serviceRows`, `partners` | Servicios, home carousel, contact grid |
| `doctors`, `doctorCategories` | Equipo Médico and the appointment specialist list |
| `appointmentServices` | Appointment modal |
| `contactRequirements`, `documentGroups` | Contact form and accordion |

Catalog rows that can be turned off carry `hidden`. Screens call `visibleRows()` and skip hidden rows. Home units, offers, and service rows also store `modalServiceId`, which must match a visible appointment service. Publish validation in `publicSiteErrors()` checks that.

Photos stay in code and static files: `/logo.png`, `/hero-bg-base.png`, `/doctor-transparent.png`, `/favicon.png`, plus Unsplash URLs. The CMS edits copy and catalogs. It does not replace those photos.

## 6. Staff editing

Staff with `contenido.manage` use [`/contenido`](../web/src/app/(reader)/contenido/page.tsx):

| Route | Edits |
| --- | --- |
| `/contenido` | Draft status, publish, discard |
| `/contenido/contacto` | Contact record |
| `/contenido/inicio` | Home copy, units, offers |
| `/contenido/nosotros` | Nosotros copy and stats |
| `/contenido/servicios` | Service rows |
| `/contenido/equipo` | Directory |
| `/contenido/aliados` | Partners and clinics |
| `/contenido/formularios` | Appointment services, contact requirements, document groups |
| `/contenido/vista-previa` | Draft rendered with the same public screens |

Preview loads `getDraftPublicSite()` and reuses the public header, footer, pages, and modal. Visitors still see published. Writes go through [`contenido/actions.ts`](../web/src/app/(reader)/contenido/actions.ts), which calls `requirePermission("contenido.manage")` and then `public-site-data.ts`.

## 7. Visitor forms and WhatsApp

Appointment and contact fields stay in React state. Submit calls `preventDefault`, then opens WhatsApp. The site does not write those fields to Neon, Blob, `localStorage`, `sessionStorage`, or logs.

The only outbound channel is `https://wa.me/584121716058` with `noopener,noreferrer`. Helpers live in [`public-whatsapp.ts`](../web/src/lib/public-whatsapp.ts). The number is `WA_NUMBER` in `public-content.ts`.

| Form | Required | Optional | After submit |
| --- | --- | --- | --- |
| Appointment modal | Service, patient name, WhatsApp phone | Cédula, date, specialist. Modality is “En el Hogar” or “En Consultorio” | Confirmation in the modal, plus a WhatsApp fallback link |
| Contact | Name, phone, message | Email, requirement type | Thank-you that repeats the name and phone already on screen, plus a WhatsApp fallback link |

The floating WhatsApp button opens a preset information message. It does not collect a form.

A public appointment request does not insert `avila.cita`. Staff read the WhatsApp message and create the cita at `/citas/nueva`.

## 8. What the public site does not own

- Staff records, invoices, documents, and citas. Those stay in the reader after a signed-in session.
- Patient and doctor portals. The public footer only links to their login pages.
- Visitor identity storage. Public forms are a WhatsApp handoff.
- The Netlify SPA and [`marketing/`](../marketing/). Those remain historical or cutover artifacts.

## 9. Where to change what

| Change | Start here |
| --- | --- |
| A public URL or page metadata | `web/src/app/(public)/…/page.tsx` |
| Page layout or section order | `web/src/components/public/*-page.tsx` or the matching screen |
| Header, footer, splash, modal | `web/src/components/public/` |
| Published copy or catalogs | Staff `/contenido`, or the seed in `public-content.ts` / `public-site.ts` |
| Neon read of the snapshot | `web/src/lib/public-site-data.ts` |
| WhatsApp message text | `web/src/lib/public-whatsapp.ts` |
| Brand tokens | `web/src/app/public.css` and [avila-gps-ui-display-standards.md](../avila-gps-ui-display-standards.md) |
| Schema of the CMS row | `sql/029_public_content.sql` |
