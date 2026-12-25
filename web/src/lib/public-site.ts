import {
  ALLIED_CLINICS,
  APPOINTMENT_SERVICES,
  CONTACT,
  CONTACT_REQUIREMENTS,
  DOCTORS,
  DOCTOR_CATEGORIES,
  DOCUMENT_GROUPS,
  HERO_CHIPS,
  HOME_OFFERS,
  HOME_UNITS,
  NOSOTROS_PILLARS,
  PARTNERS,
  PROOF_FACTS,
  PUBLISHED_STATS,
  SERVICE_ROWS,
} from "@/lib/public-content";

export type PublicContact = {
  address: string;
  hours: string;
  phone1: string;
  phone2: string;
  whatsapp: string;
  email: string;
  instagram: string;
  instagramUrl: string;
  mapsEmbed: string;
};

export type PublicHomeUnit = {
  id: string;
  title: string;
  description: string;
  modalServiceId: string;
  hidden: boolean;
};

export type PublicHomeOffer = {
  id: string;
  title: string;
  description: string;
  modalServiceId: string;
  hidden: boolean;
};

export type PublicProofFact = { title: string; text: string; hidden: boolean };

export type PublicAppointmentService = { id: string; label: string; hidden: boolean };

export type PublicContactRequirement = { value: string; label: string; hidden: boolean };

export type PublicServiceRow = {
  id: string;
  title: string;
  short: string;
  full: string;
  badge: string;
  modalServiceId: string;
  image: string;
  bullets: string[];
  hidden: boolean;
};

export type PublicStat = { value: string; label: string; description: string; hidden: boolean };

export type PublicDocumentGroup = { id: string; title: string; items: string[]; hidden: boolean };

export type PublicPartner = { name: string; sector: string; group: string; hidden: boolean };

export type PublicClinic = { name: string; city: string; tag: string; hidden: boolean };

export type PublicDoctor = {
  id: string;
  name: string;
  specialty: string;
  category: string;
  photoId: string;
  hidden: boolean;
};

export type PublicCopy = {
  homeHeroLead: string;
  homeHeroAccent: string;
  homeHeroBody: string;
  homeHeroPrimary: string;
  homeHeroSecondary: string;
  homeUnitsTitle: string;
  homeUnitsBody: string;
  homeUnitsLink: string;
  homeOffersTitle: string;
  homeOffersBody: string;
  homeOffersLink: string;
  homeProofTitle: string;
  homeProofAccent: string;
  homeTeleTitle: string;
  homeTeleBody: string;
  homeMissionTitle: string;
  homeMissionBody: string;
  homeCloseTitle: string;
  homeCloseBody: string;
  homeCloseAction: string;
  homeTagline: string;
  nosotrosBannerTitle: string;
  nosotrosBannerSubtitle: string;
  nosotrosLead: string;
  nosotrosLeadAccent: string;
  nosotrosBody1: string;
  nosotrosBody2: string;
  nosotrosPhotoTitle: string;
  nosotrosPhotoPlace: string;
  nosotrosAlliesTitle: string;
  nosotrosAlliesBody: string;
  nosotrosCtaTitle: string;
  nosotrosCtaBody: string;
  nosotrosCtaAction: string;
  serviciosBannerTitle: string;
  serviciosBannerSubtitle: string;
  serviciosPartnersTitle: string;
  serviciosInsurersTitle: string;
  serviciosInsurersBody: string;
  serviciosInsurersAction: string;
  serviciosCompaniesTitle: string;
  serviciosCompaniesBody: string;
  serviciosCompaniesAction: string;
  serviciosCtaTitle: string;
  serviciosCtaBody: string;
  serviciosCtaAction: string;
  equipoBannerTitle: string;
  equipoBannerSubtitle: string;
  equipoHelper: string;
  contactoBannerTitle: string;
  contactoBannerSubtitle: string;
  contactoFormTitle: string;
  contactoInfoTitle: string;
  contactoDocsTitle: string;
  contactoDocsBody: string;
  contactoPartnersTitle: string;
  footerBlurb: string;
  carouselTitle: string;
  carouselBody: string;
};

