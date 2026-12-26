# Ávila GPS UI index

Two interfaces share the brand. They do not share data paths.

| Surface | Who | Inventory | Code |
| --- | --- | --- | --- |
| Public site | Visitors | [gpsavila-com-inventory/](gpsavila-com-inventory/README.md) (live Netlify host, 25 December 2026); [avila-gps-ui-display-standards.md](../avila-gps-ui-display-standards.md) (November 2026 preview) | [`web/src/app/(public)/`](../web/src/app/(public)/) |
| Staff reader | Signed-in staff | [avila-reader-ui.md](avila-reader-ui.md) | [`web/`](../web/) |

The public routes in the Next.js app are `/`, `/nosotros`, `/servicios`, `/equipo-medico`, and `/contacto`. How those routes, chrome, catalogs, and WhatsApp forms fit together is [public-site-structure.md](public-site-structure.md). Staff home is `/inicio`. The live host [https://gpsavila.com/](https://gpsavila.com/) stays on Netlify until an ops cutover; that dated inventory remains the production record of the Netlify host. [`marketing/`](../marketing/) stays in the repo and is not the source of truth.

Public catalogs and page copy come from the published snapshot in `avila.public_site`. Staff with `contenido.manage` edit the draft at `/contenido`, preview it at `/contenido/vista-previa`, and publish when visitors should see the change. [`web/src/lib/public-content.ts`](../web/src/lib/public-content.ts) is the seed and the fallback if that row is missing. Photos stay as they are.

Visitor name, phone, cédula, email, date, and message stay in the public form until submit, then leave only through `https://wa.me/584121716058`. The reader does not collect those fields for WhatsApp. Staff records come from Neon after a signed-in session. Staff CMS writes public marketing content only.

Public chrome also links the three portals on the same host: staff `/sign-in`, patients `/portal/entrar`, and doctors `/medico/entrar`.

Schema and load live in [avila-etl-architecture.md](avila-etl-architecture.md). The whole-product walkthrough is [avila-app-flow.md](avila-app-flow.md). The desk journey for the Secretaría role is [secretaria-user-journey.md](secretaria-user-journey.md). This index does not repeat them.
