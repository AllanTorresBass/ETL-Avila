# Ávila reader UI

Observed from the staff reader in `web/` on 11 December 2026. This file is the inventory of navigation, shared display models, and every screen. The public site is a separate inventory: [avila-gps-ui-display-standards.md](../avila-gps-ui-display-standards.md). Schema and load stay in [avila-etl-architecture.md](avila-etl-architecture.md).

Use the four questions from the public standards for each model: what is on screen, where it appears, when that model is used, and why it was chosen.

Examples use route patterns and field names. They do not include patient names, cédulas, phones, or emails.

## 1. What the interface is

Ávila GPS · Lector is the Spanish staff app for the person-centered invoice archive. It is a server-rendered Next.js app. Screens call a data function in `web/src/lib/*-data.ts`. The same functions back `/api/v1`. There is no client cache library and no public form.

A session cookie gates staff routes. `web/src/proxy.ts` leaves the public marketing paths (`/`, `/nosotros`, `/servicios`, `/equipo-medico`, `/contacto`), `/sign-in`, `/portal/entrar`, and `/medico/entrar` open. A missing staff session on `/inicio`, `/personas`, and the other staff prefixes goes to `/sign-in` and keeps the attempted path in `?next=` when that path is not `/inicio`. A signed-in user without the route’s permission is sent to `/forbidden`. `/sign-up` only redirects to `/sign-in`. Anonymous unknown paths fall through to the public Spanish 404.

`/` is the public home. `/inicio` is the Inicio page (section 6.1): a person search, what needs attention today, and three shortcuts. A successful sign-in with no `next` lands on `/inicio`. A signed-in visit to `/sign-in` and “Volver al inicio” on `/forbidden` also open `/inicio`. Signed-in staff who open `/` see the public home. `landingPath()` in `web/src/lib/access.ts` is not called by these entry points.

Navigation is defined once in `web/src/lib/navigation.ts` and feeds the desktop left sidebar and the phone tab bar. Daily work stays pinned: Inicio, Personas, Citas, Por confirmar, Facturas. Catalogs, billing extras, reports, and admin sit in Clínica, Facturación, Reportes, and Administración. On a phone, up to four primary tabs stay one tap away; everything else sits behind “Más”. Ctrl/Cmd+K opens a command palette for the same destinations and a gated person search.

```mermaid
flowchart TD
  signIn["/sign-in"] --> home["/inicio Inicio"]
  home --> sidebar["Desktop sidebar: Inicio, Personas, Citas, Por confirmar, Facturas, Clínica, Facturación, Reportes, Administración"]
  home --> tabs["Phone tabs: Inicio, Personas, Citas, Por confirmar or Facturas, plus Más"]
  home --> palette["Ctrl/Cmd+K palette"]
  sidebar --> acceso["/usuarios Cuentas del equipo"]
  sidebar --> persona["/personas/id dossier"]
  sidebar --> factura["/facturas/id sections"]
```

## 2. Chrome

Shared chrome is `web/src/app/(reader)/layout.tsx`, `web/src/components/site-sidebar.tsx`, `web/src/components/site-header.tsx`, `web/src/components/mobile-tab-bar.tsx`, shared rows in `web/src/components/nav-destination.tsx`, and the destination list in `web/src/lib/navigation.ts`. The root layout only sets `html`, `body`, and Montserrat.

**What.** A skip link “Saltar al contenido”, a signed-in desktop left sidebar, a slim sticky top bar (utilities), the page, a bottom tab bar on phones, and a footer: “Ávila GPS · Uso interno del equipo…”.

**Where.** Every route except `/portal*`. The shell is a flex row: optional sidebar + content column (header, `main#contenido`, footer). Content sits in `max-w-6xl` with `px-4 pt-8 pb-12 sm:px-6 lg:pt-10`. The top bar is `sticky top-0`, `z-40`, 64px high, with a bottom border, `bg-background/85`, and blur. The sidebar is `sticky`, full viewport height, `z-30`, with `--sidebar*` surface tokens.

**When.** The reader is open.

**Why.** Plain Spanish labels with a one-line hint ask the reader to recognize a place, not to learn the system’s vocabulary. The sidebar keeps wayfinding visible on desktop; the footer states the privacy rule for backup paths.

The wordmark is `/logo.png` plus “Ávila GPS” on the desktop sidebar, and a green dot plus “Ávila GPS” in the header below `lg` and when signed out. Signed in on desktop, the sidebar mark links to `/inicio`. Signed out, the header mark links to `/sign-in`. On `/sign-in` the bar shows the theme control and no “Entrar” pill. Elsewhere, a signed-out visitor sees “Entrar”.

### 2.1 Destinations

`navigation.ts` holds one `Destination` per place: `href`, `label`, a short `hint`, the `permission` that gates it, and an icon. Both navs read `navFor(permissions)` (and the phone drawer uses `drawerSectionsFor`), so a role never sees a link it cannot open. Empty menus disappear; a menu left with one destination becomes a plain link.

| Placement | Label | Route | Permission |
| --- | --- | --- | --- |
| Top-level | Inicio | `/inicio` | signed-in |
| Top-level | Personas | `/personas` | `personas.read` |
| Top-level | Citas | `/citas` | `citas.read` |
| Top-level | Por confirmar | `/revision` | `revision.review` |
| Top-level | Facturas | `/facturas` | `facturas.read` |
| Action | Nueva cita | `/citas/nueva` | `citas.read` |
| Clínica | Médicos, Especialidades, Estudios, Panel de estudios | `/medicos`, `/especialidades`, `/estudios`, `/estudios/mesa` | matching `*.read`; Panel de estudios also needs a desk grant |
| Facturación | Autorizaciones, Documentos | `/autorizaciones`, `/documentos` | matching `*.read` |
| Reportes | Resumen del negocio, Informe, Estado de los datos | `/bi`, `/informe`, `/etl` | `paneles.read` |
| Administración | Sitio público, Cuentas del equipo | `/contenido`, `/usuarios` | `contenido.manage`, `users.manage` |
| Account menu | Mi perfil, Cuentas del equipo | `/perfil`, `/usuarios` | signed-in, `users.manage` |

