# gpsavila.com inventory

Observed on [https://gpsavila.com/](https://gpsavila.com/) on 25 December 2026. This folder is the dated record of the live public site: pages, assets, functionalities, style, tech, catalogs, visitor data, and the gaps against the rest of the repo.

The live host is a Spanish React SPA on Netlify. It is not the local rebuild in [`marketing/`](../../marketing/). The November 2026 display standards in [`avila-gps-ui-display-standards.md`](../../avila-gps-ui-display-standards.md) describe an earlier preview. Use this folder when the question is “what does production show today?”

Public doctor names, clinic names, partner names, and the published contact record belong here. Patient identity, staff cédulas, passwords, and connection strings do not.

## How to read this set

| File | Contents |
| --- | --- |
| [01-site-overview.md](01-site-overview.md) | What the site is, host, SPA behavior, shared chrome, relation to the reader |
| [02-pages.md](02-pages.md) | Every route, section order, headings, CTAs, 404 vs client route |
| [03-assets.md](03-assets.md) | Local files, fonts, Unsplash photos, missing crawl files |
| [04-functionalities.md](04-functionalities.md) | Splash, notice, forms, carousel, directory, map, WhatsApp |
| [05-style-guidance.md](05-style-guidance.md) | Tokens, type, radius, glass, motion, display models |
| [06-tech-stack.md](06-tech-stack.md) | Bundle, headers, SEO meta, third parties |
| [07-content-catalogs.md](07-content-catalogs.md) | Services, partners, 48 specialists, allied clinics, contact, documents |
| [08-visitor-data.md](08-visitor-data.md) | Appointment and contact fields, WhatsApp templates, storage |
| [09-gaps-and-drift.md](09-gaps-and-drift.md) | Production vs November standards vs local `marketing/` |
| [10-findings-and-next-steps.md](10-findings-and-next-steps.md) | Prioritized issues and the order of later work |
| [11-ui-ux-spec.md](11-ui-ux-spec.md) | Implementation-ready UI/UX spec for every public view |

## Sources used on 25 December 2026

- Live HTML of `/` and HTTP headers for `/`, `www`, `http`, inner paths, and assets.
- Production bundle `/assets/index-fkUSMRVU.js` (514072 bytes) and `/assets/index-DNV_qHMV.css` (71905 bytes). Source maps return 404. The bundle is the source of truth for catalogs and copy.
- In-app walk from `/`: splash, notice modal, each nav route, directory empty search, appointment modal open, contact form labels, map iframe, WhatsApp links. Forms were not submitted.
- Comparison against [`avila-gps-ui-display-standards.md`](../../avila-gps-ui-display-standards.md), [`docs/avila-ui.md`](../avila-ui.md), and [`marketing/`](../../marketing/).

## Related documents

| File | Use it for |
| --- | --- |
| [../avila-ui.md](../avila-ui.md) | Index of the public site and the staff reader |
| [../../avila-gps-ui-display-standards.md](../../avila-gps-ui-display-standards.md) | November 2026 display models and brand rules |
| [../../marketing/README.md](../../marketing/README.md) | Local public-site rebuild |

This inventory does not change the live site, Netlify, or `marketing/`.