export type PublicSiteDocument = {
  contact: PublicContact;
  heroChips: string[];
  homeUnits: PublicHomeUnit[];
  homeOffers: PublicHomeOffer[];
  proofFacts: PublicProofFact[];
  appointmentServices: PublicAppointmentService[];
  contactRequirements: PublicContactRequirement[];
  serviceRows: PublicServiceRow[];
  publishedStats: PublicStat[];
  nosotrosPillars: string[];
  documentGroups: PublicDocumentGroup[];
  doctorCategories: string[];
  partners: PublicPartner[];
  alliedClinics: PublicClinic[];
  doctors: PublicDoctor[];
  copy: PublicCopy;
};

export type PublicSiteMeta = {
  draftUpdatedAt: string | null;
  draftUpdatedBy: string | null;
  publishedAt: string | null;
  publishedBy: string | null;
  draftDiffers: boolean;
};

const DEFAULT_PHOTO = "photo-1594824813571-24a69832266a";
const DEFAULT_SERVICE_IMAGE =
  "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=800";

export function seedPublicSite(): PublicSiteDocument {
  return {
    contact: { ...CONTACT },
    heroChips: [...HERO_CHIPS],
    homeUnits: HOME_UNITS.map((item) => ({ ...item, hidden: false })),
    homeOffers: HOME_OFFERS.map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description,
      modalServiceId: item.id === "medical-specialties" ? "specialist-consultations" : item.id,
      hidden: false,
    })),
    proofFacts: PROOF_FACTS.map((item) => ({ ...item, hidden: false })),
    appointmentServices: APPOINTMENT_SERVICES.map((item) => ({ ...item, hidden: false })),
    contactRequirements: CONTACT_REQUIREMENTS.map((item) => ({ ...item, hidden: false })),
    serviceRows: SERVICE_ROWS.map((item) => ({
      ...item,
      bullets: [...item.bullets],
      hidden: false,
    })),
    publishedStats: PUBLISHED_STATS.map((item) => ({ ...item, hidden: false })),
    nosotrosPillars: [...NOSOTROS_PILLARS],
    documentGroups: DOCUMENT_GROUPS.map((item) => ({
      id: item.id,
      title: item.title,
      items: [...item.items],
      hidden: false,
    })),
    doctorCategories: [...DOCTOR_CATEGORIES],
    partners: PARTNERS.map((item) => ({ ...item, hidden: false })),
    alliedClinics: ALLIED_CLINICS.map((item) => ({ ...item, hidden: false })),
    doctors: DOCTORS.map((item) => ({ ...item, hidden: false })),
    copy: {
      homeHeroLead: "Atención médica integral, ",
      homeHeroAccent: "cuando la necesitas.",
      homeHeroBody:
        "En Ávila Gestión Profesional de Salud te ofrecemos servicios médicos de calidad, con un enfoque humano, profesional y cercano.",
      homeHeroPrimary: "Solicitar atención",
      homeHeroSecondary: "Conoce más",
      homeUnitsTitle: "Unidades Médicas Especializadas",
      homeUnitsBody: "Diagnóstico de alta precisión y respaldo clínico para tu salud integral y empresarial.",
      homeUnitsLink: "Explorar unidades",
      homeOffersTitle: "¿Qué ofrecemos?",
      homeOffersBody: "Una amplia gama de servicios médicos para ti y tu familia.",
      homeOffersLink: "Ver todos los servicios",
      homeProofTitle: "¿Por qué elegirnos? ",
      homeProofAccent: "Tu bienestar es nuestra prioridad",
      homeTeleTitle: "Tu médico siempre contigo",
      homeTeleBody: "Consulta desde donde estés, cuando lo necesites.",
      homeMissionTitle: "Tu tranquilidad y la de tu familia es nuestra misión principal",
      homeMissionBody:
        "Asistencia médica, telemedicina, laboratorio e imágenes a tu alcance en tu hogar o en nuestras instalaciones.",
      homeCloseTitle: "Estamos aquí para ti",
      homeCloseBody: "Contáctanos y recibe la atención que mereces. Tu salud no puede esperar.",
      homeCloseAction: "Solicitar atención",
      homeTagline: "Revolucionando la atención médica con un enfoque humano, digno y cercano.",
      nosotrosBannerTitle: "Gestión Profesional de Salud Ávila C.A.",
      nosotrosBannerSubtitle:
        "Atención médica integral con trato cercano, transparente y humano para cuidar de ti, tu familia y tu empresa.",
      nosotrosLead: "Excelencia médica pensada en ",
      nosotrosLeadAccent: "tu tranquilidad y la de tu familia",
      nosotrosBody1:
        "En Gestión Profesional de Salud Ávila C.A. creemos que cuidar tu salud no debería ser frío ni complicado. Nacimos para estar cerca cuando más lo necesitas, acompañando a cada paciente y su familia con calidez, respeto y respuestas médicas oportunas, ya sea en tu hogar o en nuestras instalaciones.",
      nosotrosBody2:
        "Reunimos asistencia médica primaria, especialistas, unidades de cardiología, radiología e imágenes, laboratorio clínico, enfermería y medicina ocupacional bajo una atención honesta y humana, enfocada en escuchar, diagnosticar a tiempo y devolverte la tranquilidad.",
      nosotrosPhotoTitle: "Compromiso Humano",
      nosotrosPhotoPlace: "Valera, Estado Trujillo",
      nosotrosAlliesTitle: "Instituciones aliadas",
      nosotrosAlliesBody:
        "Trabajamos en alianza con centros médicos, clínicas y laboratorios de confianza para brindarte una atención completa.",
      nosotrosCtaTitle: "¿Deseas afiliar tu empresa o requerir atención?",
      nosotrosCtaBody: "Nuestro equipo de coordinadores médicos responderá todas tus dudas al instante.",
      nosotrosCtaAction: "Solicitar Atención Ahora",
      serviciosBannerTitle: "Portafolio Médico Integral & Especializado",
      serviciosBannerSubtitle:
        "Atención médica de primera categoría en tu hogar, en nuestras instalaciones y en nuestra red de centros aliados.",
      serviciosPartnersTitle: "Compañías Aseguradoras y Empresas",
      serviciosInsurersTitle: "Compañías Aseguradoras",
      serviciosInsurersBody: "Gestión ágil para asegurados",
      serviciosInsurersAction: "Solicitar atención por póliza de seguro",
      serviciosCompaniesTitle: "Empresas e Instituciones",
      serviciosCompaniesBody: "Convenios corporativos y medicina ocupacional",
      serviciosCompaniesAction: "Solicitar convenio empresarial o Medicina Ocupacional",
      serviciosCtaTitle: "¿Necesitas una consulta inmediata?",
      serviciosCtaBody:
        "Atención médica en tu hogar, en nuestras instalaciones y telemedicina oportuna cuando lo necesites.",
      serviciosCtaAction: "Agendar Ahora",
      equipoBannerTitle: "Especialistas en cada área de la salud",
      equipoBannerSubtitle:
        "Conoce a nuestros médicos altamente cualificados dedicados a cuidar tu salud con calidez humana y rigor profesional.",
      equipoHelper: "El directorio lista {count} especialistas. La cifra publicada en Nosotros es {published}.",
      contactoBannerTitle: "Estamos a tu disposición en Valera y en todo el país",
      contactoBannerSubtitle:
        "Escríbenos, llámanos o visítanos en nuestra sede en C.C. Las Acacias. Tu salud no puede esperar.",
      contactoFormTitle: "Envíanos tu requerimiento",
      contactoInfoTitle: "Información Directa",
      contactoDocsTitle: "Recaudos para la atención del paciente",
      contactoDocsBody:
        "Documentación requerida para procesar la cobertura de asegurados y afiliados en consultas o ingresos.",
      contactoPartnersTitle: "Nuestra Red de Clientes y Aseguradoras",
      footerBlurb:
        "Gestión Profesional de Salud Ávila C.A. dedicados a brindar asistencia médica integral con un enfoque humano, profesional y transparente.",
      carouselTitle: "Compañías Aseguradoras y Empresas",
      carouselBody: "Respaldo médico para pólizas de seguros y convenios corporativos.",
    },
  };
}

