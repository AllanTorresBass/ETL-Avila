# Assets

Observed on [https://gpsavila.com/](https://gpsavila.com/) on 25 December 2026. Byte sizes are the live `Content-Length` values. Pixel sizes were read from the downloaded files.

## Local files on the host

| Path | Status | Bytes | Pixels | Role |
| --- | --- | --- | --- | --- |
| `/logo.png` | 200 image/png | 60647 | 578×215 RGBA | Header, splash, footer, notice, OG image |
| `/favicon.png` | 200 image/png | 20696 | 192×192 RGBA | `rel=icon`, shortcut icon, apple-touch-icon |
| `/hero-bg-base.png` | 200 image/png | 1537672 | 1280×615 RGB | Home hero background |
| `/doctor-transparent.png` | 200 image/png | 494195 | 533×800 RGBA | Home hero cut-out |
| `/assets/index-fkUSMRVU.js` | 200 | 514072 | | Application bundle |
| `/assets/index-DNV_qHMV.css` | 200 | 71905 | | Compiled stylesheet |
| `/index.html` | 200 | 1766 | | SPA shell |

`/favicon.ico` returns 404. The HTML points at `/favicon.png`.

## Fonts

Loaded from Google Fonts:

```text
https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Montserrat:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&display=swap
```

The body class is `font-['Montserrat',sans-serif]`. The stylesheet defines `.font-script{font-family:Caveat,cursive}`. The production bundle does not apply `font-script` or the string `Caveat`. Caveat is downloaded and unused.

## Unsplash photos

Twenty-three unique Unsplash photo ids are compiled into the bundle. Query strings use `auto=format&fit=crop` with `w=400` for directory portraits, `w=800` for most service and about images, and larger widths on a few home photos.

| Photo id | Used for |
| --- | --- |
| `photo-1519494026892-80bbd2d6fd0d` | Nosotros clinic image; also requested at w=1200 and w=1600 |
| `photo-1559757175-5700dde675bc` | Cardiology unit row |
| `photo-1516549655169-df83a0774514` | Radiology unit row |
| `photo-1576091160399-112ba8d25d1d` | Occupational medicine row; reused on several doctor cards |
| `photo-1582719471384-894fbb16e074` | Clinical laboratory row |
| `photo-1505751172876-fa1923c5c528` | Primary assistance row |
| `photo-1584515979956-d9f6e5d09982` | COVID protocol row |
| `photo-1576091160550-2173dba999ef` | Telemedicine row |
| `photo-1579154204601-01588f351e67` | Home sample collection row |
| `photo-1581594693702-fbdc51b2763b` | Home consultations row |
| `photo-1551076805-e1869033e561` | Elective surgeries row |
| `photo-1594824813571-24a69832266a` | Several doctor cards |
| `photo-1622253692010-333f2da6031d` | Several doctor cards |
| `photo-1559839734-2b71ea197ec2` | Several doctor cards |
| `photo-1651008376811-b90baee60c1f` | Several doctor cards |
| `photo-1527613426441-4da17471b66d` | Several doctor cards |
| `photo-1582750433449-648ed127bb54` | Several doctor cards |
| `photo-1614608682850-e04149611416` | Doctor card |
| `photo-1551836022-d5d88e9218df` | Doctor card |
| `photo-1537368910025-700350fe46c7` | Several doctor cards |
| `photo-1612349317150-e413f6a5b16d` | Several doctor cards |
| `photo-1606811841689-23dfddce3e95` | Grupo Odontológico Torres (GOT) |
| `photo-1584982751601-97dcc096659c` | Additional compiled photo, w=1000 |

Doctor portraits are stock images. The same photo is reused across several specialists. They are not clinic portraits of the named person.

The per-doctor photo URL is in [07-content-catalogs.md](07-content-catalogs.md).

## Third-party embeds and outbound links

| Resource | URL |
| --- | --- |
| Google Maps embed | `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3936.568128389658!2d-70.61394132415174!3d9.318464990754898!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8e63283289ba10ed%3A0xb35a75bd839df451!2sC.C.%20Las%20Acacias!5e0!3m2!1ses!2sve!4v1700000000000!5m2!1ses!2sve` |
| WhatsApp | `https://wa.me/584121716058` |
| Instagram | `https://instagram.com/gpsavila.ve` |
| Email | `mailto:gpsavila2@gmail.com` |
| Phone | `tel:0412-1716058` |

## Missing crawl and debug files

| Path | Status |
| --- | --- |
| `/robots.txt` | 404 |
| `/sitemap.xml` | 404 |
| `/assets/index-fkUSMRVU.js.map` | 404 |
| `/assets/index-DNV_qHMV.css.map` | 404 |
| `/manifest.webmanifest` | 404 |
| `/og-image.png` | 404 |

Open Graph uses `/logo.png` as `og:image`. There is no dedicated share image.
