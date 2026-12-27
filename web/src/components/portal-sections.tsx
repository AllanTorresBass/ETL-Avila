import Link from "next/link";
import {
  CalendarClock,
  CalendarDays,
  Cake,
  ChevronRight,
  ClipboardCheck,
  FileText,
  FlaskConical,
  IdCard,
  MapPin,
  Phone,
  Receipt,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { CITA_PLACE_LABELS, CITA_STATUS_LABELS } from "@/lib/cita-labels";
import type { ClientPortal } from "@/lib/client-portal-data";
import { DOCUMENT_TYPE_LABELS } from "@/lib/db";
import { formatAccount, formatDateEs, formatInvoiceNumber, formatMoney } from "@/lib/format";
import { PortalDocuments } from "@/components/portal-documents";
import { PortalInvoiceCard, type InvoiceDoc } from "@/components/portal-invoice-card";
import { PortalTabs, type PortalTabId, type PortalTabItem } from "@/components/portal-tabs";

const STATUS_TONE: Record<string, string> = {
  solicitada: "bg-warning-soft text-warning",
  confirmada: "bg-success-soft text-success",
  realizada: "bg-muted text-muted-foreground",
  cancelada: "bg-danger-soft text-danger",
  no_asistio: "bg-danger-soft text-danger",
};

function titleCase(value: string | null | undefined) {
  if (!value) return "";
  return value.toLocaleLowerCase("es").replace(/(^|\s)(\p{L})/gu, (_, space: string, letter: string) => space + letter.toLocaleUpperCase("es"));
}

function initials(value: string | null | undefined) {
  const words = (value ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length > 2 ? 2 : 1][0] : "";
  return (first + last).toLocaleUpperCase("es");
}

function normalize(value: string) {
  return value.replace(/\s+/g, "").toUpperCase();
}

function PanelHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-4">
      <h2 className="text-xl font-medium tracking-tight text-balance">{title}</h2>
      {description ? <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{description}</p> : null}
    </header>
  );
}

