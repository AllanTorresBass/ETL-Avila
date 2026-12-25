# Style guidance

Observed in the live HTML, the production stylesheet `/assets/index-DNV_qHMV.css`, and the running pages on 25 December 2026. These are the tokens production actually uses. Brand rules for new work stay in [`avila-gps-ui-display-standards.md`](../../avila-gps-ui-display-standards.md) and `.cursor/rules/`.

## Color

| Role | Hex | Where it appears |
| --- | --- | --- |
| Ink and hero | `#0A2A6B` | Body text, hero background |
| Deep navy | `#0A1F4D` | Footer, splash, modal overlays |
| Link blue | `#033CA0` | Links, active chips, icon tint |
| Sky | `#5BB2F5` | Highlights, scrollbar thumb, icon accent |
| Action green | `#6CC24A` | Primary actions, selection, active carousel dot, ECG stroke |
| Green deep | `#0F7A33` | End of the primary button gradient |
| Hover green | `#78D154` to `#128A3A` | Primary button hover |
| Page | `#F4F8FC` | Page background |
| Card | `#FFFFFF` | Cards, modal, inputs |
| Scroll track | `#EBF4FC` | Scrollbar track |

Body classes on first paint: `bg-[#F4F8FC] text-[#0A2A6B] font-['Montserrat',sans-serif] selection:bg-[#6CC24A] selection:text-white antialiased overflow-x-hidden`.

## Type

Body is Montserrat. Google Fonts loads Montserrat 300, 400, 500, 600 and italics 300, 400, 500, plus Caveat 500 and 700.

| Use | Live treatment |
| --- | --- |
| Body | Montserrat, antialiased |
| Hero | `text-4xl sm:text-6xl lg:text-7xl`, light weight, green accent on the last phrase |
| Section titles | Often `text-3xl sm:text-4xl`, `font-light`, green accent on the second line |
| Card titles | `text-sm` or larger, medium or normal |
| Labels and chips | `text-xs` |
| Script class | `.font-script` exists and is unused |

Do not set Caveat as a body font. Production already keeps body text on Montserrat.

## Shape

| Radius | Use on production |
| --- | --- |
| `rounded-full` | Header pill, buttons, filter chips, carousel dots, WhatsApp control, icon circles, search field |
| `rounded-3xl` | Cards, modal panels, notice panel, closing bands |
| `rounded-2xl` | Partner tiles, hero chip well, accordion groups, map inner frame, notice icon well |
| `rounded-xl` | Text inputs, selects, textareas, modality toggles |

## Surface

Glass header: idle `bg-white/55 backdrop-blur-md border-white/70`; scrolled `bg-white/90 backdrop-blur-xl`. Soft blue shadow.

Named utilities in the stylesheet:

- `.glass-nav`: blur 20px, background `#ffffff73`, white border, blue shadow.
- `.glass-hero-pill`: blur 12px, background `#fff3`.
- `.glass-card-hero`: blur 16px, background `#ffffff40`.
- `.btn-green-gradient`: white label, `linear-gradient(135deg, #6cc24a 0%, #0f7a33 100%)`, shadow `0 8px 20px -4px #6cc24a66`. Hover lightens the gradient, moves up 2px, deepens the shadow. Transition 0.3s.
- `.text-accent-green` / `.bg-accent-green`: `#6cc24a`.

Inputs: `rounded-xl`, `border-slate-200`, `text-xs`, focus `ring-2 ring-[#6CC24A]`.

Scrollbar: 8px, track `#EBF4FC`, thumb `#5BB2F5`, thumb hover `#033CA0`, fully rounded.

## Motion

| Moment | Behavior |
| --- | --- |
| Splash | 2200 ms hold, 0.8 s fade, ease `[0.76, 0, 0.24, 1]` |
| Splash mark | ECG stroke, `animate-ecg`, 2.5 s loop |
| Notice and appointment modal | Spring in from scale 0.92 and 20px down |
| Cards | Fade and rise on view; hover lift on several grids |
| WhatsApp control | Scale-in; ping ring |
| Carousel | Auto-advance 4500 ms |
| Page change | Instant scroll to top, or smooth hash scroll after 100 ms |
| Confetti | Appointment 90 particles; contact 70 particles. Colors `#6CC24A`, `#0F7A33`, `#5BB2F5`, `#033CA0` |

The production stylesheet has no `prefers-reduced-motion` block. Framer Motion still reads the media query internally. Confetti is not gated on reduced motion in the submit handlers.

## Layout

- Content width is typically `max-w-6xl`. Page padding `px-4 sm:px-6`.
- Header nav is `hidden md:flex`. The drawer is the small-screen nav.
- Breakpoints in use include `sm`, `md`, `lg`, and `xl` (directory grid).
- Hero is `min-h-[92vh]` / `lg:min-h-screen`.

## Display models on the live site

People, partners, services, and stats render as cards, chips, or a carousel. Production does not use an HTML table, pagination of the directory, or column sort.

| Model | Where |
| --- | --- |
| Splash | First paint |
| Notice modal | After splash |
| Glass header and drawer | Every route |
| Photo hero with chips | `/` |
| Unit cards and icon grid | `/` |
| Proof row | `/` |
| Gradient band | `/` and `/nosotros` stats |
| Partner carousel | `/` |
| Long service rows | `/servicios` |
| Partner groups | `/servicios` |
| Doctor directory | `/equipo-medico` |
| Allied-institution cards | `/nosotros` |
| Contact split, map, accordion | `/contacto` |
| Footer and WhatsApp control | Every route |
| Appointment modal | Any route that offers a request |

## Guidance for a later screen

- Keep Montserrat for text the visitor reads.
- Keep navy, sky, and the green gradient for the primary action.
- Keep pills for actions and filters, 24px cards, 16px tiles, 12px inputs.
- Keep the glass header over photography.
- Label a published figure such as 45+ separately from the directory length of 48.
- Match the telemedicine hours of the screen being edited. Production currently uses both 12 h/7 and 24/7.
