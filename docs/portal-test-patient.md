# Portal test patient

Recorded 12 December 2026 from the live Neon database. This file is the one testing exception in `docs/`: every other document in this folder stays free of patient names, cédulas, phones, and invoice numbers.

**Anayrely Andreina Piña Marquez, cédula V-19.610.384, is the designated patient for app testing.** Use her whenever a flow needs a real person who can sign in to `/portal` and who already has invoices, documents, and family on file. Do not invent a second test cédula, and do not replace her with a fixture row.

The database stores the cédula as digits only. The portal login is the letter printed on the card plus those digits.

| What the tester types | Value |
| --- | --- |
| Usuario | `v19610384` |
| Contraseña | `v19610384` |
| Stored identity | type `cedula`, number `19610384` |
| Portal | https://etl-avila.vercel.app/portal/entrar and http://localhost:3000/portal/entrar |

Until she sets her own password, the same string is both the user and the password. The portal then shows the banner “Estás entrando con tu cédula como contraseña”.

## Why this patient

She is a real persona already loaded by the ETL, not a row created for the test. That makes her the check that a stored cédula can open the client portal:

- The card prints a V. The person row does not. Login must accept `v19610384`, `V-19.610.384`, and the bare digits `19610384`, and they must all resolve to the same account.
- Her account was opened by the first successful sign-in on 12 December 2026. `created_by` is null, so staff did not press “Crear acceso” first.
- She has three invoices, thirteen uploaded scans, and two people on the Familia tab. Citas, Estudios, and Autorizaciones are empty, so the same session covers both filled sections and empty states.
- Every portal document is an image (`image/jpeg` or `image/png`). Vista previa and Ver should show the zoom bar (Alejar, percent, Acercar, Ajustar), not the frame fallback.

## Identity on file

Persona id `b8a7e1e2-bacb-4a22-8151-5e2ee3f44782`. Staff open it at `/personas/b8a7e1e2-bacb-4a22-8151-5e2ee3f44782`.

| Field | Stored value |
| --- | --- |
| Full name | ANAYRELY ANDREINA PIÑA MARQUEZ |
| Identity | `cedula` / `19610384` |
| Birth date | 1992-03-13 |
| Phone | 04247153414 |
| Address | empty (`contact_gap.address` is `unparsed`) |
| Phone gap | `filled` |
| Birth-date gap | `filled` |

Staff notes on the persona, kept because they explain fields a tester may see on the dossier:

- Estado civil: Soltera.
- Cédula issued 2022-08-22, expires 08/2032.
- Carnet INSOPESCA: Bachiller Contratado, Subgerencia Trujillo.
- Extra handwritten phone on a collage: 0414-0819388.
- Birth date 1992-03-13 comes from the plastic cédula. An earlier 1992-03-03 was a misread and must not be “corrected” back.

The portal hero uses the given name (“Hola, Anayrely”) and the full name under it. It shows the phone. It does not show an address.

## Portal account

One row in `avila.client_account`. There must stay exactly one.

| Field | Value |
| --- | --- |
| Account id | `0d104607-27d2-45e8-95fe-03d7d5b6cdec` |
| Login | `v19610384` |
| Active | yes |
| Password set | yes |
| Password still the initial cédula | yes (`password_changed_at` is null) |
| Activated | 2026-12-12 03:43:37 UTC |
| Created by staff | no (`created_by` is null) |
| Last login observed | 2026-12-12 03:54:41 UTC |

Sign-in rules testers rely on:

1. Type `v19610384` in both fields. That is the pair this account was opened with.
2. While the password is still the initial cédula, `19610384` and a dotted form such as `V-19.610.384` also match. After someone changes the password, only the new password works, and the banner disappears.
3. A wrong password does not create another account and does not change this one.
4. More than five failures for this login inside fifteen minutes, or more than thirty from one IP, lock the form for that window. Wait, or clear the `avila.login_attempt` row whose key is `c:v19610384`. Do not turn the account inactive to “reset” a lockout.
5. An inactive account stays closed. Sign-in will not reopen it. If a test deactivates her, set `active` back to true before the next person tries to log in.
6. This patient can no longer prove first-time account creation, because the account already exists. Use another stored cédula with no `client_account` row for that case.