Route gates in section 3 are unchanged. `activeHrefFor` picks the longest matching href. `/citas/nueva` lights Citas, because Nueva cita is an action rather than a rail row. `/estudios/mesa` lights Panel de estudios. `/estudios/catalogo` lights Estudios. `/usuarios` lights Cuentas del equipo. `/inicio` matches only itself.

Citas shows a badge for today’s `solicitada` citas plus published studies waiting to be booked. Por confirmar shows a badge for open review cases. Counts come from `getNavCounts()` in `web/src/lib/nav-data.ts`. A failed count read leaves the rail without badges.

### 2.2 Desktop and phone navigation

**Desktop (`lg` and up).** `SiteSidebar` is the primary nav (`aria-label="Navegación principal"`). Daily links stay visible. Named menus (Clínica, Facturación, Reportes, Administración) expand in place. The active item uses `bg-brand/10 text-brand`, a stronger label, and a leading bar. A Buscar control and Ctrl/Cmd+K open the command palette. Nueva cita is a green pill under that control. A footer button contracts the rail to icons only; preference is `localStorage` key `sidebar` (`collapsed` / `expanded`), with `data-sidebar` on `<html>` before paint (same resilience pattern as theme/help). Collapsed groups open a labeled flyout. Collapsed links show a tooltip. Account stays in the header; Cuentas del equipo also appears under Administración when `users.manage` is present.

**Phone (below `lg`).** The sidebar is hidden. `MobileTabBar` is a fixed bottom bar with `aria-label="Navegación principal"`. It holds up to four permitted tabs from `[Inicio, Personas, Citas, Por confirmar, Facturas]` plus “Más”. “Más” opens a bottom sheet titled “Todo el menú” with the same groups as the desktop rail, Buscar, Nueva cita, and a “Mi cuenta” section. Targets are at least 44px. Footer padding `pb-28` clears the tab bar (`lg:pb-10`).

**Account.** On desktop the account control is an initials avatar; the role name is read by screen readers (“Mi cuenta (Rol)”). The menu shows the display name, email, role, and the role hint, then Mi perfil, Cuentas del equipo (when `users.manage`), and “Cerrar sesión”. On a phone Mi perfil and Cerrar sesión sit in the “Más” sheet.

Initials come from the display name, or from the email when the name is empty: first letters of the first two words, or the first two characters.

### 2.3 Theme, help, and sidebar toggles

Round utility buttons sit at the right of the top bar. Help and notifications show only when signed in. Buscar opens the command palette. Nueva cita is an icon pill on desktop when permitted and not already on that route.

**Theme.** The header script reads `localStorage` key `theme`. `dark` forces dark. `light` forces light. An absent key follows `prefers-color-scheme`. The sun/moon control writes the same key. If storage is blocked, the choice lasts for the visit. Reduced motion collapses animation and transition duration.

**Help notes.** The lightbulb button (`HelpToggle`) is labelled “Ocultar notas de ayuda” or “Mostrar notas de ayuda”. It sets `data-help="off"` on `<html>` and writes `localStorage` key `help` (`on` or `off`). A CSS rule in `globals.css` hides every `[data-help-note]` element while it is off. The inline script in `layout.tsx` applies the saved value before first paint, so a hidden state does not flash. The default is on. Blocked storage makes the choice last for the visit.

**Sidebar density.** `localStorage` key `sidebar` is `collapsed` or `expanded` (default expanded). Print hides `.site-sidebar` with the header and tab bar.

## 3. Roles and gates

Seeded in `sql/018_access_roles.sql`. Labels and hints live in `web/src/lib/access.ts`.

| Role | Label | Hint | Extra beyond the shared read set |
| --- | --- | --- | --- |
| `super_admin` | Super admin | Lectura, revisión, citas y cuentas | `revision.review`, `citas.manage`, `users.manage`, `roles.manage`, `users.impersonate`, `contenido.manage` |
| `revisor` | Revisor | Lectura, revisión y citas | `revision.review`, `citas.manage` |
| `lector` | Lector | Solo lectura | `citas.read` only. Can create a cita. No Revisión, no confirm or move, no Acceso |

The shared read set on all three roles is `personas.read`, `facturas.read`, `autorizaciones.read`, `documentos.read`, `medicos.read`, `estudios.read`, `especialidades.read`, `paneles.read`, and `citas.read`.

`users.manage` opens `/usuarios`. `users.impersonate` lets a super admin open the reader as another active staff account and return from the banner. `roles.manage` is required to create, activate, or delete a role and to edit the permission matrix. A super admin always keeps `users.manage`, `roles.manage`, and `users.impersonate`; the matrix cannot turn those off. System roles cannot be deactivated or deleted. The last active super admin cannot be deactivated or moved off that role. A person cannot deactivate their own account.

Route gates, first match wins:

