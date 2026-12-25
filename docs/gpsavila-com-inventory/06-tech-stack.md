# Tech stack

Observed on [https://gpsavila.com/](https://gpsavila.com/) on 25 December 2026.

## Runtime

Production is a static Vite build of a React SPA, served by Netlify.

| Layer | Evidence |
| --- | --- |
| UI | React, client root `#root` |
| Routing | React Router, `BrowserRouter`-style client routes |
| Motion | Framer Motion (`framerAppearId`, spring modals, `whileInView`) |
| Icons | Lucide (`lucide` class names on SVG) |
| CSS | Tailwind utility classes plus the compiled file `/assets/index-DNV_qHMV.css` |
| Celebration | Confetti helper called on both form submits (`particleCount` 90 and 70) |
| Language | `html lang="es"`, `class="scroll-smooth"` |

The HTML loads one module script and one stylesheet. There is no server render of page content. A crawler that does not run JavaScript sees the meta tags and an empty root.

The local rebuild in [`marketing/package.json`](../../marketing/package.json) lists React 19, React Router 7, Framer Motion, Lucide, canvas-confetti, Vite, and Tailwind 4. Production hashes differ from that tree. Treat the live bundle as the production stack, and the local package file as the rebuild stack.

## Bundles

| File | Bytes |
| --- | --- |
| `/assets/index-fkUSMRVU.js` | 514072 |
| `/assets/index-DNV_qHMV.css` | 71905 |
| `/index.html` | 1766 |

Source maps for both hashed files return 404.

## HTML head

```html
<title>ÁVILA GPS - Gestión Profesional de Salud | Atención Médica Integral</title>
<meta name="description" content="Ávila GPS (Gestión Profesional de Salud C.A.) ofrece atención médica integral, telemedicina 24/7, consultas en el hogar, laboratorio a domicilio y cirugías electivas en Trujillo y toda Venezuela." />
<meta property="og:title" content="ÁVILA GPS - Gestión Profesional de Salud" />
<meta property="og:description" content="Servicios médicos de calidad con enfoque humano, profesional y cercano. Tu salud en buenas manos." />
<meta property="og:type" content="website" />
<meta property="og:image" content="/logo.png" />
<meta name="twitter:card" content="summary_large_image" />
```

The meta description says telemedicina 24/7. Several on-page service strings say 12 h/7.

There is no canonical link, no `og:url`, no JSON-LD, and no `hreflang`. The title does not change per route.

## HTTP

| Check | Result |
| --- | --- |
| HTTPS | Yes. HTTP and `www` redirect to `https://gpsavila.com/` |
| HSTS | `max-age=31536000` |
| CSP | Absent |
| Frame options | Absent |
| Content-type sniffing header | Absent |
| Referrer policy | Absent |
| Cache | HTML and assets `max-age=0, must-revalidate` |
| Compression | `vary: Accept-Encoding` |

## Third parties

| Party | Role |
| --- | --- |
| Google Fonts | Montserrat and Caveat |
| Unsplash | Service, about, and directory photos |
| Google Maps | Contact iframe |
| WhatsApp | Appointment, contact, FAB, and direct links |
| Instagram | Footer and contact |
| Netlify | Host and edge cache |

No analytics or tag-manager snippet is present in the HTML shell.

## Client data path

```mermaid
flowchart TD
  html[index.html shell]
  js[index-fkUSMRVU.js]
  catalogs[In-bundle catalogs]
  ui[Five client routes]
  wa[wa.me/584121716058]
  html --> js
  js --> catalogs
  catalogs --> ui
  ui --> wa
```

Visitor fields stay in component state. Submit opens WhatsApp. The live bundle contains no `localStorage` or `sessionStorage` calls. A browser check after load found no keys in either store.

## Host gap

The client router owns `/nosotros`, `/servicios`, `/equipo-medico`, and `/contacto`. Netlify currently answers those paths with 404 unless the visitor already loaded `/`. The rewrite that would fix this is already written in [`marketing/netlify.toml`](../../marketing/netlify.toml) and is not active on the production host.