export function visibleRows<T extends { hidden: boolean }>(rows: readonly T[]): T[] {
  return rows.filter((row) => !row.hidden);
}

export function publishedSpecialistsLabel(site: PublicSiteDocument): string {
  const stat = visibleRows(site.publishedStats).find((item) => item.label === "Especialistas Médicos");
  return stat?.value || "45+";
}

export function directoryHelperText(site: PublicSiteDocument): string {
  return site.copy.equipoHelper
    .replaceAll("{count}", String(visibleRows(site.doctors).length))
    .replaceAll("{published}", publishedSpecialistsLabel(site));
}

export function specialistsCountWarning(site: PublicSiteDocument): string | null {
  const published = publishedSpecialistsLabel(site);
  const count = visibleRows(site.doctors).length;
  const digits = published.replace(/[^\d]/g, "");
  if (!digits) return null;
  if (Number(digits) === count) return null;
  return `La cifra publicada de especialistas es ${published}. El directorio lista ${count}.`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asHidden(value: unknown): boolean {
  return value === true;
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function parseContact(value: unknown, fallback: PublicContact): PublicContact {
  const row = isRecord(value) ? value : {};
  return {
    address: asString(row.address, fallback.address),
    hours: asString(row.hours, fallback.hours),
    phone1: asString(row.phone1, fallback.phone1),
    phone2: asString(row.phone2, fallback.phone2),
    whatsapp: asString(row.whatsapp, fallback.whatsapp),
    email: asString(row.email, fallback.email),
    instagram: asString(row.instagram, fallback.instagram),
    instagramUrl: asString(row.instagramUrl, fallback.instagramUrl),
    mapsEmbed: asString(row.mapsEmbed, fallback.mapsEmbed),
  };
}

function parseCopy(value: unknown, fallback: PublicCopy): PublicCopy {
  const row = isRecord(value) ? value : {};
  const next = { ...fallback };
  for (const key of Object.keys(fallback) as (keyof PublicCopy)[]) {
    next[key] = asString(row[key], fallback[key]);
  }
  return next;
}

export function parsePublicSite(value: unknown): PublicSiteDocument {
  const seed = seedPublicSite();
  if (!isRecord(value)) return seed;
  return {
    contact: parseContact(value.contact, seed.contact),
    heroChips: asStringList(value.heroChips).length > 0 ? asStringList(value.heroChips) : seed.heroChips,
    homeUnits: Array.isArray(value.homeUnits)
      ? value.homeUnits.filter(isRecord).map((row, index) => ({
          id: asString(row.id, `unit-${index + 1}`),
          title: asString(row.title),
          description: asString(row.description),
          modalServiceId: asString(row.modalServiceId),
          hidden: asHidden(row.hidden),
        }))
      : seed.homeUnits,
    homeOffers: Array.isArray(value.homeOffers)
      ? value.homeOffers.filter(isRecord).map((row, index) => ({
          id: asString(row.id, `offer-${index + 1}`),
          title: asString(row.title),
          description: asString(row.description),
          modalServiceId: asString(row.modalServiceId, asString(row.id)),
          hidden: asHidden(row.hidden),
        }))
      : seed.homeOffers,
    proofFacts: Array.isArray(value.proofFacts)
      ? value.proofFacts.filter(isRecord).map((row) => ({
          title: asString(row.title),
          text: asString(row.text),
          hidden: asHidden(row.hidden),
        }))
      : seed.proofFacts,
    appointmentServices: Array.isArray(value.appointmentServices)
      ? value.appointmentServices.filter(isRecord).map((row, index) => ({
          id: asString(row.id, `service-${index + 1}`),
          label: asString(row.label),
          hidden: asHidden(row.hidden),
        }))
      : seed.appointmentServices,
    contactRequirements: Array.isArray(value.contactRequirements)
      ? value.contactRequirements.filter(isRecord).map((row, index) => ({
          value: asString(row.value, `req-${index + 1}`),
          label: asString(row.label),
          hidden: asHidden(row.hidden),
        }))
      : seed.contactRequirements,
    serviceRows: Array.isArray(value.serviceRows)
      ? value.serviceRows.filter(isRecord).map((row, index) => ({
          id: asString(row.id, `row-${index + 1}`),
          title: asString(row.title),
          short: asString(row.short),
          full: asString(row.full),
          badge: asString(row.badge),
          modalServiceId: asString(row.modalServiceId),
          image: asString(row.image, DEFAULT_SERVICE_IMAGE),
          bullets: asStringList(row.bullets),
          hidden: asHidden(row.hidden),
        }))
      : seed.serviceRows,
    publishedStats: Array.isArray(value.publishedStats)
      ? value.publishedStats.filter(isRecord).map((row) => ({
          value: asString(row.value),
          label: asString(row.label),
          description: asString(row.description),
          hidden: asHidden(row.hidden),
        }))
      : seed.publishedStats,
    nosotrosPillars: asStringList(value.nosotrosPillars).length > 0 ? asStringList(value.nosotrosPillars) : seed.nosotrosPillars,
    documentGroups: Array.isArray(value.documentGroups)
      ? value.documentGroups.filter(isRecord).map((row, index) => ({
          id: asString(row.id, `docs-${index + 1}`),
          title: asString(row.title),
          items: asStringList(row.items),
          hidden: asHidden(row.hidden),
        }))
      : seed.documentGroups,
    doctorCategories: asStringList(value.doctorCategories).length > 0 ? asStringList(value.doctorCategories) : seed.doctorCategories,
    partners: Array.isArray(value.partners)
      ? value.partners.filter(isRecord).map((row) => ({
          name: asString(row.name),
          sector: asString(row.sector),
          group: asString(row.group),
          hidden: asHidden(row.hidden),
        }))
      : seed.partners,
    alliedClinics: Array.isArray(value.alliedClinics)
      ? value.alliedClinics.filter(isRecord).map((row) => ({
          name: asString(row.name),
          city: asString(row.city),
          tag: asString(row.tag),
          hidden: asHidden(row.hidden),
        }))
      : seed.alliedClinics,
    doctors: Array.isArray(value.doctors)
      ? value.doctors.filter(isRecord).map((row, index) => ({
          id: asString(row.id, String(index + 1)),
          name: asString(row.name),
          specialty: asString(row.specialty),
          category: asString(row.category),
          photoId: asString(row.photoId, DEFAULT_PHOTO),
          hidden: asHidden(row.hidden),
        }))
      : seed.doctors,
    copy: parseCopy(value.copy, seed.copy),
  };
}

export function publicSiteErrors(site: PublicSiteDocument): string[] {
  const errors: string[] = [];
  const contact = site.contact;
  if (!contact.address.trim()) errors.push("Falta la dirección.");
  if (!contact.hours.trim()) errors.push("Falta el horario.");
  if (!contact.phone1.trim()) errors.push("Falta el teléfono principal.");
  if (!contact.whatsapp.trim()) errors.push("Falta el número de WhatsApp visible.");
  if (!contact.email.trim()) errors.push("Falta el correo.");

  const services = visibleRows(site.appointmentServices);
  if (services.length === 0) errors.push("Hace falta al menos un servicio de cita visible.");
  const serviceIds = new Set(services.map((item) => item.id));
  for (const item of services) {
    if (!item.id.trim() || !item.label.trim()) errors.push("Cada servicio de cita necesita id y nombre.");
  }

  for (const unit of visibleRows(site.homeUnits)) {
    if (!unit.title.trim()) errors.push("Cada unidad de inicio necesita título.");
    if (!serviceIds.has(unit.modalServiceId)) {
      errors.push(`La unidad “${unit.title || unit.id}” apunta a un servicio de cita que no está visible.`);
    }
  }
  for (const offer of visibleRows(site.homeOffers)) {
    if (!offer.title.trim()) errors.push("Cada oferta de inicio necesita título.");
    if (!serviceIds.has(offer.modalServiceId)) {
      errors.push(`La oferta “${offer.title || offer.id}” apunta a un servicio de cita que no está visible.`);
    }
  }
  for (const row of visibleRows(site.serviceRows)) {
    if (!row.title.trim()) errors.push("Cada servicio necesita título.");
    if (!serviceIds.has(row.modalServiceId)) {
      errors.push(`El servicio “${row.title || row.id}” apunta a un servicio de cita que no está visible.`);
    }
  }

  const categories = new Set(site.doctorCategories.filter((item) => item !== "Todas"));
  if (!site.doctorCategories.includes("Todas")) errors.push("Las categorías del directorio deben incluir Todas.");
  for (const doctor of site.doctors) {
    if (!doctor.name.trim()) errors.push("Cada médico del directorio necesita nombre.");
    if (!categories.has(doctor.category)) {
      errors.push(`El médico “${doctor.name || doctor.id}” usa una categoría que no está en la lista.`);
    }
  }
  for (const partner of site.partners) {
    if (!partner.name.trim()) errors.push("Cada aliado comercial necesita nombre.");
  }
  for (const clinic of site.alliedClinics) {
    if (!clinic.name.trim()) errors.push("Cada institución aliada necesita nombre.");
  }
  return errors;
}

export function newPublicId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}`;
}