| Prefix | Permission |
| --- | --- |
| `/usuarios` | `users.manage` |
| `/revision` | `revision.review` |
| `/citas/nueva` | `citas.read` |
| `/citas` | `citas.read` |
| `/documentos`, `/api/blob` | `documentos.read` |
| `/personas` | `personas.read` |
| `/facturas` | `facturas.read` |
| `/autorizaciones` | `autorizaciones.read` |
| `/medicos` | `medicos.read` |
| `/estudios` | `estudios.read` |
| `/especialidades` | `especialidades.read` |
| `/etl`, `/bi`, `/informe` | `paneles.read` |
| `/contenido` | `contenido.manage` |
| `/inicio`, `/forbidden` | signed-in session |
| `/api/v1/cuentas` | `facturas.read` or `paneles.read` |

An unknown path is denied. API denials are JSON (`unauthorized`, `forbidden`, `unavailable`). Page denials redirect.

Cita status moves, from `canMoveCitaStatus`:

| From | Allowed next |
| --- | --- |
| Solicitada | Confirmada, Cancelada, No asistió, Realizada |
| Confirmada | Cancelada, No asistió, Realizada |
| Realizada, Cancelada, No asistió | none |

Places are `consultorio` (“En Consultorio”) and `hogar` (“En el Hogar”). The day is read in Caracas time.

## 4. Brand tokens

Body is Montserrat, weights 400, 500, 600, and 700, at 15px. Selection is primary on primary-foreground. Focus is a 2px ring in the primary green.

Light (`web/src/app/globals.css`):

| Token | Hex | Role |
| --- | --- | --- |
| `--background` | `#f4f8fc` | Page |
| `--foreground`, `--hero` | `#0a2a6b` | Ink and featured KPI |
| `--card` | `#ffffff` | Cards |
| `--primary`, `--success`, `--ring` | `#0f7a33` | Primary green, focus |
| `--brand` | `#033ca0` | Links, active pills, icons |
| `--info` | `#0b5cb8` | Eyebrows |
| `--warning` / `--warning-soft` | `#8a4b00` / `#fff3d6` | Gaps |
| `--danger` / `--danger-soft` | `#b42318` / `#fde8e6` | Errors |
| Chart | `#6cc24a`, `#5bb2f5`, `#033ca0`, `#0a2a6b`, `#0f7a33` | Charts |

Dark swaps the page to `#0a1226`, cards to `#101b36`, primary to `#6cc24a`, and brand to `#8ebcff`. Hero becomes `#12275a`.

Shape follows the public site: pills (`rounded-full`) for actions, filters, and the header; `rounded-3xl` for cards, empty states, and menus; `rounded-2xl` for rows and notices; `rounded-xl` for inputs. The primary action uses `.btn-green-gradient`.

## 5. Shared display models

### 5.1 Page header

**What.** Optional eyebrow (`text-xs tracking-wider uppercase` in info), an `h1` at `text-3xl`, optional pills, a one-line description, and an optional `help` note (section 5.9).

**Where.** List and detail screens. Dashboards use `DashboardHeader` instead.

**When.** The screen needs a title that is not a dashboard switcher.

**Why.** One title pattern keeps eyebrows, badges, and descriptions from being redrawn per page. The `help` prop is the one place a screen explains itself in plain words.

### 5.2 KPI card

**What.** Label, a large tabular value, optional hint, optional delta chip, optional icon. A featured card is navy with white type. A card with `href` is a link. `active` adds “Filtro activo” and a brand ring.

**Where.** Personas, facturas, autorizaciones, médicos, citas, médico detail, and the three dashboards.

**When.** A count should also be a way into a filtered list, or a featured total that should not navigate.

**Why.** Staff scan the archive by the exception (sin cédula, sin titular, carga fallida), not by opening every row.

A delta is a percent versus the previous period. Under half a percent it renders flat. Up is success-soft. Down is danger-soft.

### 5.3 List filter bar

**What.** A search field, selects, optional chip groups, removable active chips, and Limpiar when any filter is on. Search waits 350 ms. Selects apply immediately. The URL is the filter state.

**Where.** Personas, facturas, autorizaciones (lista), médicos, documentos, and the estudios result list.

**When.** The list is large enough that a shareable URL is the filter.

**Why.** A pasted URL reopens the same slice. There is no separate “apply” button.

`normalizeQuery` drops a search shorter than 2 characters, so a one-character query does not filter. Placeholders say “mín. 2”. Several lists append `#lista` and `ScrollToAnchor` moves the viewport to the result block. Pagination uses the same query and, when set, the same hash. Default page size is 48 (`DEFAULT_PAGE_SIZE`). Revisión uses 20.

### 5.4 Result count, pagination, export

**What.** “Sin resultados”, or “Mostrando from–to de total” in `es-VE`. Pagination is numbered, keeps filters, and omits `page` on page 1. Personas and facturas also offer a CSV and print export of the filtered set, capped at 5,000 rows. The on-screen list is hidden in print (`personas-no-print`, `facturas-no-print`).

**Where.** Browse lists.

**When.** The result can exceed one page, or the staff need a file of the current filter.

**Why.** The count says whether the filter worked. The export is the filtered archive, not only the visible page.

### 5.5 Empty state and error

**What.** A centered `rounded-3xl` card with a title and a hint.

**Where.** Every list and several detail sections.

**When.** The query returned nothing, or the route threw.

**Why.** The hint tells the reader whether to change a filter or to run a load. It does not invent rows.

Route errors:

| Route | Title |
| --- | --- |
| App default `error.tsx` | “No se pudo cargar esta vista” — retry, and a line that cédulas and names are not logged |
| `/citas` | “No se pudo cargar las citas” |
| `/estudios` | “No se pudo cargar los estudios” |
| `/usuarios` | “No se pudo cargar el acceso” — correos are not logged |

List and dashboard routes ship a skeleton (`loading.tsx` or a skeleton component) while the server query runs. Personas and facturas keep the KPI strip mounted across filter changes so the strip does not flash back to a skeleton.

