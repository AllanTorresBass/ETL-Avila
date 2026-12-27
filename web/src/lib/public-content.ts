/** Seed catalogs copied from the 25 December 2026 gpsavila.com inventory. Live pages read the published Neon snapshot, and fall back here when that row is missing. */

export const WA_NUMBER = "584121716058";
export const WA_URL = `https://wa.me/${WA_NUMBER}`;

export const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/servicios", label: "Servicios" },
  { href: "/equipo-medico", label: "Equipo Médico" },
  { href: "/contacto", label: "Contacto" },
] as const;

export const PORTAL_LINKS = [
  { href: "/sign-in", label: "Personal" },
  { href: "/portal/entrar", label: "Pacientes" },
  { href: "/medico/entrar", label: "Médicos" },
] as const;

export const CONTACT = {
  address: "Av. Bolívar entre calles 18 y 19, C.C. Las Acacias, Local 10-A, Valera, estado Trujillo.",
  hours: "Lunes a viernes de 7:00 am a 5:00 pm",
  phone1: "0412-1716058",
  phone2: "0271-2310949",
  whatsapp: WA_NUMBER,
  email: "gpsavila2@gmail.com",
  instagram: "@gpsavila.ve",
  instagramUrl: "https://instagram.com/gpsavila.ve",
  mapsEmbed:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3936.568128389658!2d-70.61394132415174!3d9.318464990754898!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8e63283289ba10ed%3A0xb35a75bd839df451!2sC.C.%20Las%20Acacias!5e0!3m2!1ses!2sve!4v1700000000000!5m2!1ses!2sve",
} as const;

export const HERO_CHIPS = [
  "Asistencia médica primaria",
  "Telemedicina 24/7",
  "Médicos en el hogar",
  "Cirugías electivas",
] as const;

export const HOME_UNITS = [
  {
    id: "cardiology-unit",
    title: "Unidad de Cardiología avanzada",
    description:
      "Diagnóstico cardiovascular integral, electrocardiogramas, ecocardiogramas y control especializado para cuidar tu corazón.",
    modalServiceId: "specialist-consultations",
  },
  {
    id: "radiology-imaging-unit",
    title: "Unidad de Radiología e imágenes",
    description:
      "Estudios de radiología digital y ultrasonido diagnóstico de alta resolución con resultados ágiles y confiables.",
    modalServiceId: "radiology-services",
  },
  {
    id: "occupational-medicine",
    title: "Medicina Ocupacional",
    description:
      "Evaluaciones preempleo, control periódico, certificaciones y jornadas de salud laboral para empresas e instituciones.",
    modalServiceId: "occupational-medicine",
  },
] as const;

export const HOME_OFFERS = [
  { id: "radiology-services", title: "Servicios de Radiología e imágenes avanzada", description: "Estudios radiológicos y ecográficos de alta resolución con diagnóstico preciso." },
  { id: "specialist-consultations", title: "Servicios de Cardiología avanzada", description: "Valoración cardiovascular especializada, ecocardiografía y prevención cardíaca." },
  { id: "nursing-services", title: "Servicios de enfermería especializado", description: "Cuidados clínicos profesionales, aplicación de tratamientos y monitoreo continuo." },
  { id: "medical-specialties", title: "Especialidades Médicas", description: "Amplia red de especialistas en medicina interna, pediatría, ginecología y más." },
  { id: "covid-protocol", title: "Protocolo COVID", description: "Prevención, tratamiento y seguimiento clínico en la comodidad de tu hogar." },
  { id: "telemedicine", title: "Telemedicina", description: "Orientación y consulta médica inmediata 24/7 por llamadas y chat online." },
  { id: "laboratory-services", title: "Toma de muestras en casa", description: "Laboratorio clínico a domicilio con entrega rápida de resultados digitales." },
  { id: "home-consultations", title: "Consultas en el hogar", description: "Unidades médicas, evaluación clínica, administración de tratamientos y seguimiento." },
] as const;

