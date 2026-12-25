# Findings and next steps

This file is the surgical list that follows the 25 December 2026 inventory of [https://gpsavila.com/](https://gpsavila.com/). It records issues and the order of later work. This documentation change does not edit the live site, Netlify, or `marketing/`.

Work one case at a time. Confirm the live behavior, change the smallest surface that owns it, then re-check that case and the neighboring routes.

## P0 — host and trust

### 1. Inner URLs 404 on a cold load

A visitor who opens `/servicios`, `/nosotros`, `/equipo-medico`, or `/contacto` from a bookmark, a search result, or a shared link gets the Netlify English 404. The client route exists only after `/` has loaded.

[`marketing/netlify.toml`](../../marketing/netlify.toml) already contains:

```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Production is not serving that rewrite. The later fix is a host change: publish the SPA rewrite on the Netlify site that owns `gpsavila.com`, then cold-load each of the four inner paths and confirm the Spanish chrome appears.

Do not treat a successful in-app click as proof that the host is fixed.

### 2. Incident notice still opens on every visit

After splash, production shows:

> El día de hoy 20/12/2026 fuimos victimas de una vulnerabilidad informatica, por lo que cualquier mensaje que se pudo ver en gpsavila.com el día de hoy fue diseñado por piratas informaticos.

The notice is dated 20/12/2026 and still appears on 25/12/2026. Dismiss lives in memory, so every reload shows it again.

The later fix is a content decision: keep, rewrite, or remove the notice, and decide whether dismiss should survive the session. Record the chosen copy in this inventory after the change.

## P1 — discoverability, copy, assets, headers

### 3. Crawl files and share tags

- `/robots.txt` 404
- `/sitemap.xml` 404
- `og:image` is `/logo.png`
- No canonical URL, no JSON-LD
- Document title stays the home title on every route
- Footer year is still 2025

Later work: add robots and a sitemap of the five public routes, give each route its own title after the host rewrite exists, and set a share image that is not only the logo.

### 4. Telemedicine and hours copy

Production uses both 12 h/7 and 24/7 for telemedicine, and “asistencia médica las 24 horas” on home consultations while the sede is open weekdays 7:00 to 17:00. Pick one published hour claim per service, then edit every string in [09-gaps-and-drift.md](09-gaps-and-drift.md) that still carries the other figure.

### 5. Specialist count

Nosotros publishes 45+. The directory lists 48. Label 45+ as a published figure, or change the published figure to the live length. Do not leave both numbers unlabeled.

### 6. Form recovery

Phone and cédula are not format-checked. A blocked popup still shows the contact thank-you. Later work: add a Venezuelan mobile check, keep cédula optional, and tell the visitor when WhatsApp did not open. Keep the WhatsApp-only rule.

### 7. Assets

- `/hero-bg-base.png` is 1.5 MB
- Doctor portraits are reused Unsplash stock
- Caveat is loaded and unused
- `/favicon.ico` 404s; the HTML already points at `/favicon.png`

Later work: compress the hero, replace stock portraits when clinic photos exist, and drop the unused Caveat request.

### 8. Security headers

The HTML response sends HSTS and no CSP, frame, content-type, or referrer policy. The contact page embeds Google Maps and the forms open WhatsApp. Later work: add a CSP that allows the current third parties, plus frame and referrer headers, without breaking the map or the WhatsApp handoff.

### 9. Partner carousel empty state

Current catalogs always leave Aseguradoras and Empresas with matches. The filter still has no empty sentence if a later catalog edit produces zero rows. Add the empty sentence before that catalog change.

## P2 — repo drift

### 10. Local rebuild is not production

[`marketing/`](../../marketing/) has placeholder doctors, no hero photos, no incident notice, shorter copy, and a sessionStorage splash flag. It also has useful later fixes: phone checks, popup warning, partner empty state, SPA rewrite file, reduced-motion CSS.

Do not deploy the rebuild over `gpsavila.com` until the 48 live specialists, photos, and production copy are restored. Bring the rebuild’s host rewrite and form recovery forward as separate, reviewed changes.

### 11. Existing docs that no longer match production

- [`avila-gps-ui-display-standards.md`](../../avila-gps-ui-display-standards.md) is the November preview inventory.
- [`marketing/README.md`](../../marketing/README.md) says the Netlify rewrite lets deep links work. Production still 404s those paths.

After the host rewrite is live, update the standards file to match production. Until then, this folder is the dated production record.

## Suggested order

1. Confirm who controls the Netlify site for `gpsavila.com`.
2. Publish the SPA rewrite and cold-load the four inner paths.
3. Decide the fate of the 20/12/2026 notice.
4. Align telemedicine hours and the 45+ / 48 labels.
5. Add robots, sitemap, and per-route titles.
6. Add form recovery without leaving WhatsApp.
7. Compress the hero and drop unused Caveat.
8. Add security headers that still allow Maps, Fonts, Unsplash, and WhatsApp.
9. Reconcile `marketing/` with the live catalogs before any production deploy of the rebuild.
10. Refresh the November standards so they match production.

Each step is done when the live check for that case passes and the neighboring routes still open.
