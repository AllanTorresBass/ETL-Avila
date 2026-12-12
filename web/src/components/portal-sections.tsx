import {
  CalendarDays,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Receipt,
  UsersRound,
} from "lucide-react";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS } from "@/lib/cita-data";
import type { ClientPortal } from "@/lib/client-portal-data";
import { DOCUMENT_TYPE_LABELS } from "@/lib/db";
import { formatAccount, formatDateEs, formatInvoiceNumber, formatMoney } from "@/lib/format";

const SECTION_LIMIT = 12;

function Section({
  id,
  title,
  count,
  icon: Icon,
  children,
}: {
  id: string;
  title: string;
  count?: number;
  icon: typeof CalendarDays;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-4 rounded-3xl border border-border bg-card p-5 sm:p-6">
      <h2 id={`${id}-title`} className="flex items-center gap-2.5 text-lg font-medium tracking-tight">
        <Icon className="size-5 text-info" aria-hidden="true" />
        {title}
        {count != null ? (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
            {count}
          </span>
        ) : null}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">{children}</p>;
}

function More({ shown, total }: { shown: number; total: number }) {
  if (total <= shown) return null;
  return (
    <p className="mt-3 text-xs text-muted-foreground">
      Mostrando {shown} de {total}. Pide el resto en la clínica.
    </p>
  );
}

const STATUS_TONE: Record<string, string> = {
  solicitada: "bg-warning-soft text-warning",
  confirmada: "bg-success-soft text-success",
  realizada: "bg-muted text-muted-foreground",
  cancelada: "bg-danger-soft text-danger",
  no_asistio: "bg-danger-soft text-danger",
};

export function PortalSections({ portal }: { portal: ClientPortal }) {
  const { person, citas, facturas, authorizations, estudios, documents, family } = portal;
  const firstName = person.fullName?.trim().split(/\s+/)[0] ?? "";
  const relatives = [...family.titulares, ...family.beneficiaries];

  const nav = [
    { href: "#citas", label: "Citas" },
    { href: "#facturas", label: "Facturas" },
    { href: "#autorizaciones", label: "Autorizaciones" },
    { href: "#estudios", label: "Estudios" },
    { href: "#documentos", label: "Documentos" },
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-hero px-6 py-7 text-hero-foreground sm:px-8">
        <p className="text-xs font-medium tracking-wider text-[#9ed4ff] uppercase">Bienvenido{firstName ? "" : ""}</p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-balance">
          {firstName ? `Hola, ${firstName}` : "Hola"}
        </h1>
        <dl className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-white/70">Nombre</dt>
            <dd className="font-medium">{person.fullName ?? "Sin nombre"}</dd>
          </div>
          <div>
            <dt className="text-white/70">Documento</dt>
            <dd className="font-medium">{person.identityLine}</dd>
          </div>
          {person.birthDate ? (
            <div>
              <dt className="text-white/70">Fecha de nacimiento</dt>
              <dd className="font-medium">{formatDateEs(person.birthDate)}</dd>
            </div>
          ) : null}
          {person.phone ? (
            <div>
              <dt className="text-white/70">Teléfono</dt>
              <dd className="font-medium">{person.phone}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      <nav aria-label="Secciones" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {nav.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            {item.label}
          </a>
        ))}
      </nav>

      <Section id="citas" title="Mis citas" count={citas.length} icon={CalendarDays}>
        {citas.length === 0 ? (
          <Empty>No tienes citas registradas.</Empty>
        ) : (
          <ul className="space-y-2.5">
            {citas.slice(0, SECTION_LIMIT).map((cita) => (
              <li key={cita.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium capitalize">{cita.day_label}</p>
                  <p className="text-sm text-muted-foreground">
                    {cita.time_label} a {cita.end_label} · {CITA_PLACE_LABELS[cita.place]}
                  </p>
                  {cita.exam_label || cita.estudio_tipo_name ? (
                    <p className="mt-1 text-sm">{cita.exam_label ?? cita.estudio_tipo_name}</p>
                  ) : null}
                  {cita.medico_name ? <p className="text-sm text-muted-foreground">{cita.medico_name}</p> : null}
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_TONE[cita.status] ?? "bg-muted text-muted-foreground"}`}>
                  {CITA_STATUS_LABELS[cita.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
        <More shown={Math.min(citas.length, SECTION_LIMIT)} total={citas.length} />
      </Section>

      <Section id="facturas" title="Mis facturas" count={facturas.length} icon={Receipt}>
        {facturas.length === 0 ? (
          <Empty>Aún no hay facturas asociadas a ti.</Empty>
        ) : (
          <ul className="space-y-2.5">
            {facturas.slice(0, SECTION_LIMIT).map((factura) => (
              <li key={factura.id} className="rounded-2xl border border-border px-4 py-3">
                <p className="font-medium">{factura.title}</p>
                <p className="text-sm text-muted-foreground">
                  {[factura.account ? formatAccount(factura.account) : null, factura.roles.join(", ")]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        )}
        <More shown={Math.min(facturas.length, SECTION_LIMIT)} total={facturas.length} />
      </Section>

      <Section id="autorizaciones" title="Mis autorizaciones" count={portal.authTotal} icon={ClipboardCheck}>
        {authorizations.length === 0 ? (
          <Empty>No hay autorizaciones registradas.</Empty>
        ) : (
          <ul className="space-y-2.5">
            {authorizations.slice(0, SECTION_LIMIT).map((auth) => (
              <li key={auth.id} className="rounded-2xl border border-border px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium">{auth.service ?? "Servicio autorizado"}</p>
                  <p className="text-sm tabular-nums text-muted-foreground">{formatDateEs(auth.date)}</p>
                </div>
                {auth.provider ? <p className="text-sm text-muted-foreground">{auth.provider}</p> : null}
                {auth.authorizedAmount != null ? (
                  <p className="mt-1 text-sm">
                    Autorizado: <span className="font-medium tabular-nums">{formatMoney(auth.authorizedAmount)}</span>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <More shown={Math.min(authorizations.length, SECTION_LIMIT)} total={portal.authTotal} />
      </Section>

      <Section id="estudios" title="Mis estudios" count={estudios.length} icon={FlaskConical}>
        {estudios.length === 0 ? (
          <Empty>No hay estudios registrados.</Empty>
        ) : (
          <ul className="space-y-2.5">
            {estudios.slice(0, SECTION_LIMIT).map((estudio) => (
              <li key={estudio.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{estudio.labels.join(", ") || "Estudio"}</p>
                  <p className="text-sm text-muted-foreground">{formatDateEs(estudio.issueDate)}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    estudio.hasResult ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {estudio.hasResult ? "Con resultado" : "Sin resultado aún"}
                </span>
              </li>
            ))}
          </ul>
        )}
        <More shown={Math.min(estudios.length, SECTION_LIMIT)} total={estudios.length} />
      </Section>

      <Section id="documentos" title="Mis documentos" count={documents.length} icon={FileText}>
        {documents.length === 0 ? (
          <Empty>No hay documentos cargados.</Empty>
        ) : (
          <ul className="space-y-2.5">
            {documents.slice(0, 30).map((doc) => (
              <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType}</p>
                  <p className="text-sm text-muted-foreground">
                    {[doc.invoiceNumber ? `Factura ${formatInvoiceNumber(doc.invoiceNumber)}` : null, doc.pageIndex != null ? `Página ${doc.pageIndex}` : null]
                      .filter(Boolean)
                      .join(" · ") || "Sin factura asociada"}
                  </p>
                </div>
                {doc.uploaded ? (
                  <a
                    href={`/api/portal/documento/${doc.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium text-brand outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Ver
                    <span className="sr-only">: {DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType}</span>
                  </a>
                ) : (
                  <span className="text-xs text-muted-foreground">No disponible</span>
                )}
              </li>
            ))}
          </ul>
        )}
        <More shown={Math.min(documents.length, 30)} total={documents.length} />
      </Section>

      {relatives.length > 0 ? (
        <Section id="familia" title="Mi grupo familiar" count={relatives.length} icon={UsersRound}>
          <ul className="space-y-2">
            {relatives.map((relative) => (
              <li key={relative.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-border px-4 py-3">
                <span className="font-medium">{relative.name}</span>
                {relative.parentesco ? <span className="text-sm text-muted-foreground">{relative.parentesco}</span> : null}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Solo ves los nombres. Cada persona entra a su propio portal para ver su información.
          </p>
        </Section>
      ) : null}
    </div>
  );
}