export const PROOF_FACTS = [
  { title: "Profesionales", text: "Altamente calificados" },
  { title: "Atención rápida", text: "Y personalizada" },
  { title: "Tecnología", text: "De vanguardia" },
  { title: "Hogar y Sede", text: "Atención integral" },
] as const;

export const APPOINTMENT_SERVICES = [
  { id: "specialist-consultations", label: "Consultas con especialistas" },
  { id: "elective-surgeries", label: "Cirugías electivas" },
  { id: "radiology-services", label: "Servicios de Radiología" },
  { id: "imaging-services", label: "Servicios de Imágenes" },
  { id: "nursing-services", label: "Servicio de Enfermería" },
  { id: "occupational-medicine", label: "Medicina Ocupacional" },
  { id: "laboratory-services", label: "Servicios de laboratorio" },
  { id: "home-consultations", label: "Consultas en el hogar" },
  { id: "telemedicine", label: "Telemedicina" },
  { id: "covid-protocol", label: "Protocolo COVID" },
] as const;

export const CONTACT_REQUIREMENTS = [
  { value: "Consulta General", label: "Consulta Médica en Casa" },
  { value: "Telemedicina", label: "Telemedicina 24/7" },
  { value: "Laboratorio", label: "Laboratorio a Domicilio" },
  { value: "Cirugía Electiva", label: "Cirugías Electivas" },
  { value: "Afiliación Corporativa", label: "Afiliación Empresarial" },
  { value: "Otro", label: "Otro Asunto" },
] as const;

