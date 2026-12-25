# Visitor data

Observed on [https://gpsavila.com/](https://gpsavila.com/) on 25 December 2026. Forms were opened and labels were read. They were not submitted.

Two forms collect visitor fields. Both keep values in component state. Submit calls `preventDefault` and opens WhatsApp. The page does not post to an API. A live check found no `localStorage` or `sessionStorage` keys.

The only outbound channel for name, phone, cédula, email, date, and message is `https://wa.me/584121716058`.

## Appointment modal

Title: Solicitud de Atención Médica.

| Field | Control | Required | Notes |
| --- | --- | --- | --- |
| Servicio Requerido | select | yes | Ten options in the catalogs file |
| Modalidad de Atención | two buttons | chosen in state, default home | “En el Hogar” or “En Consultorio” |
| Nombre del Paciente | text | yes | Placeholder “Nombre y Apellido” |
| Teléfono (WhatsApp) | tel | yes | Placeholder `0412-0000000` |
| Cédula de Identidad | text | no | Placeholder `V-12.345.678` |
| Fecha Preferida | date | no | |
| Especialista de preferencia (Opcional) | select | no | Default “-- Triaje por Ávila GPS --”, then all 48 names with specialty |

WhatsApp body, empty optional lines dropped:

```text
🩺 *SOLICITUD DE ATENCIÓN MÉDICA - ÁVILA GPS*
----------------------------------------
👤 *Paciente:* {name or No indicado}
📞 *Teléfono:* {phone or No indicado}
🪪 *Cédula:* {cedula}
🏥 *Servicio:* {service title}
👨‍⚕️ *Especialista:* {specialist}
📍 *Modalidad:* Atención en el Hogar | Consulta en nuestras instalaciones
📅 *Fecha sugerida:* {date}
----------------------------------------
Por favor, confirmar disponibilidad y atención.
```

The success panel repeats the name and phone already typed. It also shows the chosen service, doctor if any, and modality.

Phone and cédula have placeholders and no `pattern`. There is no field-level error banner.

## Contact form

| Field | Control | Required | Notes |
| --- | --- | --- | --- |
| Nombre y Apellido | text | yes | |
| Teléfono de Contacto | tel | yes | Placeholder `0412-1234567` |
| Correo Electrónico | email | no | Placeholder `ejemplo@correo.com` |
| Tipo de Requerimiento | select | no | Six options; default stored value `Consulta General` |
| Mensaje o Consulta | textarea, 4 rows | yes | Placeholder “Escribe tu consulta o requerimiento específico...” |

WhatsApp body on submit:

```text
📩 *CONSULTA WEB - ÁVILA GPS*
----------------------------------------
👤 *Nombre:* {name}
📞 *Teléfono:* {phone}
✉️ *Correo:* {email}
🏥 *Requerimiento:* {type}
💬 *Mensaje:* {message}
----------------------------------------
Enviado desde el formulario de contacto web.
```

The email line is omitted when the field is empty.

After submit the form is replaced by: ¡Mensaje Enviado con Éxito! Gracias, {nombre}. Hemos recibido tu mensaje. Nos comunicaremos contigo al {teléfono} en la brevedad posible.

The thank-you fallback link rebuilds a shorter WhatsApp text that omits email and the “Enviado desde…” line:

```text
📩 *CONSULTA WEB - ÁVILA GPS*
👤 *Nombre:* {name}
📞 *Teléfono:* {phone}
🏥 *Requerimiento:* {type}
💬 *Mensaje:* {message}
```

## WhatsApp open behavior

Both submits use:

```javascript
window.open(url, "_blank", "noopener,noreferrer")
```

The FAB and the thank-you fallback use an `<a>` with `target="_blank"` and `rel="noopener noreferrer"`.

If the browser blocks the popup, the contact form still shows the thank-you. The fallback link is the recovery path. There is no message that says the popup was blocked.

## Other channels that do not carry form fields

| Control | Destination |
| --- | --- |
| Header phone | `tel:0412-1716058` |
| FAB | WhatsApp with a generic information request, no visitor fields |
| WhatsApp Directo | `https://wa.me/584121716058` with no text |
| Email | `mailto:gpsavila2@gmail.com` |
| Instagram | `https://instagram.com/gpsavila.ve` |

## What must stay true

- Name, phone, cédula, email, date, and message stay in component state.
- The only outbound channel for those fields is the WhatsApp handoff to 584121716058.
- Do not write them to storage, send them to another API, or print them in logs.
- Appointment requires service, patient name, and phone. Cédula, date, and specialist stay optional. Modality is “En el Hogar” or “En Consultorio”.
- Contact requires name, phone, and message. Email and requirement type stay optional.
- The document accordion lists papers the patient brings. It is not an upload.
- Submit calls `preventDefault`, then opens WhatsApp. The contact form then shows the thank-you that includes the name and phone already on screen.
