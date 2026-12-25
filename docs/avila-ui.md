# Ávila GPS UI index

Two interfaces share the brand. They do not share data paths.

| Surface | Who | Inventory | Code |
| --- | --- | --- | --- |
| Public site | Visitors | [gpsavila-com-inventory/](gpsavila-com-inventory/README.md) (live, 25 December 2026); [avila-gps-ui-display-standards.md](../avila-gps-ui-display-standards.md) (November 2026 preview) | [`marketing/`](../marketing/) |
| Staff reader | Signed-in staff | [avila-reader-ui.md](avila-reader-ui.md) | [`web/`](../web/) |

The public routes in `marketing/src/App.tsx` still match that standards file: `/`, `/nosotros`, `/servicios`, `/equipo-medico`, `/contacto`, and a client catch-all back to `/`. The live host [https://gpsavila.com/](https://gpsavila.com/) is inventoried in [gpsavila-com-inventory/](gpsavila-com-inventory/README.md). On 25 December 2026 that host still 404s a cold load of the inner paths, and its catch-all renders the home screen.

Visitor name, phone, cédula, email, date, and message stay in the public form until submit, then leave only through `https://wa.me/584121716058`. The reader does not collect those fields for WhatsApp. Staff records come from Neon after a signed-in session.

Schema and load live in [avila-etl-architecture.md](avila-etl-architecture.md). This index does not repeat them.