A submitted action shows a `role="status"` or `role="alert"` banner, or redirects with `?ok=` / `?error=`.

### 5.6 Entity row, breadcrumbs, section nav, entity tabs

**Entity row.** A `rounded-2xl` row: title, optional pills, meta, optional trailing count. With `href`, the title is a brand link and the row lifts on hover.

**Breadcrumbs.** “Migas de pan”. The last crumb is the current page. Detail screens start at Inicio (`/inicio`), then the list, then the record.

**Section nav.** Horizontal pills `label (count)` pointing at `#id`. Hidden when fewer than two sections have a count. On a factura it is also hidden unless the related counts sum to more than 8.

**Entity tabs.** Pills whose selected id is written to a query param (`tab`, `familia`, or `area`). Legacy hashes `#titulares` and `#beneficiarios` open the persona Red tab. `#expediente` opens Facturas.

### 5.7 Dashboard header

**What.** A three-way switcher (ETL · Operación, BI · Negocio, Informe · Resumen), a search form that GETs `/personas?q=`, the title, the description, optional actions, and “Datos al {timestamp}”.

**Where.** `/etl`, `/bi`, `/informe`.

**When.** The screen is a panel, not a record list.

**Why.** The three panels share one archive. The switcher is the short hop. The search is the hop into a person. The sidebar Reportes group reaches the same three panels again.

Panels then use `DashboardTabs`: one visible panel, a count on the tab, a title, and a description. `DashboardNotice` lists pipeline failures when the data function returns them.

### 5.8 Other repeated pieces

- **Attention panel.** A titled row, a hint, a count, and a deep link. Tones are danger, warning, and info.
- **Meter and status stack.** A fraction bar. Upload segments link to `/documentos?upload_status=`.
- **Breakdown list.** Ranked rows. A row with `href` is a link.
- **Document preview.** The image or PDF is served from `/api/blob/{documentId}` after `documentos.read`. A page does not embed the blob URL from the client.
- **Upload badge.** `pending`, `uploaded`, `failed`, `skipped`, using `UPLOAD_STATUS_LABELS`.

## 6. Screen catalog

### 6.1 Entry

#### `/sign-in`

**What.** A split card. The left pane (from `lg`) is navy with three points: Personas, Facturas, Documentos. The right pane is “Acceso del personal”, “Te damos la bienvenida”, email, password with show/hide, and a caps-lock note. Failure copy: “El correo o la contraseña no coinciden. Revísalos e intenta de nuevo.” The password field is cleared and refocused when the email was filled.

**Where.** Public. A signed-in visit redirects to `/etl`.

**When.** There is no session.

**Why.** The reader has no self-serve account. The lede says to ask a super admin.

#### `/forbidden`

**What.** “Acceso restringido.” The hint says the role does not include the section and that a super admin can change it in Acceso. Actions: “Volver al lector” (`/etl`) and Salir.

**Where.** Proxy redirect when `canAccessPath` is false.

**When.** The URL is real and the role cannot open it.

**Why.** The denial is a page, not a blank 403, and it names who can change the role.

#### `/inicio`

**What.** A person search, what needs attention today, and shortcuts. It does not consult `landingPath()`.

**Where.** Staff home after sign-in.

**When.** A signed-in staff session opens Inicio.

**Why.** `/` is the public home. Staff wayfinding uses `/inicio`.

### 6.2 Panels

All three require `paneles.read`. Each has the dashboard switcher and the persona search.

#### `/etl` — Operación del pipeline

**What.** Tabs: Atención, Inventario, Calidad, Revisión, Procedencia, Ejecuciones, Documentos. The header chip names the latest ETL script and whether it finished.

**Where.** Default landing.

**When.** The question is operational: what failed to load, what link is missing, what a person must decide.

**Why.** Counts are entry points. The panel does not edit rows.

Attention deep links:

| Card | Opens |
| --- | --- |
| Documentos con carga fallida en Blob | `/documentos?upload_status=failed` |
| Casos de rol por resolver | `/revision` |
| Casos abiertos en la cola de revisión | `/revision` |
| Facturas sin titular | `/facturas?has_titular=0` |
| Paciente distinto sin beneficiario | `/facturas?role_gap=mismatch` |
| Documentos de identidad sin cédula | `/facturas?role_gap=no_ci` |
| Personas sin facturas | `/personas` |

Inventario links Personas, Facturas, and Documentos. Archivos fuente has no link. Calidad meters link autorizaciones pendientes, facturas by role gap, and failed uploads. The upload stack links each status. Document-type rows link `/documentos?type={code}`. Open review kinds link `/revision` without a type filter. A footer link opens `/bi`.

#### `/bi` — Inteligencia de negocio

**What.** Range pills: 6 meses, 12 meses, 24 meses, Todo (`?rango=`, default 12 meses). Tabs: Indicadores, Evolución, Cuentas, Embudo, Composición. Money totals count only facturas with a USD amount. Under 90% coverage, a status line says so. Undated facturas are excluded from period totals and called out when any exist.

**Where.** Sidebar Reportes, and the ETL footer link.

**When.** The question is amount, account, and trend.

**Why.** ETL answers “did the load work”. This panel answers “what was billed”.

“Facturas emitidas” links `/facturas`. Account rows link `/facturas?account={code}`. Provider rows do not link. The document mix is the whole archive, not the selected period.

#### `/informe` — Informe del archivo

**What.** Same range pills. Tabs: Resumen, Evolución, Cuentas, Calidad, Atención, Clínica, Clientes, Facturas, Brechas, Casos. Sample tables can export CSV. Client rows open `/personas/{id}?tab=facturas`. Invoice rows open `/facturas/{id}`.