export const SERVICE_ROWS = [
  {
    id: "cardiology",
    title: "Unidad de Cardiología avanzada",
    short: "Evaluación cardiovascular integral y monitoreo especializado.",
    full: "Contamos con una unidad especializada en salud cardiovascular dedicada a la prevención, diagnóstico oportuno y control de patologías cardíacas con tecnología de precisión y especialistas certificados.",
    badge: "Unidad Especializada",
    modalServiceId: "specialist-consultations",
    image: "https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Consultas de cardiología clínica y evaluación de riesgo cardiovascular",
      "Electrocardiograma, ecocardiograma y monitoreo ambulatorio",
      "Control personalizado de hipertensión y arritmias",
      "Valoración preoperatoria cardiovascular integral",
    ],
  },
  {
    id: "radiology",
    title: "Unidad de Radiología e imágenes",
    short: "Estudios diagnósticos por imágenes con alta precisión.",
    full: "Nuestra Unidad de Radiología e Imágenes ofrece estudios diagnósticos confiables con equipos modernos y entrega ágil de informes médicos para respaldar cada decisión clínica.",
    badge: "Alta Precisión",
    modalServiceId: "radiology-services",
    image: "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Radiología digital convencional y estudios especiales",
      "Ecografías integrales, Doppler y ultrasonido diagnóstico",
      "Informes realizados por médicos especialistas en imagenología",
      "Entrega digital rápida para tu médico tratante",
    ],
  },
  {
    id: "occupational",
    title: "Medicina Ocupacional",
    short: "Salud laboral, evaluaciones y bienestar empresarial.",
    full: "Diseñamos programas de medicina ocupacional adaptados a empresas e instituciones, garantizando el cumplimiento normativo y el cuidado preventivo de cada trabajador.",
    badge: "",
    modalServiceId: "occupational-medicine",
    image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Evaluaciones médicas preempleo, periódicas y postempleo",
      "Certificados de aptitud laboral y vigilancia epidemiológica",
      "Jornadas médicas preventivas in-company para equipos de trabajo",
      "Asesoría en seguridad y salud en el trabajo (LOPCYMAT)",
    ],
  },
  {
    id: "laboratory",
    title: "Laboratorio Clínico",
    short: "Análisis clínicos confiables de rutina y pruebas especiales.",
    full: "Disponemos de servicio de Laboratorio Clínico con altos estándares de calidad bioanalítica para exámenes de rutina, perfiles preventivos, hormonales y pruebas especializadas.",
    badge: "",
    modalServiceId: "laboratory-services",
    image: "https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Hematología, química sanguínea, perfil 20, perfil tiroideo y lipídico",
      "Pruebas hormonales, marcadores e inmunología especializada",
      "Atención en sede y coordinación de toma de muestras a domicilio",
      "Resultados digitales confiables enviados vía WhatsApp o correo",
    ],
  },
  {
    id: "primary",
    title: "Asistencia médica primaria",
    short: "Atención médica oportuna, preventiva y seguimiento continuo.",
    full: "Brindamos asistencia médica primaria enfocada en la prevención, diagnóstico temprano y control integral de la salud familiar tanto en nuestras instalaciones como a través de nuestra red aliada.",
    badge: "",
    modalServiceId: "home-consultations",
    image: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Evaluación clínica integral para niños, adultos y adultos mayores",
      "Control y seguimiento de enfermedades agudas y crónicas",
      "Orientación terapéutica y referencia directa con especialistas",
      "Planes de atención para afiliados, asegurados y particulares",
    ],
  },
  {
    id: "covid",
    title: "Protocolo COVID",
    short: "Prevención, tratamiento y seguimiento en su hogar.",
    full: "Nuestro equipo de médicos y enfermeras son especialistas en descarte, tratamiento y prevención del COVID-19. Garantizamos a nuestros afiliados atención inmediata y seguimiento en su hogar.",
    badge: "",
    modalServiceId: "covid-protocol",
    image: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Descarte rápido y pruebas a domicilio",
      "Esquema de tratamiento bajo supervisión médica continua",
      "Monitoreo constante de saturación de oxígeno y signos vitales",
      "Concentradores de oxígeno y soporte respiratorio si se requiere",
    ],
  },
  {
    id: "telemedicine",
    title: "Telemedicina",
    short: "Atención 24/7 por llamadas y chat online.",
    full: "Accede a nuestros servicios de telemedicina 24/7, a través de nuestras líneas telefónicas y chat online para recibir atención médica inmediata desde cualquier lugar.",
    badge: "24/7",
    modalServiceId: "telemedicine",
    image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Videollamadas y orientación directa con médicos de guardia",
      "Indicaciones y récipes digitales enviados a tu teléfono o correo",
      "Orientación y triaje médico inmediato para ti y tu familia",
      "Seguimiento clínico coordinado en plataforma segura",
    ],
  },
  {
    id: "home-samples",
    title: "Toma de muestras en casa",
    short: "Laboratorio a domicilio con resultados digitales.",
    full: "Ofrecemos el servicio de toma de muestras de laboratorio a domicilio para la realización de perfiles de laboratorio y pruebas especiales, con envío de resultados por correo electrónico o WhatsApp.",
    badge: "",
    modalServiceId: "laboratory-services",
    image: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Personal bioanalista altamente capacitado y certificado",
      "Perfiles de rutina, perfil 20, tiroideo, hormonal y marcadores",
      "Resultados digitales rápidos vía correo o WhatsApp",
      "Toma de muestras pediátricas y geriátricas con cuidado especializado",
    ],
  },
  {
    id: "home-consults",
    title: "Consultas en el hogar",
    short: "Unidades médicas, tratamientos y recomendaciones.",
    full: "Brindamos asistencia médica las 24 horas; contamos con unidades de avance médicas para urgencias o patologías comunes. Nuestro servicio incluye la colocación de tratamiento vía oral, intramuscular, endovenosa, nebulización o hidratación. Además, proporcionamos recomendaciones médicas, indicaciones o referencias con especialistas.",
    badge: "",
    modalServiceId: "home-consultations",
    image: "https://images.unsplash.com/photo-1581594693702-fbdc51b2763b?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Unidades médicas de avance equipadas para atención domiciliaria",
      "Administración de medicamentos EV, IM, nebulizaciones e hidratación",
      "Evaluación física completa por médico profesional",
      "Remisión rápida a centros quirúrgicos si se requiere mayor complejidad",
    ],
  },
  {
    id: "elective",
    title: "Cirugías electivas",
    short: "Intervenciones quirúrgicas programadas con respaldo integral.",
    full: "Coordinación completa para intervenciones quirúrgicas electivas en centros de salud aliados de primer nivel, con acompañamiento preoperatorio, quirúrgico y postoperatorio.",
    badge: "",
    modalServiceId: "elective-surgeries",
    image: "https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&q=80&w=800",
    bullets: [
      "Evaluación preanestésica y riesgo cardiovascular",
      "Quirófanos equipados y atención hospitalaria segura",
      "Seguimiento médico postoperatorio personalizado",
      "Convenios de atención con compañías aseguradoras y empresas",
    ],
  },
] as const;