function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="max-w-sm space-y-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground text-pretty">{children}</p>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium ${STATUS_TONE[status] ?? "bg-muted text-muted-foreground"}`}>
      {CITA_STATUS_LABELS[status as keyof typeof CITA_STATUS_LABELS] ?? status}
    </span>
  );
}

type Cita = ClientPortal["citas"][number];

function CitaRow({ cita, hasPublishedPlan }: { cita: Cita; hasPublishedPlan: boolean }) {
  const detail = cita.exam_label ?? cita.estudio_tipo_name;
  return (
    <li>
      <Link
        href={`/portal/citas/${cita.id}`}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-background/40 p-3.5 outline-none transition-colors hover:border-ring/50 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-muted py-2 text-center">
          <span className="text-base leading-none font-semibold tabular-nums">{cita.time_label}</span>
          <span className="mt-1 text-[11px] leading-none text-muted-foreground tabular-nums">{cita.end_label}</span>
        </div>
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-medium first-letter:uppercase">{formatDateEs(cita.day_label)}</p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {CITA_PLACE_LABELS[cita.place]}
          </p>
          {detail || cita.medico_name ? (
            <p className="text-sm text-pretty">{[detail, cita.medico_name].filter(Boolean).join(" · ")}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2 max-sm:basis-full max-sm:pl-20">
          {hasPublishedPlan ? (
            <span className="inline-flex shrink-0 items-center rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
              Plan publicado
            </span>
          ) : null}
          <StatusPill status={cita.status} />
          <span className="inline-flex items-center gap-0.5 text-xs font-medium text-brand">
            Abrir cita
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </li>
  );
}

function Hero({ portal, nextCita }: { portal: ClientPortal; nextCita: Cita | null }) {
  const { person } = portal;
  const fullName = titleCase(person.fullName);
  const firstName = fullName.split(/\s+/)[0] ?? "";

  const facts: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: IdCard, label: "Documento", value: person.identityLine },
    ...(person.birthDate ? [{ icon: Cake, label: "Fecha de nacimiento", value: formatDateEs(person.birthDate) }] : []),
    ...(person.phone ? [{ icon: Phone, label: "Teléfono", value: person.phone }] : []),
    ...(person.address ? [{ icon: MapPin, label: "Dirección", value: person.address }] : []),
  ];

  return (
    <section
      aria-labelledby="portal-greeting"
      className="rise-in grid gap-6 rounded-[2rem] bg-hero p-6 text-hero-foreground sm:p-8 lg:grid-cols-[1.25fr_1fr] lg:items-stretch"
    >
      <div className="flex flex-col justify-center gap-6">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="grid size-14 shrink-0 place-items-center rounded-full bg-hero-foreground/10 text-lg font-semibold ring-1 ring-hero-foreground/20"
          >
            {initials(person.fullName)}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wider text-hero-foreground/70 uppercase">Bienvenido</p>
            <h1 id="portal-greeting" className="truncate text-3xl font-medium tracking-tight sm:text-4xl">
              {firstName ? `Hola, ${firstName}` : "Hola"}
            </h1>
          </div>
        </div>
        <div>
          {fullName ? <p className="mb-3 text-sm text-hero-foreground/80">{fullName}</p> : null}
          <dl className="flex flex-wrap gap-2">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-2 rounded-full bg-hero-foreground/10 py-1.5 pr-4 pl-3 text-sm">
                <Icon className="size-4 shrink-0 text-hero-foreground/70" aria-hidden="true" />
                <dt className="sr-only">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <aside
        aria-label="Tu próxima cita"
        className="flex flex-col justify-between gap-4 rounded-3xl bg-hero-foreground/10 p-5 ring-1 ring-hero-foreground/15"
      >
        <p className="flex items-center gap-2 text-xs font-medium tracking-wider text-hero-foreground/70 uppercase">
          <CalendarClock className="size-4" aria-hidden="true" />
          Tu próxima cita
        </p>
        {nextCita ? (
          <Link
            href={`/portal/citas/${nextCita.id}`}
            className="flex flex-1 flex-col justify-between gap-4 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-hero-foreground/40"
          >
            <div>
              <p className="text-lg font-medium first-letter:uppercase">{formatDateEs(nextCita.day_label)}</p>
              <p className="text-3xl font-semibold tracking-tight tabular-nums">
                {nextCita.time_label}
                <span className="ml-2 text-base font-normal text-hero-foreground/70">a {nextCita.end_label}</span>
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-hero-foreground/80">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                {CITA_PLACE_LABELS[nextCita.place]}
              </p>
              {nextCita.exam_label || nextCita.estudio_tipo_name || nextCita.medico_name ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-hero-foreground/80">
                  <Stethoscope className="size-3.5 shrink-0" aria-hidden="true" />
                  {[nextCita.exam_label ?? nextCita.estudio_tipo_name, nextCita.medico_name].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-3">
              <StatusPill status={nextCita.status} />
              <span className="inline-flex items-center gap-0.5 text-xs font-medium text-hero-foreground">
                Abrir cita
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        ) : (
          <div>
            <p className="text-lg font-medium">Sin citas próximas</p>
            <p className="mt-1 text-sm text-hero-foreground/80 text-pretty">
              Cuando la clínica agende una cita para ti, la verás aquí.
            </p>
          </div>
        )}
      </aside>
    </section>
  );
}

export function PortalSections({ portal }: { portal: ClientPortal }) {
  const { upcomingCitas, historyCitas, nextCita, facturas, authorizations, estudios, deskResults, documents, family } = portal;
  const publishedPlanIds = new Set(portal.publishedPlanCitaIds);
  const relatives = [...family.titulares, ...family.beneficiaries];
  const citasCount = upcomingCitas.length + historyCitas.length;
  const estudiosCount = estudios.length + deskResults.length;
  const estudiosWithResult = estudios.filter((e) => e.hasResult).length + deskResults.length;

  // Invoice titles are shown as "FACT 123" while documents carry the raw number, so both sides are normalized the same way.
  const documentsByInvoice = new Map<string, InvoiceDoc[]>();
  for (const doc of documents) {
    if (!doc.invoiceNumber) continue;
    const key = normalize(formatInvoiceNumber(doc.invoiceNumber));
    const list = documentsByInvoice.get(key) ?? [];
    list.push({
      id: doc.id,
      type: doc.documentType,
      label: DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType,
      uploaded: doc.uploaded,
      pageIndex: doc.pageIndex,
    });
    documentsByInvoice.set(key, list);
  }

  const citasPanel = (
    <>
      <PanelHeader title="Mis citas" description="Tus próximas visitas y el historial de las anteriores. Toca una cita para ver el detalle." />
      {citasCount === 0 ? (
        <EmptyState icon={CalendarDays} title="Aún no tienes citas">
          Cuando la clínica agende una cita para ti, aparecerá aquí con su día, hora y lugar.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {upcomingCitas.length > 0 ? (
            <section aria-labelledby="citas-proximas">
              <h3 id="citas-proximas" className="mb-2.5 text-sm font-medium text-muted-foreground">
                Próximas
              </h3>
              <ul className="space-y-2.5">
                {upcomingCitas.map((cita) => (
                  <CitaRow key={cita.id} cita={cita} hasPublishedPlan={publishedPlanIds.has(cita.id)} />
                ))}
              </ul>
            </section>
          ) : null}
          {historyCitas.length > 0 ? (
            <section aria-labelledby="citas-historial">
              <h3 id="citas-historial" className="mb-2.5 text-sm font-medium text-muted-foreground">
                Historial
              </h3>
              <ul className="space-y-2.5">
                {historyCitas.map((cita) => (
                  <CitaRow key={cita.id} cita={cita} hasPublishedPlan={publishedPlanIds.has(cita.id)} />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </>
  );

  const facturasPanel = (
    <>
      <PanelHeader title="Mis facturas" description="Facturas asociadas a ti y los documentos de cada una." />
      {facturas.length === 0 ? (
        <EmptyState icon={Receipt} title="Aún no hay facturas">
          Las facturas asociadas a ti aparecerán aquí cuando la clínica las registre.
        </EmptyState>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {facturas.map((factura) => {
            const meta = [factura.account ? formatAccount(factura.account) : null, factura.roles.join(", ")]
              .filter(Boolean)
              .join(" · ");
            return (
              <PortalInvoiceCard
                key={factura.id}
                title={factura.title}
                meta={meta}
                docs={documentsByInvoice.get(normalize(factura.title)) ?? []}
              />
            );
          })}
        </ul>
      )}
    </>
  );

  const documentsPanel = (
    <>
      <PanelHeader title="Mis documentos" description="Agrupados por factura. Toca una factura para ver sus archivos." />
      {documents.length === 0 ? (
        <EmptyState icon={FileText} title="No hay documentos cargados">
          Tus informes, comprobantes y facturas fiscales aparecerán aquí cuando se carguen.
        </EmptyState>
      ) : (
        <PortalDocuments documents={documents} />
      )}
    </>
  );

  const estudiosPanel = (
    <>
      <PanelHeader title="Mis estudios" description="Estudios de tus facturas y resultados que la clínica cargó para ti." />
      {estudiosCount === 0 ? (
        <EmptyState icon={FlaskConical} title="No hay estudios registrados">
          Cuando te hagan un estudio, verás aquí su fecha y si el resultado ya está listo.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {deskResults.length > 0 ? (
            <section aria-labelledby="estudios-resultados">
              <h3 id="estudios-resultados" className="mb-2.5 text-sm font-medium text-muted-foreground">
                Resultados de la clínica
              </h3>
              <ul className="space-y-2.5">
                {deskResults.map((result) => (
                  <li key={result.resultadoId}>
                    <Link
                      href={`/portal/citas/${result.citaId}`}
                      className="flex items-center gap-4 rounded-2xl border border-border bg-background/40 p-3.5 outline-none transition-colors hover:border-ring/50 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-info">
                        <FlaskConical className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{result.examLabel ?? result.estudioTipoName}</p>
                        <p className="text-sm text-muted-foreground">{formatDateEs(result.dayLabel)}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center rounded-full bg-success-soft px-3 py-1 text-xs font-medium text-success">
                        Con resultado
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {estudios.length > 0 ? (
            <section aria-labelledby="estudios-facturas">
              {deskResults.length > 0 ? (
                <h3 id="estudios-facturas" className="mb-2.5 text-sm font-medium text-muted-foreground">
                  Estudios de facturas
                </h3>
              ) : null}
              <ul className="space-y-2.5">
                {estudios.map((estudio) => (
                  <li key={estudio.id} className="flex items-center gap-4 rounded-2xl border border-border bg-background/40 p-3.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-info">
                      <FlaskConical className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{estudio.labels.join(", ") || "Estudio"}</p>
                      <p className="text-sm text-muted-foreground">{formatDateEs(estudio.issueDate)}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium ${
                        estudio.hasResult ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {estudio.hasResult ? "Con resultado" : "Sin resultado aún"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </>
  );

  const authorizationsPanel = (
    <>
      <PanelHeader title="Mis autorizaciones" description="Servicios que tu seguro ha autorizado." />
      {authorizations.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No hay autorizaciones registradas">
          Las autorizaciones de tu seguro aparecerán aquí con el servicio, el proveedor y el monto.
        </EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {authorizations.map((auth) => (
            <li key={auth.id} className="rounded-2xl border border-border bg-background/40 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-medium">{auth.service ?? "Servicio autorizado"}</p>
                <p className="text-sm text-muted-foreground tabular-nums">{formatDateEs(auth.date)}</p>
              </div>
              {auth.provider ? <p className="text-sm text-muted-foreground">{auth.provider}</p> : null}
              {auth.authorizedAmount != null ? (
                <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-success-soft px-3 py-1 text-sm text-success">
                  Autorizado
                  <span className="font-semibold tabular-nums">{formatMoney(auth.authorizedAmount)}</span>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );

  const familyPanel = (
    <>
      <PanelHeader title="Mi grupo familiar" description="Solo ves los nombres. Cada persona entra a su propio portal para ver su información." />
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {relatives.map((relative) => (
          <li key={relative.id} className="flex items-center gap-3 rounded-2xl border border-border bg-background/40 p-3.5">
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
              {initials(relative.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium">{titleCase(relative.name)}</p>
              {relative.parentesco ? <p className="text-sm text-muted-foreground capitalize">{relative.parentesco}</p> : null}
            </div>
          </li>
        ))}
      </ul>
    </>
  );

  const items: PortalTabItem[] = [
    {
      id: "citas",
      label: "Citas",
      count: citasCount,
      hint: upcomingCitas.length > 0 ? `${upcomingCitas.length} ${upcomingCitas.length === 1 ? "próxima" : "próximas"}` : undefined,
      panel: citasPanel,
    },
    { id: "facturas", label: "Facturas", count: facturas.length, panel: facturasPanel },
    { id: "documentos", label: "Documentos", count: documents.length, panel: documentsPanel },
    {
      id: "estudios",
      label: "Estudios",
      count: estudiosCount,
      hint: estudiosWithResult > 0 ? `${estudiosWithResult} con resultado` : undefined,
      panel: estudiosPanel,
    },
    { id: "autorizaciones", label: "Autorizaciones", count: portal.authTotal, panel: authorizationsPanel },
    ...(relatives.length > 0
      ? [{ id: "familia" as const, label: "Familia", count: relatives.length, panel: familyPanel }]
      : []),
  ];

  const defaultTab: PortalTabId = items.find((item) => item.count > 0)?.id ?? "citas";

  return (
    <div className="space-y-5">
      <Hero portal={portal} nextCita={nextCita} />
      <PortalTabs items={items} defaultTab={defaultTab} />
    </div>
  );
}