The client cookie is `avila_client`. A staff cookie does not open `/portal`.

## What each portal tab shows

Counts below are what `/portal` rendered on 12 December 2026. Re-check them if the ETL reloads her packet.

| Tab | Count | What a tester should see |
| --- | --- | --- |
| Citas | 0 | “Sin citas próximas”. No appointment rows. |
| Facturas | 3 | Three Seguros Miranda invoices, each with role Titular. |
| Documentos | 13 | The same scans, grouped under the three invoice numbers. |
| Estudios | 0 | Empty state. |
| Autorizaciones | 0 | Empty state. |
| Familia | 2 | The two people who share invoice 22409 with her. |

She is the titular on every invoice. She is not listed as a beneficiario of anyone else, so the Familia tab is the people on her invoices, not a parent titular.

### Facturas

All three accounts are Seguros Miranda. Parentescos on her own invoice links are empty because she is the titular.

| Invoice | Issue date | Role | Documents in Vista previa |
| --- | --- | --- | --- |
| FACT 200016657 | 2026-01-14 | Titular | 4 |
| FACT 200016658 | 2026-01-14 | Titular | 5 |
| FACT 22409 | 2026-09-23 | Titular | 4 |

Open **Vista previa** on a card. The sheet title is the invoice number. Chips switch documents. Previous and next do the same. **Abrir completo** opens `/api/portal/documento/{id}` in a new tab. **Acercar** moves an image from 100% to 125%. **Ajustar** returns to 100%. Alejar stays disabled at 100%.

### Documentos

**Ver** opens the same zoom sheet instead of a new tab. The first group starts open. Groups:

| Group | Pages |
| --- | --- |
| FACT 200016657 | Factura fiscal, Informe médico, Comprobante, Documentos de identificación. Each is page 1, JPEG, uploaded. |
| FACT 200016658 | Factura fiscal, Informe médico, Informe médico, Comprobante, Documentos de identificación. Each is page 1, JPEG, uploaded. Two chips share the label “Informe médico p. 1”; that is two files, not a duplicate button. |
| FACT 22409 | Factura fiscal, Informe médico, Comprobante, Documentos de identificación. Each is page 1, PNG, uploaded. |

None of these thirteen files are missing, so the “No disponible” badge and the “Documento no disponible” empty preview should not appear for her. A non-image fallback (the sheet swaps the zoom image for a frame) is not covered by this patient. Every file is an image.

### Familia

Both people are beneficiarios on FACT 22409 only. Invoices 200016657 and 200016658 have no other person.

| Name | Identity | Parentesco | Invoices shared |
| --- | --- | --- | --- |
| ABDIEL ALESSANDRO TORRES PIÑA | cédula `36872602` | hijo | FACT 22409 |
| Had Per | type `unknown`, no number | none | FACT 22409 |

“Had Per” is an unresolved name on that invoice, not a second test login. Do not sign in as that person. Do not delete the row to tidy the tab unless the test is specifically about repairing a bad family link.

## How to run a pass

1. Open `/portal/entrar`.
2. Sign in with `v19610384` / `v19610384`.
3. Confirm the initial-password banner, the hero name, the empty próxima cita, and the six tab counts in the table above.
4. On Facturas, open each Vista previa, zoom once, move to the next document, and close the sheet.
5. On Documentos, open Ver on one file in each invoice group and zoom once.
6. Open Estudios, Autorizaciones, and Familia and confirm the empty states and the two family names.
7. Sign out with **Salir**. The next visit must ask for the cédula again.

Local reader: `npm run dev` in `web/`, then http://localhost:3000. The app reads the repo-root `.env`. Production uses the same database, so a password change or a deactivation on either side changes the other.

## What not to change

- Do not set `client_account.active` to false and leave it that way.
- Do not change the password during a shared test. If a test must change it, set it back to `v19610384` or record the new password in this file and set `password_changed_at` so the banner matches reality.
- Do not delete the person, the account, the invoices, or the documents.
- Do not write the cédula, the phone, or the name into `localStorage`, `sessionStorage`, logs, or a second copy of this list.
- Do not use her WhatsApp number as a visitor-form test. Visitor name, phone, cédula, email, date, and message leave only through WhatsApp, and this file is not that channel.