export const PUBLISHED_STATS = [
  { value: "15+", label: "Años de Experiencia", description: "Líderes en gestión médica profesional" },
  { value: "24/7", label: "Atención Continua", description: "Médicos disponibles en todo momento" },
  { value: "45+", label: "Especialistas Médicos", description: "Cifra publicada. El directorio lista 48 especialistas." },
  { value: "28+", label: "Empresas Aliadas", description: "Confían en nuestra cobertura" },
] as const;

export const NOSOTROS_PILLARS = [
  "Atención en Hogar e Instalaciones",
  "Unidades de Diagnóstico y Laboratorio",
  "Telemedicina y Seguimiento Cercano",
  "Equipo Médico Humano y Certificado",
] as const;

export const DOCUMENT_GROUPS = [
  {
    id: "titular",
    title: "Documentación Requerida para el Titular",
    items: [
      "Copia de la cédula de identidad del titular de la póliza",
      "Copia del carnet laboral del titular de la póliza",
      "Constancia de trabajo vigente (no mayor a 3 meses de emitida)",
    ],
  },
  {
    id: "beneficiarios",
    title: "Documentación Requerida para Beneficiarios",
    items: [
      "Copia de la cédula de identidad del titular de la póliza",
      "Copia del carnet laboral del titular de la póliza",
      "Constancia de trabajo vigente (no mayor a 3 meses de emitida)",
      "Copia de la partida de nacimiento (para hijos/menores) o cédula del beneficiario",
    ],
  },
] as const;

export const DOCTOR_CATEGORIES = [
  "Todas",
  "Medicina General",
  "Pediatría",
  "Cardiología",
  "Traumatología",
  "Ginecología",
  "Cirugía",
  "Medicina Interna",
  "Otras Especialidades",
] as const;

export type DoctorCategory = (typeof DOCTOR_CATEGORIES)[number];