**Where.** Sidebar Reportes.

**When.** One briefing should cover money, link quality, and the open queue.

**Why.** It reuses the ETL and BI numbers and adds the lists a reviewer opens next.

Attention deep links differ from ETL in two places: “Facturas sin titular” opens `/facturas` with no `has_titular` filter, and “Personas con contacto incompleto” opens `/personas` with no contact filter. “Autorizaciones sin factura vinculada” opens `/revision?tipo=autorizacion`. Failed uploads still open `/documentos?upload_status=failed`. Role cases open `/revision`.

Other informe links include `/bi`, `/facturas`, `/revision`, `/autorizaciones?vista=analisis`, `/facturas?role_gap=mismatch`, `/facturas?role_gap=no_ci`, `/autorizaciones?estado=pendiente#lista`, `/medicos`, `/especialidades`, `/revision?tipo=medico`, `/estudios`, `/personas?role=titular`, and `/facturas?has_person=0`. Study and specialty breakdowns link `/estudios?familia=` and `/medicos?especialidad=`.

#### `/contenido`

Permission `contenido.manage`. Hub for the public-site draft: last save, last publish, warnings, Vista previa, Publicar, and Descartar borrador. Section screens are `/contenido/contacto`, `/contenido/inicio`, `/contenido/nosotros`, `/contenido/servicios`, `/contenido/equipo`, `/contenido/aliados`, and `/contenido/formularios`. Save writes the draft only. `/contenido/vista-previa` renders the public components with the draft. Visitors keep seeing the published snapshot. The public doctor list is not `avila.medico`.

### 6.3 Lists

#### `/personas`

Permission `personas.read`. Layout title: “Personas”. Description: “Cliente = titular o beneficiario. Busca por cédula, nombre, teléfono o clave RMS.”

KPI strip, each card a filter:

| Card | Opens |
| --- | --- |
| Personas | `/personas#lista` (clears filters) |
| Con cédula / Sin cédula | `has_ci=1` / `has_ci=0` |
| Con factura / Sin factura | `has_invoice=1` / `has_invoice=0` |
| Titulares / Beneficiarios | `role=titular` / `role=beneficiario` |
| Con autorización | `has_authorization=1` |

Filters: search “Cédula, nombre, teléfono o clave (mín. 2)”; cédula; teléfono; autorización; factura; contacto incompleto; nombre incompleto; rol en factura (titular, beneficiario, desconocido); cuenta.

A row links `/personas/{id}`. Pills mark nombre incompleto, contacto incompleto, titular count, beneficiario count, or “Sin rol en facturas”. The trailing figure is the document count.

Empty: “Aún no hay personas” / “Ejecuta la carga de documentos para poblar el archivo.” With filters: “No hay coincidencias” / “Prueba quitar filtros o ampliar la búsqueda (mínimo 2 caracteres).”

#### `/facturas`

Permission `facturas.read`. Title: “Facturas”. Description: “Directorio del universo inventariado.”

KPI strip:

| Card | Opens |
| --- | --- |
| Facturas | `/facturas#lista` |
| Con persona / Sin persona | `has_person=1` / `has_person=0` |
| Con titular / Sin titular | `has_titular=1` / `has_titular=0` |
| Con documentos / Sin documentos | `has_docs=1` / `has_docs=0` |
| Revisión abierta | `/revision` |

Filters: número de factura (mín. 2); cuenta; año; mes; persona; titular; documentos; brecha de rol (paciente ≠ titular, ID sin cédula, titular sin nombre, bloqueado en revisión, varios titulares).

A row links `/facturas/{id}`. Pills include “Sin titular” and “Sin persona”.

Empty copy matches Personas, with “Aún no hay facturas”.

#### `/autorizaciones`

Permission `autorizaciones.read`. Eyebrow “Registros”. Description: each line comes from an insurer book and shows who it covers, which factura bills it, and why it has none.

Two views. Lista is the default. Análisis is `?vista=analisis` and uses the same range pills as BI, resetting other filters.

KPI cards: total with the linked share (not a link); “Con factura” → `estado=vinculada`; “Sin factura, con candidatas” → `estado=revision`; “Sin fecha exacta” → `fecha=periodo`.

Lista filters: clave, APS, cédula, nombre o diagnóstico (mín. 2); estado; aseguradora; contratante; especialidad; fecha; año. `desde` and `hasta` are carried when the search changes.

Estado values: Con factura, Sin factura, Revisión abierta, Puntaje bajo, Sin factura en la aseguradora, Sin persona, Decidida por el equipo. Fecha values: Fecha exacta, Solo el mes, Sin fecha.

A card links `/autorizaciones/{id}`. A load failure shows “No se pudieron cargar las autorizaciones”. Empty: “Aún no hay autorizaciones”, or “No se encontraron autorizaciones” when filters are on.

#### `/documentos`

Permission `documentos.read`. Title “Documentos”. Description: “Una tarjeta por página, con tipo y enlace único.”

Filters: factura o evidencia (mín. 2); cuenta; type chips from the live type counts; Blob status chips (`pending`, `uploaded`, `failed`, `skipped`).

Cards link `/documentos/{id}` in a 1/2/3 column grid. Empty: “No se encontraron documentos” / “Cambia el tipo, el estado o la búsqueda, o ejecuta la carga hacia Neon y Blob.”

#### `/medicos`

Permission `medicos.read`. Eyebrow “Directorio”. Description: a doctor is recognized by MPPS or by the name on the report seal.

