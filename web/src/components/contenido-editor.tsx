"use client";

import { useMemo, useState } from "react";
import { saveContenidoDraftAction } from "@/app/(reader)/contenido/actions";
import { DoctorPhotoField } from "@/components/doctor-photo-field";
import { newPublicId, type PublicCopy, type PublicSiteDocument } from "@/lib/public-site";

type Section =
  | "contacto"
  | "inicio"
  | "nosotros"
  | "servicios"
  | "equipo"
  | "aliados"
  | "formularios";

const fieldClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-brand";

function Field({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  return (
    <label className="block text-xs font-medium text-muted-foreground">
      {label}
      {multiline ? (
        <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={3} className={fieldClass} />
      ) : (
        <input value={value} onChange={(event) => onChange(event.target.value)} className={fieldClass} />
      )}
    </label>
  );
}

function moveItem<T>(rows: T[], index: number, direction: -1 | 1): T[] {
  const next = [...rows];
  const target = index + direction;
  if (target < 0 || target >= next.length) return next;
  const current = next[index];
  next[index] = next[target];
  next[target] = current;
  return next;
}

export function ContenidoEditor({
  section,
  initial,
}: {
  section: Section;
  initial: PublicSiteDocument;
}) {
  const [site, setSite] = useState(initial);
  const payload = useMemo(() => JSON.stringify(site), [site]);

  function patchCopy(key: keyof PublicCopy, value: string) {
    setSite((current) => ({ ...current, copy: { ...current.copy, [key]: value } }));
  }

  return (
    <form action={saveContenidoDraftAction} className="space-y-6">
      <input type="hidden" name="section" value={`/contenido/${section}`} />
      <input type="hidden" name="document" value={payload} />

      {section === "contacto" ? (
        <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <Field label="Dirección" value={site.contact.address} onChange={(address) => setSite({ ...site, contact: { ...site.contact, address } })} multiline />
          <Field label="Horario" value={site.contact.hours} onChange={(hours) => setSite({ ...site, contact: { ...site.contact, hours } })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Teléfono principal" value={site.contact.phone1} onChange={(phone1) => setSite({ ...site, contact: { ...site.contact, phone1 } })} />
            <Field label="Teléfono secundario" value={site.contact.phone2} onChange={(phone2) => setSite({ ...site, contact: { ...site.contact, phone2 } })} />
          </div>
          <Field label="WhatsApp visible" value={site.contact.whatsapp} onChange={(whatsapp) => setSite({ ...site, contact: { ...site.contact, whatsapp } })} />
          <Field label="Correo" value={site.contact.email} onChange={(email) => setSite({ ...site, contact: { ...site.contact, email } })} />
          <Field label="Instagram" value={site.contact.instagram} onChange={(instagram) => setSite({ ...site, contact: { ...site.contact, instagram } })} />
          <Field label="URL de Instagram" value={site.contact.instagramUrl} onChange={(instagramUrl) => setSite({ ...site, contact: { ...site.contact, instagramUrl } })} />
          <Field label="Mapa embebido" value={site.contact.mapsEmbed} onChange={(mapsEmbed) => setSite({ ...site, contact: { ...site.contact, mapsEmbed } })} multiline />
          <Field label="Título del banner" value={site.copy.contactoBannerTitle} onChange={(value) => patchCopy("contactoBannerTitle", value)} />
          <Field label="Subtítulo del banner" value={site.copy.contactoBannerSubtitle} onChange={(value) => patchCopy("contactoBannerSubtitle", value)} multiline />
          <Field label="Título del formulario" value={site.copy.contactoFormTitle} onChange={(value) => patchCopy("contactoFormTitle", value)} />
          <Field label="Título de información" value={site.copy.contactoInfoTitle} onChange={(value) => patchCopy("contactoInfoTitle", value)} />
          <Field label="Título de recaudos" value={site.copy.contactoDocsTitle} onChange={(value) => patchCopy("contactoDocsTitle", value)} />
          <Field label="Texto de recaudos" value={site.copy.contactoDocsBody} onChange={(value) => patchCopy("contactoDocsBody", value)} multiline />
          <Field label="Título de aliados" value={site.copy.contactoPartnersTitle} onChange={(value) => patchCopy("contactoPartnersTitle", value)} />
          <Field label="Texto del pie" value={site.copy.footerBlurb} onChange={(value) => patchCopy("footerBlurb", value)} multiline />
        </div>
      ) : null}

      {section === "inicio" ? (
        <div className="space-y-6">
          <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
            <Field label="Hero, primera línea" value={site.copy.homeHeroLead} onChange={(value) => patchCopy("homeHeroLead", value)} />
            <Field label="Hero, acento" value={site.copy.homeHeroAccent} onChange={(value) => patchCopy("homeHeroAccent", value)} />
            <Field label="Hero, cuerpo" value={site.copy.homeHeroBody} onChange={(value) => patchCopy("homeHeroBody", value)} multiline />
            <Field label="Botón principal del hero" value={site.copy.homeHeroPrimary} onChange={(value) => patchCopy("homeHeroPrimary", value)} />
            <Field label="Botón secundario del hero" value={site.copy.homeHeroSecondary} onChange={(value) => patchCopy("homeHeroSecondary", value)} />
            <Field label="Título de unidades" value={site.copy.homeUnitsTitle} onChange={(value) => patchCopy("homeUnitsTitle", value)} />
            <Field label="Texto de unidades" value={site.copy.homeUnitsBody} onChange={(value) => patchCopy("homeUnitsBody", value)} />
            <Field label="Enlace de unidades" value={site.copy.homeUnitsLink} onChange={(value) => patchCopy("homeUnitsLink", value)} />
            <Field label="Título de ofertas" value={site.copy.homeOffersTitle} onChange={(value) => patchCopy("homeOffersTitle", value)} />
            <Field label="Texto de ofertas" value={site.copy.homeOffersBody} onChange={(value) => patchCopy("homeOffersBody", value)} />
            <Field label="Enlace de ofertas" value={site.copy.homeOffersLink} onChange={(value) => patchCopy("homeOffersLink", value)} />
            <Field label="Título de prueba" value={site.copy.homeProofTitle} onChange={(value) => patchCopy("homeProofTitle", value)} />
            <Field label="Acento de prueba" value={site.copy.homeProofAccent} onChange={(value) => patchCopy("homeProofAccent", value)} />
            <Field label="Título de telemedicina" value={site.copy.homeTeleTitle} onChange={(value) => patchCopy("homeTeleTitle", value)} />
            <Field label="Texto de telemedicina" value={site.copy.homeTeleBody} onChange={(value) => patchCopy("homeTeleBody", value)} />
            <Field label="Título de misión" value={site.copy.homeMissionTitle} onChange={(value) => patchCopy("homeMissionTitle", value)} />
            <Field label="Texto de misión" value={site.copy.homeMissionBody} onChange={(value) => patchCopy("homeMissionBody", value)} multiline />
            <Field label="Título de cierre" value={site.copy.homeCloseTitle} onChange={(value) => patchCopy("homeCloseTitle", value)} />
            <Field label="Texto de cierre" value={site.copy.homeCloseBody} onChange={(value) => patchCopy("homeCloseBody", value)} />
            <Field label="Acción de cierre" value={site.copy.homeCloseAction} onChange={(value) => patchCopy("homeCloseAction", value)} />
            <Field label="Lema final" value={site.copy.homeTagline} onChange={(value) => patchCopy("homeTagline", value)} />
            <Field
              label="Chips del hero, uno por línea"
              value={site.heroChips.join("\n")}
              onChange={(value) => setSite({ ...site, heroChips: value.split("\n").map((item) => item.trim()).filter(Boolean) })}
              multiline
            />
          </div>
          {site.homeUnits.map((unit, index) => (
            <div key={unit.id} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Unidad" value={unit.title} onChange={(title) => setSite({ ...site, homeUnits: site.homeUnits.map((row, rowIndex) => (rowIndex === index ? { ...row, title } : row)) })} />
              <Field label="Descripción" value={unit.description} onChange={(description) => setSite({ ...site, homeUnits: site.homeUnits.map((row, rowIndex) => (rowIndex === index ? { ...row, description } : row)) })} multiline />
              <Field label="Servicio de cita" value={unit.modalServiceId} onChange={(modalServiceId) => setSite({ ...site, homeUnits: site.homeUnits.map((row, rowIndex) => (rowIndex === index ? { ...row, modalServiceId } : row)) })} />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={unit.hidden} onChange={(event) => setSite({ ...site, homeUnits: site.homeUnits.map((row, rowIndex) => (rowIndex === index ? { ...row, hidden: event.target.checked } : row)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
          {site.homeOffers.map((offer, index) => (
            <div key={offer.id} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Oferta" value={offer.title} onChange={(title) => setSite({ ...site, homeOffers: site.homeOffers.map((row, rowIndex) => (rowIndex === index ? { ...row, title } : row)) })} />
              <Field label="Descripción" value={offer.description} onChange={(description) => setSite({ ...site, homeOffers: site.homeOffers.map((row, rowIndex) => (rowIndex === index ? { ...row, description } : row)) })} multiline />
              <Field label="Servicio de cita" value={offer.modalServiceId} onChange={(modalServiceId) => setSite({ ...site, homeOffers: site.homeOffers.map((row, rowIndex) => (rowIndex === index ? { ...row, modalServiceId } : row)) })} />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={offer.hidden} onChange={(event) => setSite({ ...site, homeOffers: site.homeOffers.map((row, rowIndex) => (rowIndex === index ? { ...row, hidden: event.target.checked } : row)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
          {site.proofFacts.map((fact, index) => (
            <div key={`${fact.title}-${index}`} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Hecho de prueba" value={fact.title} onChange={(title) => setSite({ ...site, proofFacts: site.proofFacts.map((row, rowIndex) => (rowIndex === index ? { ...row, title } : row)) })} />
              <Field label="Texto" value={fact.text} onChange={(text) => setSite({ ...site, proofFacts: site.proofFacts.map((row, rowIndex) => (rowIndex === index ? { ...row, text } : row)) })} />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={fact.hidden} onChange={(event) => setSite({ ...site, proofFacts: site.proofFacts.map((row, rowIndex) => (rowIndex === index ? { ...row, hidden: event.target.checked } : row)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
        </div>
      ) : null}

      {section === "nosotros" ? (
        <div className="space-y-6">
          <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
            <Field label="Título del banner" value={site.copy.nosotrosBannerTitle} onChange={(value) => patchCopy("nosotrosBannerTitle", value)} />
            <Field label="Subtítulo del banner" value={site.copy.nosotrosBannerSubtitle} onChange={(value) => patchCopy("nosotrosBannerSubtitle", value)} multiline />
            <Field label="Encabezado" value={site.copy.nosotrosLead} onChange={(value) => patchCopy("nosotrosLead", value)} />
            <Field label="Acento del encabezado" value={site.copy.nosotrosLeadAccent} onChange={(value) => patchCopy("nosotrosLeadAccent", value)} />
            <Field label="Párrafo 1" value={site.copy.nosotrosBody1} onChange={(value) => patchCopy("nosotrosBody1", value)} multiline />
            <Field label="Párrafo 2" value={site.copy.nosotrosBody2} onChange={(value) => patchCopy("nosotrosBody2", value)} multiline />
            <Field label="Título de la foto" value={site.copy.nosotrosPhotoTitle} onChange={(value) => patchCopy("nosotrosPhotoTitle", value)} />
            <Field label="Lugar de la foto" value={site.copy.nosotrosPhotoPlace} onChange={(value) => patchCopy("nosotrosPhotoPlace", value)} />
            <Field label="Título de aliados" value={site.copy.nosotrosAlliesTitle} onChange={(value) => patchCopy("nosotrosAlliesTitle", value)} />
            <Field label="Texto de aliados" value={site.copy.nosotrosAlliesBody} onChange={(value) => patchCopy("nosotrosAlliesBody", value)} multiline />
            <Field label="Título del llamado" value={site.copy.nosotrosCtaTitle} onChange={(value) => patchCopy("nosotrosCtaTitle", value)} />
            <Field label="Texto del llamado" value={site.copy.nosotrosCtaBody} onChange={(value) => patchCopy("nosotrosCtaBody", value)} />
            <Field label="Acción del llamado" value={site.copy.nosotrosCtaAction} onChange={(value) => patchCopy("nosotrosCtaAction", value)} />
            <Field
              label="Pilares, uno por línea"
              value={site.nosotrosPillars.join("\n")}
              onChange={(value) => setSite({ ...site, nosotrosPillars: value.split("\n").map((item) => item.trim()).filter(Boolean) })}
              multiline
            />
          </div>
          {site.publishedStats.map((stat, index) => (
            <div key={`${stat.label}-${index}`} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Cifra publicada" value={stat.value} onChange={(value) => setSite({ ...site, publishedStats: site.publishedStats.map((row, rowIndex) => (rowIndex === index ? { ...row, value } : row)) })} />
              <Field label="Etiqueta" value={stat.label} onChange={(label) => setSite({ ...site, publishedStats: site.publishedStats.map((row, rowIndex) => (rowIndex === index ? { ...row, label } : row)) })} />
              <Field label="Descripción" value={stat.description} onChange={(description) => setSite({ ...site, publishedStats: site.publishedStats.map((row, rowIndex) => (rowIndex === index ? { ...row, description } : row)) })} />
            </div>
          ))}
          {site.alliedClinics.map((clinic, index) => (
            <div key={`${clinic.name}-${index}`} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Institución aliada" value={clinic.name} onChange={(name) => setSite({ ...site, alliedClinics: site.alliedClinics.map((row, rowIndex) => (rowIndex === index ? { ...row, name } : row)) })} />
              <Field label="Ciudad" value={clinic.city} onChange={(city) => setSite({ ...site, alliedClinics: site.alliedClinics.map((row, rowIndex) => (rowIndex === index ? { ...row, city } : row)) })} />
              <Field label="Etiqueta" value={clinic.tag} onChange={(tag) => setSite({ ...site, alliedClinics: site.alliedClinics.map((row, rowIndex) => (rowIndex === index ? { ...row, tag } : row)) })} />
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setSite({ ...site, alliedClinics: moveItem(site.alliedClinics, index, -1) })}>
                  Subir
                </button>
                <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setSite({ ...site, alliedClinics: moveItem(site.alliedClinics, index, 1) })}>
                  Bajar
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={clinic.hidden} onChange={(event) => setSite({ ...site, alliedClinics: site.alliedClinics.map((row, rowIndex) => (rowIndex === index ? { ...row, hidden: event.target.checked } : row)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
          <button
            type="button"
            className="rounded-full border border-border px-4 py-2 text-xs"
            onClick={() =>
              setSite({
                ...site,
                alliedClinics: [...site.alliedClinics, { name: "", city: "Valera", tag: "", hidden: false }],
              })
            }
          >
            Añadir institución
          </button>
        </div>
      ) : null}

      {section === "servicios" ? (
        <div className="space-y-6">
          <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
            <Field label="Título del banner" value={site.copy.serviciosBannerTitle} onChange={(value) => patchCopy("serviciosBannerTitle", value)} />
            <Field label="Subtítulo del banner" value={site.copy.serviciosBannerSubtitle} onChange={(value) => patchCopy("serviciosBannerSubtitle", value)} multiline />
            <Field label="Título de aliados" value={site.copy.serviciosPartnersTitle} onChange={(value) => patchCopy("serviciosPartnersTitle", value)} />
            <Field label="Título de aseguradoras" value={site.copy.serviciosInsurersTitle} onChange={(value) => patchCopy("serviciosInsurersTitle", value)} />
            <Field label="Texto de aseguradoras" value={site.copy.serviciosInsurersBody} onChange={(value) => patchCopy("serviciosInsurersBody", value)} />
            <Field label="Acción de aseguradoras" value={site.copy.serviciosInsurersAction} onChange={(value) => patchCopy("serviciosInsurersAction", value)} />
            <Field label="Título de empresas" value={site.copy.serviciosCompaniesTitle} onChange={(value) => patchCopy("serviciosCompaniesTitle", value)} />
            <Field label="Texto de empresas" value={site.copy.serviciosCompaniesBody} onChange={(value) => patchCopy("serviciosCompaniesBody", value)} />
            <Field label="Acción de empresas" value={site.copy.serviciosCompaniesAction} onChange={(value) => patchCopy("serviciosCompaniesAction", value)} />
            <Field label="Título del llamado" value={site.copy.serviciosCtaTitle} onChange={(value) => patchCopy("serviciosCtaTitle", value)} />
            <Field label="Texto del llamado" value={site.copy.serviciosCtaBody} onChange={(value) => patchCopy("serviciosCtaBody", value)} />
            <Field label="Acción del llamado" value={site.copy.serviciosCtaAction} onChange={(value) => patchCopy("serviciosCtaAction", value)} />
          </div>
          {site.serviceRows.map((row, index) => (
            <div key={row.id} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Servicio" value={row.title} onChange={(title) => setSite({ ...site, serviceRows: site.serviceRows.map((item, rowIndex) => (rowIndex === index ? { ...item, title } : item)) })} />
              <Field label="Texto corto" value={row.short} onChange={(short) => setSite({ ...site, serviceRows: site.serviceRows.map((item, rowIndex) => (rowIndex === index ? { ...item, short } : item)) })} />
              <Field label="Texto completo" value={row.full} onChange={(full) => setSite({ ...site, serviceRows: site.serviceRows.map((item, rowIndex) => (rowIndex === index ? { ...item, full } : item)) })} multiline />
              <Field label="Insignia" value={row.badge} onChange={(badge) => setSite({ ...site, serviceRows: site.serviceRows.map((item, rowIndex) => (rowIndex === index ? { ...item, badge } : item)) })} />
              <Field label="Servicio de cita" value={row.modalServiceId} onChange={(modalServiceId) => setSite({ ...site, serviceRows: site.serviceRows.map((item, rowIndex) => (rowIndex === index ? { ...item, modalServiceId } : item)) })} />
              <Field
                label="Viñetas, una por línea"
                value={row.bullets.join("\n")}
                onChange={(value) =>
                  setSite({
                    ...site,
                    serviceRows: site.serviceRows.map((item, rowIndex) =>
                      rowIndex === index ? { ...item, bullets: value.split("\n").map((bullet) => bullet.trim()).filter(Boolean) } : item,
                    ),
                  })
                }
                multiline
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setSite({ ...site, serviceRows: moveItem(site.serviceRows, index, -1) })}>
                  Subir
                </button>
                <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setSite({ ...site, serviceRows: moveItem(site.serviceRows, index, 1) })}>
                  Bajar
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={row.hidden} onChange={(event) => setSite({ ...site, serviceRows: site.serviceRows.map((item, rowIndex) => (rowIndex === index ? { ...item, hidden: event.target.checked } : item)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
        </div>
      ) : null}

      {section === "equipo" ? (
        <div className="space-y-6">
          <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
            <Field label="Título del banner" value={site.copy.equipoBannerTitle} onChange={(value) => patchCopy("equipoBannerTitle", value)} />
            <Field label="Subtítulo del banner" value={site.copy.equipoBannerSubtitle} onChange={(value) => patchCopy("equipoBannerSubtitle", value)} multiline />
            <Field label="Ayuda del directorio" value={site.copy.equipoHelper} onChange={(value) => patchCopy("equipoHelper", value)} />
            <Field
              label="Categorías, una por línea"
              value={site.doctorCategories.join("\n")}
              onChange={(value) => setSite({ ...site, doctorCategories: value.split("\n").map((item) => item.trim()).filter(Boolean) })}
              multiline
            />
          </div>
          {site.doctors.map((doctor, index) => (
            <div key={doctor.id} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <DoctorPhotoField
                name={doctor.name}
                photoId={doctor.photoId}
                onChange={(photoId) => setSite((current) => ({ ...current, doctors: current.doctors.map((row, rowIndex) => (rowIndex === index ? { ...row, photoId } : row)) }))}
              />
              <Field label="Nombre" value={doctor.name} onChange={(name) => setSite({ ...site, doctors: site.doctors.map((row, rowIndex) => (rowIndex === index ? { ...row, name } : row)) })} />
              <Field label="Especialidad" value={doctor.specialty} onChange={(specialty) => setSite({ ...site, doctors: site.doctors.map((row, rowIndex) => (rowIndex === index ? { ...row, specialty } : row)) })} />
              <Field label="Categoría" value={doctor.category} onChange={(category) => setSite({ ...site, doctors: site.doctors.map((row, rowIndex) => (rowIndex === index ? { ...row, category } : row)) })} />
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setSite({ ...site, doctors: moveItem(site.doctors, index, -1) })}>
                  Subir
                </button>
                <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setSite({ ...site, doctors: moveItem(site.doctors, index, 1) })}>
                  Bajar
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={doctor.hidden} onChange={(event) => setSite({ ...site, doctors: site.doctors.map((row, rowIndex) => (rowIndex === index ? { ...row, hidden: event.target.checked } : row)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
          <button
            type="button"
            className="rounded-full border border-border px-4 py-2 text-xs"
            onClick={() =>
              setSite({
                ...site,
                doctors: [
                  ...site.doctors,
                  {
                    id: newPublicId("medico"),
                    name: "",
                    specialty: "",
                    category: site.doctorCategories.find((item) => item !== "Todas") || "Otras Especialidades",
                    photoId: "",
                    hidden: false,
                  },
                ],
              })
            }
          >
            Añadir médico
          </button>
        </div>
      ) : null}

      {section === "aliados" ? (
        <div className="space-y-6">
          <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
            <Field label="Título del carrusel" value={site.copy.carouselTitle} onChange={(value) => patchCopy("carouselTitle", value)} />
            <Field label="Texto del carrusel" value={site.copy.carouselBody} onChange={(value) => patchCopy("carouselBody", value)} />
          </div>
          {site.partners.map((partner, index) => (
            <div key={`${partner.name}-${index}`} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Nombre" value={partner.name} onChange={(name) => setSite({ ...site, partners: site.partners.map((row, rowIndex) => (rowIndex === index ? { ...row, name } : row)) })} />
              <Field label="Sector" value={partner.sector} onChange={(sector) => setSite({ ...site, partners: site.partners.map((row, rowIndex) => (rowIndex === index ? { ...row, sector } : row)) })} />
              <Field label="Grupo" value={partner.group} onChange={(group) => setSite({ ...site, partners: site.partners.map((row, rowIndex) => (rowIndex === index ? { ...row, group } : row)) })} />
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setSite({ ...site, partners: moveItem(site.partners, index, -1) })}>
                  Subir
                </button>
                <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setSite({ ...site, partners: moveItem(site.partners, index, 1) })}>
                  Bajar
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={partner.hidden} onChange={(event) => setSite({ ...site, partners: site.partners.map((row, rowIndex) => (rowIndex === index ? { ...row, hidden: event.target.checked } : row)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
          <button
            type="button"
            className="rounded-full border border-border px-4 py-2 text-xs"
            onClick={() => setSite({ ...site, partners: [...site.partners, { name: "", sector: "", group: "Empresas", hidden: false }] })}
          >
            Añadir aliado
          </button>
        </div>
      ) : null}

      {section === "formularios" ? (
        <div className="space-y-6">
          {site.appointmentServices.map((service, index) => (
            <div key={service.id} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Id del servicio de cita" value={service.id} onChange={(id) => setSite({ ...site, appointmentServices: site.appointmentServices.map((row, rowIndex) => (rowIndex === index ? { ...row, id } : row)) })} />
              <Field label="Nombre visible" value={service.label} onChange={(label) => setSite({ ...site, appointmentServices: site.appointmentServices.map((row, rowIndex) => (rowIndex === index ? { ...row, label } : row)) })} />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={service.hidden} onChange={(event) => setSite({ ...site, appointmentServices: site.appointmentServices.map((row, rowIndex) => (rowIndex === index ? { ...row, hidden: event.target.checked } : row)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
          <button
            type="button"
            className="rounded-full border border-border px-4 py-2 text-xs"
            onClick={() =>
              setSite({
                ...site,
                appointmentServices: [...site.appointmentServices, { id: newPublicId("servicio"), label: "", hidden: false }],
              })
            }
          >
            Añadir servicio de cita
          </button>
          {site.contactRequirements.map((item, index) => (
            <div key={item.value} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Valor" value={item.value} onChange={(value) => setSite({ ...site, contactRequirements: site.contactRequirements.map((row, rowIndex) => (rowIndex === index ? { ...row, value } : row)) })} />
              <Field label="Etiqueta" value={item.label} onChange={(label) => setSite({ ...site, contactRequirements: site.contactRequirements.map((row, rowIndex) => (rowIndex === index ? { ...row, label } : row)) })} />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={item.hidden} onChange={(event) => setSite({ ...site, contactRequirements: site.contactRequirements.map((row, rowIndex) => (rowIndex === index ? { ...row, hidden: event.target.checked } : row)) })} />
                Ocultar en el sitio publicado
              </label>
            </div>
          ))}
          {site.documentGroups.map((group, index) => (
            <div key={group.id} className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <Field label="Grupo de recaudos" value={group.title} onChange={(title) => setSite({ ...site, documentGroups: site.documentGroups.map((row, rowIndex) => (rowIndex === index ? { ...row, title } : row)) })} />
              <Field
                label="Papeles, uno por línea"
                value={group.items.join("\n")}
                onChange={(value) =>
                  setSite({
                    ...site,
                    documentGroups: site.documentGroups.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, items: value.split("\n").map((item) => item.trim()).filter(Boolean) } : row,
                    ),
                  })
                }
                multiline
              />
            </div>
          ))}
        </div>
      ) : null}

      <button type="submit" className="btn-green-gradient rounded-full px-5 py-2.5 text-xs font-medium text-white">
        Guardar borrador
      </button>
    </form>
  );
}