export function unsplashPhoto(photoId: string, width: number) {
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&q=80&w=${width}`;
}

/** Returns null when a doctor has no photo so the UI can render an initials avatar instead of a stock face. */
export function doctorPhotoSrc(photoId: string | null | undefined, width: number): string | null {
  const id = photoId?.trim();
  if (!id) return null;
  if (/^(https?:)?\/\//.test(id) || id.startsWith("/")) return id;
  return unsplashPhoto(id, width);
}

const DOCTOR_TITLES = /^(dr|dra|doctor|doctora|psic[oó]log[oa]|lic|licda|lcdo|lcda)\.?$/i;

export function doctorInitials(name: string): string {
  const words = name
    .split(/\s+/)
    .filter((word) => word && !DOCTOR_TITLES.test(word));
  const letters = (words.length ? words : name.split(/\s+/)).filter(Boolean);
  const first = letters[0]?.[0] ?? "";
  const second = letters.length > 1 ? letters[1][0] : "";
  return (first + second).toUpperCase();
}

export function isDoctorCategory(value: string): value is DoctorCategory {
  return (DOCTOR_CATEGORIES as readonly string[]).includes(value);
}

export function isInsurerSector(sector: string) {
  return sector.toLowerCase().includes("aseguradora");
}

export const PARTNERS = [
  { name: "Latitud Seguros", sector: "Aseguradora", group: "Aseguradoras" },
  { name: "Seguros Miranda", sector: "Aseguradora", group: "Aseguradoras" },
  { name: "Seguros Altamira", sector: "Aseguradora", group: "Aseguradoras" },
  { name: "Seguros Venezuela", sector: "Aseguradora", group: "Aseguradoras" },
  { name: "Mapfre", sector: "Aseguradora Internacional", group: "Aseguradoras" },
  { name: "Banco de Venezuela (BDV)", sector: "Banca & Finanzas", group: "Empresas" },
  { name: "Banco Bicentenario del Pueblo", sector: "Banca & Finanzas", group: "Empresas" },
  { name: "Seguros La Previsora", sector: "Aseguradora", group: "Aseguradoras" },
  { name: "Seguros Constitución", sector: "Aseguradora", group: "Aseguradoras" },
  { name: "Cuidamed", sector: "Servicios de Salud", group: "Empresas" },
  { name: "Grupo Nueve Once", sector: "Atención Médica", group: "Empresas" },
  { name: "Redyplan", sector: "Planes de Salud", group: "Empresas" },
  { name: "Hispana de Seguros", sector: "Aseguradora", group: "Aseguradoras" },
  { name: "Cemento Andino", sector: "Industria", group: "Empresas" },
  { name: "El Poder de la Limpieza", sector: "Comercial", group: "Empresas" },
  { name: "Makroval", sector: "Distribución", group: "Empresas" },
  { name: "Valera Import", sector: "Comercio Exterior", group: "Empresas" },
  { name: "Super Max Hipermercado", sector: "Retail", group: "Empresas" },
  { name: "Inversiones y Distribuciones Mi Ángel", sector: "Comercial", group: "Empresas" },
  { name: "U.E. Colegio Privado Cristóbal de Mendoza", sector: "Educación", group: "Empresas" },
  { name: "Fi-ven", sector: "Servicios", group: "Empresas" },
  { name: "Palpitar Trujillano", sector: "Medios de Comunicación", group: "Empresas" },
  { name: "Haz Médica", sector: "Salud", group: "Empresas" },
  { name: "Grupo Odontológico Torres (GOT)", sector: "Salud Odontológica", group: "Empresas" },
  { name: "Porcelanatos y Cerámicas Valera", sector: "Construcción", group: "Empresas" },
  { name: "Grupo Figue", sector: "Corporativo", group: "Empresas" },
  { name: "Clínica Dental Cyty Dent Plus", sector: "Salud Dental", group: "Empresas" },
  { name: "Won Motors S.A.", sector: "Automotriz", group: "Empresas" },
] as const;

export const ALLIED_CLINICS = [
  { name: "Clínica UGA", city: "Valera", tag: "Centro Hospitalario" },
  { name: "Centro Clínico de Cirugía JGH", city: "Valera", tag: "Cirugía Especializada" },
  { name: "Centro Médico Las Acacias", city: "Valera", tag: "Atención Integral" },
  { name: "Centro Médico Quirúrgico Carvajal C.A.", city: "Carvajal", tag: "Quirófano & Hospitalización" },
  { name: "Laboratorio de Microbiología Rosa Mística", city: "Valera", tag: "Microbiología & Análisis" },
  { name: "Rehabilser", city: "Valera", tag: "Fisioterapia & Rehabilitación" },
  { name: "Laboratorio Clínico Ramar", city: "Valera", tag: "Laboratorio de Rutina" },
  { name: "Óptica en Línea", city: "Valera", tag: "Salud Visual" },
  { name: "Grupo Odontológico Torres (GOT)", city: "Valera", tag: "Odontología Especializada" },
  { name: "Centro Ocular Corredor", city: "Valera", tag: "Oftalmología Avanzada" },
  { name: "Anhelab C.A. Laboratorio Clínico", city: "Valera", tag: "Pruebas Especiales" },
] as const;

export const DOCTORS = [
  { id: "1", name: "Dra. Marian Canelón", specialty: "Medicina General", category: "Medicina General", photoId: "photo-1594824813571-24a69832266a" },
  { id: "2", name: "Dr. Rafael Uzcátegui", specialty: "Medicina General", category: "Medicina General", photoId: "photo-1622253692010-333f2da6031d" },
  { id: "3", name: "Dra. Geraimar Avendaño", specialty: "Medicina General", category: "Medicina General", photoId: "photo-1559839734-2b71ea197ec2" },
  { id: "4", name: "Dra. Karla Andrade", specialty: "Medicina General", category: "Medicina General", photoId: "photo-1651008376811-b90baee60c1f" },
  { id: "5", name: "Dra. Amelia Torres", specialty: "Medicina General", category: "Medicina General", photoId: "photo-1527613426441-4da17471b66d" },
  { id: "6", name: "Dra. Keila Abreu", specialty: "Pediatría", category: "Pediatría", photoId: "photo-1576091160399-112ba8d25d1d" },
  { id: "7", name: "Dra. Crisdelis Cobarrubia", specialty: "Pediatría", category: "Pediatría", photoId: "photo-1582750433449-648ed127bb54" },
  { id: "8", name: "Dra. Norelvis Anselmi", specialty: "Pediatría", category: "Pediatría", photoId: "photo-1614608682850-e04149611416" },
  { id: "9", name: "Dra. Yaritza Araujo", specialty: "Pediatría", category: "Pediatría", photoId: "photo-1551836022-d5d88e9218df" },
  { id: "10", name: "Dra. Kelly Santos", specialty: "Neonatólogo-Pediatra", category: "Pediatría", photoId: "photo-1594824813571-24a69832266a" },
  { id: "11", name: "Dr. Rubén Quille", specialty: "Cirugía Pediátrica", category: "Pediatría", photoId: "photo-1537368910025-700350fe46c7" },
  { id: "12", name: "Dr. Douglas Olivero", specialty: "Neumonólogo Infantil", category: "Pediatría", photoId: "photo-1622253692010-333f2da6031d" },
  { id: "13", name: "Dr. Nilo Valbuena", specialty: "Cardiología", category: "Cardiología", photoId: "photo-1622253692010-333f2da6031d" },
  { id: "14", name: "Dra. Anabel Cols", specialty: "Cardiología", category: "Cardiología", photoId: "photo-1559839734-2b71ea197ec2" },
  { id: "15", name: "Dr. Juan Parada", specialty: "Cirujano Cardiovascular", category: "Cardiología", photoId: "photo-1537368910025-700350fe46c7" },
  { id: "16", name: "Dr. Jorge Graterol", specialty: "Traumatología", category: "Traumatología", photoId: "photo-1612349317150-e413f6a5b16d" },
  { id: "17", name: "Dra. Neyarit Díaz", specialty: "Cirugía General", category: "Cirugía", photoId: "photo-1651008376811-b90baee60c1f" },
  { id: "18", name: "Dr. Oswaldo Guzmán", specialty: "Cirugía General", category: "Cirugía", photoId: "photo-1537368910025-700350fe46c7" },
  { id: "19", name: "Dra. Roshlin Riascos", specialty: "Cirugía General", category: "Cirugía", photoId: "photo-1594824813571-24a69832266a" },
  { id: "20", name: "Dra. Dayana Paredes", specialty: "Ginecología y Obstetricia", category: "Ginecología", photoId: "photo-1559839734-2b71ea197ec2" },
  { id: "21", name: "Dra. Yuly Peña", specialty: "Ginecología", category: "Ginecología", photoId: "photo-1582750433449-648ed127bb54" },
  { id: "22", name: "Dra. Ana Romero", specialty: "Ginecología", category: "Ginecología", photoId: "photo-1527613426441-4da17471b66d" },
  { id: "23", name: "Dra. Karla Bencomo", specialty: "Ginecología", category: "Ginecología", photoId: "photo-1651008376811-b90baee60c1f" },
  { id: "24", name: "Dr. Andrés Martínez", specialty: "Ginecología", category: "Ginecología", photoId: "photo-1622253692010-333f2da6031d" },
  { id: "25", name: "Dra. Luisel Flores", specialty: "Ginecología", category: "Ginecología", photoId: "photo-1576091160399-112ba8d25d1d" },
  { id: "26", name: "Dra. Kellim Gómez", specialty: "Medicina Interna", category: "Medicina Interna", photoId: "photo-1594824813571-24a69832266a" },
  { id: "27", name: "Dra. Magly Ruíz", specialty: "Medicina Interna", category: "Medicina Interna", photoId: "photo-1527613426441-4da17471b66d" },
  { id: "28", name: "Dr. Rafael Abreu", specialty: "Medicina Ocupacional", category: "Otras Especialidades", photoId: "photo-1537368910025-700350fe46c7" },
  { id: "29", name: "Dr. Luis Pimentel", specialty: "Neurocirujano", category: "Otras Especialidades", photoId: "photo-1612349317150-e413f6a5b16d" },
  { id: "30", name: "Dra. Alcira Corredor", specialty: "Oftalmología", category: "Otras Especialidades", photoId: "photo-1559839734-2b71ea197ec2" },
  { id: "31", name: "Dra. Martha Corredor", specialty: "Oftalmología", category: "Otras Especialidades", photoId: "photo-1582750433449-648ed127bb54" },
  { id: "32", name: "Dra. Vanessa Buitrago", specialty: "Oftalmología", category: "Otras Especialidades", photoId: "photo-1651008376811-b90baee60c1f" },
  { id: "33", name: "Dr. Pedro Armando González", specialty: "Urología", category: "Otras Especialidades", photoId: "photo-1622253692010-333f2da6031d" },
  { id: "34", name: "Dra. Sofía Carrillo", specialty: "Gastroenterología", category: "Otras Especialidades", photoId: "photo-1576091160399-112ba8d25d1d" },
  { id: "35", name: "Yuliana Carrillo Esposito", specialty: "Gastroenterología", category: "Otras Especialidades", photoId: "photo-1594824813571-24a69832266a" },
  { id: "36", name: "Dra. Rosaura Trejo", specialty: "Nefrología", category: "Otras Especialidades", photoId: "photo-1527613426441-4da17471b66d" },
  { id: "37", name: "Dra. Josefa Esposito", specialty: "Nefrología", category: "Otras Especialidades", photoId: "photo-1559839734-2b71ea197ec2" },
  { id: "38", name: "Dr. Germán Cols", specialty: "Neurología", category: "Otras Especialidades", photoId: "photo-1537368910025-700350fe46c7" },
  { id: "39", name: "Dra. Isabel Victora", specialty: "Neurología", category: "Otras Especialidades", photoId: "photo-1651008376811-b90baee60c1f" },
  { id: "40", name: "Dra. Mariela Chiquito", specialty: "Otorrinolaringología", category: "Otras Especialidades", photoId: "photo-1582750433449-648ed127bb54" },
  { id: "41", name: "Dr. Arturo Licitra", specialty: "Otorrinolaringología", category: "Otras Especialidades", photoId: "photo-1612349317150-e413f6a5b16d" },
  { id: "42", name: "Dra. Enid Pérez", specialty: "Neumonólogo de Adultos", category: "Otras Especialidades", photoId: "photo-1594824813571-24a69832266a" },
  { id: "43", name: "Psicóloga Nataly Juárez", specialty: "Psicología", category: "Otras Especialidades", photoId: "photo-1576091160399-112ba8d25d1d" },
  { id: "44", name: "Psicóloga Brisneidy Segovia", specialty: "Psicología", category: "Otras Especialidades", photoId: "photo-1527613426441-4da17471b66d" },
  { id: "45", name: "Lcda. Rudy Gonzales", specialty: "Nutricionista", category: "Otras Especialidades", photoId: "photo-1559839734-2b71ea197ec2" },
  { id: "46", name: "Dra. Fátima Capozzoli", specialty: "Médico Ecografista", category: "Otras Especialidades", photoId: "photo-1651008376811-b90baee60c1f" },
  { id: "47", name: "Dra. Ana Menolascina", specialty: "Médico Microbiólogo", category: "Otras Especialidades", photoId: "photo-1582750433449-648ed127bb54" },
  { id: "48", name: "Grupo Odontológico Torres (GOT)", specialty: "Odontología Integral", category: "Otras Especialidades", photoId: "photo-1606811841689-23dfddce3e95" },
] as const;