KPI cards: directory size (not a link); “Con especialidad” → `/especialidades`; atenciones (not a link); “Casos clínicos abiertos” → `/revision?tipo=medico`.

Filters: nombre o MPPS (mín. 2); área; especialidad (narrowed by área); MPPS con / sin.

Cards link `/medicos/{id}` and show the specialty or “Sin especialidad”. Empty with filters: “No se encontraron médicos” / “Intenta cambiar los términos de búsqueda o el filtro de especialidad.” Without filters the hint names `clinical_extract`, `medico_resolve`, and `clinical_apply`.

#### `/estudios` and `/estudios/catalogo`

Permission `estudios.read`.

The index is family tabs (`?familia=`). A family with no facturas is omitted. Each named study links `/estudios?detalle={name}`. “Orden sin nombre” and “Sin paciente” link `/estudios?procedimiento=`. “Catálogo de la clínica” links `/estudios/catalogo`. Empty index: “Aún no hay estudios”.

Families: Laboratorio, Corazón, Ecografía, Rayos X, Tomografía, Resonancia, Endoscopia, Mamografía, Densitometría, Biopsia / citología, Pruebas funcionales, Medicina nuclear, Oftalmología, Orden sin nombre, Sin paciente. The copy says consulta is excluded.

The result list (`procedimiento` or `detalle`) is facturas. Search is “Factura o paciente (mín. 2)”. A row links `/facturas/{id}` with badges Con cargo, Con resultado, or Sin resultado. Empty: “No se encontraron estudios”. “Volver a {familia}” returns to the tab.

The catalog (`/estudios/catalogo`) is the clinic’s study types and specifications, tabbed by family. Cards do not link out. Empty: “Aún no hay catálogo”. A trailing line counts records whose page only said Estudio or Imagenología. “Volver a Estudios” returns to the index.

#### `/especialidades`

Permission `especialidades.read`. Eyebrow “Catálogo”. Tabs are areas (`?area=`). Each specialty lists its doctors and includes subspecialties in the count. Extra tabs when data exists: “Médicos sin especialidad” and “Términos sin especialidad” (unknown OCR terms and open review count). Empty: “Aún no hay especialidades”, naming `especialidad_catalog.py load --apply`.

#### `/revision`

Permission `revision.review`. Eyebrow “Cola de revisión”. Description: cases the ETL did not resolve alone. Each decision is stored with its provenance.

Type pills: Todos, Duplicado, Conflicto de CI, Contacto, Autorización sin factura, Paquete escaneado, Médico. Status pills: Abiertos (default), Aceptados, Rechazados. Page size 20.

A card shows the kind, detection date, confidence, the person, the other person, the médico, the factura, the autorización, evidence pairs truncated at 140 characters, and a document preview when a blob exists. Open cards explain what Aceptar will do (`ACCEPT_EFFECT`). “Paciente del informe” with no suggested person hides Aceptar and tells the reviewer to open the factura. Rechazar stays available. Resolved cards show who resolved them and do not show the buttons.

Empty: “No hay casos pendientes” or “No hay casos en este estado”.

#### `/citas`

Permission `citas.read`. Eyebrow “Agenda”. Description: agenda of the day, studies to book, and treatments. The day is Caracas time.

The sticky toolbar holds the Spanish day heading, the pills Hoy, Mañana, En una semana, Esta semana, and Otra fecha (`?dia=` or `?desde=` / `?hasta=`), and a patient search (`?q=`, two characters minimum). Below it sit a médico o servicio select (`?quien=`, catalog doctors and services even when the day is empty), status chips Abiertas (default), Cerradas, and Todas (`?vista=`), and the order toggle Por hora (default) or Por médico (`?orden=`). KPI cards follow the assignee filter: citas del día (featured, “Sin contar canceladas.”), confirmadas and solicitadas (each link sets `?estado=`), and Pendientes de mesa (studies plus treatments, with a link to each queue). “Nueva cita” is shown with `citas.read` and keeps the desk day in `?dia=`. After create, `?ok=creada` shows “Cita guardada.” A role with `citas.read` and without `citas.manage` sees a note that it can create citas, and that confirm or move needs Gestionar citas.

The day board is the primary column. Default order is Caracas clock time. Each row links `/citas/{id}` with a time block, the assignee when the list is mixed, and a status pill. Today shows an “Ahora” marker before the next start. On a wide screen one inbox sits beside the board: Estudios or Tratamientos. On a phone, tabs Agenda, Por agendar, and Tratamientos (`?panel=`) show one surface at a time. Each study row shows the study, the doctor, the consult day and time, and Agendar. Two live items for the same patient, study, and consult are marked “Posible duplicado”. A study whose earlier cita was cancelled is marked “Reagendar”. Treatment rows show dose, frequency, and duration when those texts exist. Cancel asks for confirmation and returns to the desk. Empty board: “No hay citas abiertas este día”, “No hay citas este día”, “Nadie con ese nombre”, or “Nada con ese filtro”. Empty queues use the shared empty state.

#### `/usuarios`

Permission `users.manage`. Eyebrow “Personal”. Title “Acceso”. Description: each account has a role, and permissions turn that role’s capabilities on or off.

Role cards filter `?rol=`. “Todas” clears it. A non-system role can be activated or deactivated when the actor has `roles.manage`. Borrar appears only when that role has zero accounts.

Accounts are `<details>` rows: name or email, role, active flag, and “Esta sesión” on the current account. The editor changes name, role, an optional new password (“Sin cambio”), and active. Email is read-only. The current account and the last active super admin stay active; the last super admin also stays on that role. With `users.impersonate`, an active account that is not the signed-in person shows “Entrar como esta cuenta”. While that view is open, the header stays pinned and shows “Estás viendo la cuenta de {nombre}.” with “Volver a mi cuenta”. The same action is the first item in the account menu and in Más. Perfil and Acceso writes are refused while that banner is up, so a password save cannot replace the admin session.

On Cuentas, the create-account form sits above the list. On Roles y permisos, the role cards and the create-role form sit above the permission matrix. The matrix is editable with `roles.manage`.

Banners:

| `?error=` | Copy |
| --- | --- |
| `datos` | Revisa el correo y el rol. |
| `password` | La contraseña necesita entre 8 y 200 caracteres. |
| `duplicate` | Ese correo ya tiene cuenta. |
| `self` | No puedes desactivar tu propia cuenta. |
| `last` | Tiene que quedar al menos un super admin activo. |
| `rol` | Escribe un nombre de rol que todavía no exista. |
| `sistema` | Ese rol del sistema no se puede borrar ni desactivar. |
| `en_uso` | Ese rol todavía tiene cuentas. Desactívalo en lugar de borrarlo. |
| `permiso` | Super admin conserva la gestión de cuentas y de roles. |
| `impersonar` | No puedes entrar como otra cuenta. |
| `yo` | No puedes entrar como tu propia cuenta. |
| `inactiva` | Esa cuenta no está activa. |
| `ya` | Ya estás viendo otra cuenta. |
| `vista` | Mientras ves otra cuenta no puedes cambiar el acceso. |

Success: “Cuenta creada.”, “Rol actualizado.”, “Permisos guardados.”, or “Cuenta actualizada.” Empty role filter: “Nadie tiene este rol.”

### 6.4 Details

#### `/personas/{id}`

Permission `personas.read`. Breadcrumbs: Inicio / Personas / the person. A sticky summary stays above the tabs and can mark the role counts, an unknown role, and “Nombre incompleto”.

Tabs (`?tab=`):

| Tab | What it shows |
| --- | --- |
| Facturas | Linked facturas and the page gallery for each. Empty: “Sin facturas vinculadas”. |
| Identidad | Cédula, carnet, or other documents tied by `person_id`. |
| Autorizaciones | Book lines for this person, paged with `authPage`. |
| Médicos | Doctors and specialties read from this person’s reports, orders, and results. |
| Estudios | Lab, imaging, and other tests on this person’s facturas. Consulta is excluded. |
| Citas | Upcoming first, then past. |
| Red | Titulares and beneficiarios linked through shared facturas. |
| Archivos | Source packets linked by factura or by this person’s documents. |
| Historial | Latest provenance changes from ETL or review. |

Unknown id is a not-found page.

#### `/facturas/{id}`

Permission `facturas.read`. Breadcrumbs: Inicio / Facturas / invoice number. Description is account, month, year, and lote. `?file=` limits the page gallery to one source file.

Sections, in order: Resumen, Personas, Atenciones, Estudios, Autorizaciones, Archivos, Páginas. The pill nav appears only when more than one of those counts is positive and the sum of related counts is greater than 8. People, doctors, and authorizations link to their own detail routes. Pages link to `/documentos/{id}`.

#### `/documentos/{id}`

Permission `documentos.read`. Breadcrumbs include the factura when the page has one. Title is the document type. Description is the page index and invoice number. Previous and next pills walk sibling pages. The preview renders when upload status is `uploaded` and a blob path exists. Related people and the factura are links. A titular is used as the profile target when the page itself has no person.

#### `/medicos/{id}`

Permission `medicos.read`. A merged doctor redirects to `merged_into`. Eyebrow is the primary specialty’s area and name, or “Médico”. Badges: MPPS, or “Sin MPPS · por nombre”, plus an open-review count when any exist.

KPI cards (not links): atenciones, pacientes, facturas. Ficha fields: MPPS, colegio, RIF, título, first and last attention. Especialidades list source (Etiqueta, Sello, Revisión) and evidence count. Pacientes link `/personas/{id}`. Empty patients: “Sin pacientes vinculados”. Atenciones list below, capped by `MEDICO_ATENCION_LIMIT`.

#### `/autorizaciones/{id}`

Permission `autorizaciones.read`. A non-UUID id is not found. Breadcrumbs: Inicio / Autorizaciones / the heading (APS or clave). Description: which book, who it covers, which factura bills it, and each change.

Sections: Resumen, Paciente y titular, Ítems, Factura, Origen, Revisión, Historial. Vincular and Desvincular are shown when the actor has `revision.review`. Notices from `?aviso=`:

| Value | Copy |
| --- | --- |
| `missing` | La autorización o la factura ya no existe, o la línea no tenía factura. |
| `duplicate` | Esta línea es una copia; vincula la solicitud original. |
| `account_mismatch` | La factura es de otra aseguradora. Elige una factura de la misma aseguradora. |

Historial empty: “Sin cambios registrados”.

#### `/citas/{id}`

Permission `citas.read`. Title is the patient name. Description is the Spanish day, time range, and assignee. The status is a badge. The card shows place, exam, and “Ver persona”.

With `citas.manage` and a status of solicitada or confirmada, two cards appear. Estado: Confirmar (solicitada only), Cancelar, No asistió, and Marcar realizada. Realizada accepts an optional existing atención id and estudio id. Reasignar edits day, start, end, place, and assignee. Terminal statuses hide both cards.

Banners: “Cita reasignada.” or “Estado actualizado.” Errors: end before start, missing assignee, overlap (names the other time when `?hora=` is set), status no longer movable, missing estudio or atención, cita not found.

### 6.5 `/citas/nueva`

Permission `citas.read`. The form searches an existing named person by name or cédula. A ficha with no usable name stays out of that list. If the name is new, the ficha is created when the cita is saved. If the name already exists, the staff must pick the ficha or confirm a new patient (`?error=persona`). If the typed cédula belongs only to a ficha with no usable name, save stops with `?error=sin_nombre`. Confirm and move stay on `/citas/{id}` and need `citas.manage`.

Fields: patient search, day (`?dia=` from the desk, else the pending consult day, else today in Caracas), start `09:00`, end `09:30`, place (default consultorio), and assignee (a specialty plus a doctor, or a catalog service). “Guardar cita” returns to the day with `?ok=creada`. “Volver al día” links `/citas?dia=` for that same day.

## 7. Workflows

### 7.1 Find a person and open a factura

1. From any panel, open Buscar or press Ctrl/Cmd+K, then type at least two characters to find a person. The palette calls `/api/v1/personas` and opens `/personas/{id}`. Inicio still has its own person search form.
2. Or open Personas and set cédula, rol, cuenta, or a KPI card.
3. Open the row. The dossier starts on Facturas unless `?tab=` or a legacy hash says otherwise.
4. Open a factura in that tab. The factura page lists people, atenciones, estudios, autorizaciones, files, and pages.
5. A lector can complete this path. Revisión links inside the factura KPI are still gated: `/revision` sends a lector to `/forbidden`.

### 7.2 Open a document preview

1. Open Documentos, or a type/status deep link from ETL or Informe (`upload_status=failed`, `type=`).
2. Open a card. Sibling pills move across the packet.
3. The preview requests `/api/blob/{id}`. The proxy requires `documentos.read`.
4. From the page, open the factura or the person. The same preview also appears on an open revisión card when that case has a blob.

### 7.3 Work a revisión case

1. The role needs `revision.review`. A lector does not see Por confirmar in the sidebar or phone tabs.
2. Enter from Trabajo, from an ETL/Informe attention card, from “Revisión abierta” on Facturas, or from “Casos clínicos abiertos” on Médicos (`?tipo=medico`).
3. Filter by type and leave estado on Abiertos.
4. Read the effect sentence, the linked person, factura, or autorización, and the preview.
5. Aceptar or Rechazar. A patient-of-report case with no candidate has only Rechazar, plus the note to open the factura.
6. Accepted and rejected pills show the closed set. They do not offer the buttons again.

### 7.4 Book and move a cita

The full create path, including the public WhatsApp request that does not write a cita, is [create-appointment-flow.md](create-appointment-flow.md).

1. Citas is visible to every seeded role. `/citas/nueva` and “Nueva cita” require `citas.read`, so a lector can save a cita. Confirm, cancel, no-show, done, and reassign require `citas.manage`.
2. Staff open `/citas/nueva`, search the patient, set day, hours, place, and either a doctor or a service, then save.
3. The day list defaults to clock order. Por médico groups by assignee. Search (`?q=`) filters the loaded window. The row opens the cita. Studies waiting to be booked sit in Por agendar; treatments sit in Tratamientos. Inicio attention links unconfirmed citas of today and studies waiting to be booked.
4. From solicitada: Confirmar, Cancelar, No asistió, or Marcar realizada. From confirmada: the same without Confirmar. Realizada, cancelada, and no asistió stop accepting moves.
5. Reassign is available only while the cita is solicitada or confirmada. An overlap names the conflicting time and does not save.

### 7.5 Grant or change a role

1. Acceso is visible only with `users.manage`. It appears under Administración on the desktop rail and in the Más sheet, and also in the desktop account menu.
2. Filter by role card or leave Todas.
3. Create an account (email, role, password of 8–200 characters) or open an account and change name, role, password, or active.
4. Editing the matrix, or creating and retiring a custom role, also needs `roles.manage`. The three system roles stay. Super admin keeps account and role management even if the matrix is edited.
5. A lector or revisor who types `/usuarios` lands on `/forbidden`.

## 8. Observed friction

These are what the source does today. They are not a redesign.

- The logo, a signed-in visit to `/sign-in`, and “Volver al inicio” open `/inicio`. `/` is the public home. `landingPath()` is unused by those entry points.
- ETL, Negocio, and Informe are in the sidebar Reportes group and again in the dashboard switcher.
- A search shorter than two characters is ignored. The field still accepts the character. The server query becomes empty.
- A lector opens Citas, sees Nueva cita, and can save. The status and reassign cards stay hidden without `citas.manage`.
- Informe’s “Facturas sin titular” opens `/facturas` with no titular filter. The ETL card for the same sentence opens `/facturas?has_titular=0`. Informe’s “Personas con contacto incompleto” opens `/personas` with no contact filter. The Personas screen can express that filter as `has_contact_gap=1`.
- The factura section pills appear only after the related counts sum to more than 8. A short factura still has the sections, without the pill row.
- Public deep links such as `/servicios` still 404 on a fresh Netlify load. That behavior stays in the public standards. The reader is a different host and does not share it.

## 9. What must stay true

- A screen calls `requirePermission` (or the proxy gate) before it reads data. A new route needs a matching gate in `READER_GATES`.
- List filters live in the URL and go through the existing list helpers. Search stays at least two characters.
- Visitor appointment and contact fields are not collected here. They stay on the public site and leave only through WhatsApp.
- Document bytes go through `/api/blob/{documentId}` after `documentos.read`.
- Logs do not include passwords, session tokens, cédulas, patient names, phones, or emails. Error copy on the reader already says so.
- Shared chrome stays `PageHeader`, `KpiCard`, `ListFilterBar`, `Pagination`, `EmptyState`, `EntityRow`, and `DashboardHeader` before a new variant.
