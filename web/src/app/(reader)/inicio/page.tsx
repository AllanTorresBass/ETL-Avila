import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Search } from "lucide-react";
import { listCitasForDay, todayInCaracas } from "@/lib/cita-data";
import { getEtlData } from "@/lib/dashboard-data";
import { listPendingOrdenItems } from "@/lib/estudio-orden-data";
import { CITAS, DOCUMENTOS, FACTURAS, NEGOCIO, NUEVA_CITA, PERSONAS, POR_CONFIRMAR, canSee } from "@/lib/navigation";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Inicio · Ávila GPS",
  description: "Busca personas, abre facturas y mira qué necesita tu atención hoy.",
};

export const dynamic = "force-dynamic";

const n = (v: number) => v.toLocaleString("es-VE");

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("es-VE", { hour: "numeric", hour12: false, timeZone: "America/Caracas" }).format(new Date()),
  );
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

type Attention = { id: string; text: string; action: string; href: string };

async function loadSummary() {
  try {
    const data = await getEtlData();
    return { data, failed: data.failures.length > 0 };
  } catch {
    return { data: null, failed: true };
  }
}

export default async function InicioPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const { data, failed } = await loadSummary();
  const firstName = user.fullName?.trim().split(/\s+/)[0];
  const canReview = canSee(user.permissions, POR_CONFIRMAR);
  const canBook = canSee(user.permissions, NUEVA_CITA);
  const canSeeAgenda = canSee(user.permissions, CITAS);
  const canSeePeople = canSee(user.permissions, PERSONAS);
  const canSeeFacturas = canSee(user.permissions, FACTURAS);
  const canSeeDocumentos = canSee(user.permissions, DOCUMENTOS);
  const canSeePanels = canSee(user.permissions, NEGOCIO);

  const attention: Attention[] = [];
  if (data) {
    const { counts, kpi } = data;
    if (canReview && kpi.openReviews > 0) {
      attention.push({
        id: "reviews",
        text: `${n(kpi.openReviews)} ${kpi.openReviews === 1 ? "caso espera" : "casos esperan"} tu decisión`,
        action: "Revisar casos",
        href: POR_CONFIRMAR.href,
      });
    }
    if (canSeeDocumentos && counts.failed > 0) {
      attention.push({
        id: "failed",
        text: `${n(counts.failed)} ${counts.failed === 1 ? "documento no se pudo guardar" : "documentos no se pudieron guardar"}`,
        action: "Ver documentos",
        href: "/documentos?upload_status=failed",
      });
    }
    if (canSeeFacturas && kpi.invoicesNoTitular > 0) {
      attention.push({
        id: "no-titular",
        text: `${n(kpi.invoicesNoTitular)} ${kpi.invoicesNoTitular === 1 ? "factura aún no tiene titular" : "facturas aún no tienen titular"}`,
        action: "Ver facturas",
        href: "/facturas?has_titular=0",
      });
    }
  }

  if (canSeeAgenda) {
    try {
      const [{ rows }, pending] = await Promise.all([listCitasForDay(todayInCaracas()), listPendingOrdenItems()]);
      const solicitadas = rows.filter((row) => row.status === "solicitada").length;
      if (solicitadas > 0) {
        attention.push({
          id: "citas-solicitadas",
          text: `${n(solicitadas)} ${solicitadas === 1 ? "cita de hoy espera confirmación" : "citas de hoy esperan confirmación"}`,
          action: "Ver agenda",
          href: "/citas?estado=solicitada",
        });
      }
      if (pending.length > 0) {
        attention.push({
          id: "citas-ordenes",
          text: `${n(pending.length)} ${pending.length === 1 ? "estudio espera agenda" : "estudios esperan agenda"}`,
          action: "Por agendar",
          href: "/citas?panel=ordenes",
        });
      }
    } catch {
      // Keep Inicio usable when the agenda query is unavailable.
    }
  }

  const tasks = [
    { item: PERSONAS, title: "Buscar a una persona", text: "Encuentra a un titular o beneficiario por nombre o cédula.", count: data?.counts.persons, unit: "personas" },
    { item: FACTURAS, title: "Ver facturas", text: "Filtra por fecha, estado o persona y abre cada factura.", count: data?.counts.invoices, unit: "facturas" },
    { item: DOCUMENTOS, title: "Abrir documentos", text: "Consulta los archivos escaneados de cada caso.", count: data?.counts.documents, unit: "documentos" },
  ].filter(({ item }) => canSee(user.permissions, item));

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <section className="rise-in space-y-5" aria-labelledby="inicio-titulo">
        <div>
          <p className="text-sm text-muted-foreground">{greeting()}{firstName ? `, ${firstName}` : ""}</p>
          <h1 id="inicio-titulo" className="mt-1 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            ¿Qué quieres hacer hoy?
          </h1>
        </div>
        {canSeePeople ? (
          <form action="/personas" method="get" role="search" className="relative">
            <label htmlFor="inicio-busqueda" className="sr-only">
              Buscar una persona por nombre, cédula o RIF
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="inicio-busqueda"
              name="q"
              type="search"
              autoComplete="off"
              placeholder="Busca por nombre, cédula o RIF"
              className="h-14 w-full rounded-full border border-border bg-card pr-28 pl-13 text-base text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
            <button
              type="submit"
              className="absolute top-1/2 right-2 h-10 -translate-y-1/2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Buscar
            </button>
          </form>
        ) : null}
        {canSeeAgenda ? (
          <div className="flex flex-wrap items-center gap-3">
            {canBook ? (
              <Link
                href={NUEVA_CITA.href}
                className="btn-green-gradient inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <NUEVA_CITA.icon aria-hidden="true" className="size-4" />
                Agendar una cita
              </Link>
            ) : null}
            <Link
              href={CITAS.href}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium text-brand outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CITAS.icon aria-hidden="true" className="size-4" />
              Ver la agenda
            </Link>
          </div>
        ) : null}
      </section>

      <section className="rise-in space-y-3" style={{ "--i": 1 } as React.CSSProperties} aria-labelledby="atencion-titulo">
        <h2 id="atencion-titulo" className="text-lg font-semibold">
          Necesita tu atención
        </h2>
        {failed && !data ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            No pudimos cargar el resumen en este momento. Puedes seguir usando el menú y volver a intentarlo en unos minutos.
          </p>
        ) : attention.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-5">
            <CheckCircle2 aria-hidden="true" className="size-6 shrink-0 text-success" />
            <div>
              <p className="font-medium">Todo en orden por ahora</p>
              <p className="text-sm text-muted-foreground">No hay nada pendiente que requiera tu atención.</p>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {attention.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="flex min-h-16 items-center justify-between gap-4 px-5 py-3 outline-none hover:bg-secondary focus-visible:bg-secondary"
                >
                  <span className="text-sm font-medium text-foreground sm:text-base">{item.text}</span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-brand">
                    {item.action}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {failed && data ? (
          <p role="status" className="text-xs text-muted-foreground">
            Algunos datos del resumen no se pudieron cargar, así que las cifras podrían estar incompletas.
          </p>
        ) : null}
      </section>

      {tasks.length > 0 ? (
        <section className="rise-in space-y-3" style={{ "--i": 2 } as React.CSSProperties} aria-labelledby="atajos-titulo">
          <h2 id="atajos-titulo" className="text-lg font-semibold">
            Ir directo a
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {tasks.map(({ item, title, text, count, unit }) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex h-full flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors outline-none hover:border-brand/40 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="grid size-11 place-items-center rounded-2xl bg-brand/10 text-brand">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-base font-semibold text-foreground">{title}</span>
                      <span className="mt-1 block text-sm text-pretty text-muted-foreground">{text}</span>
                    </span>
                    <span className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{count != null ? `${n(count)} ${unit}` : "\u00a0"}</span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 text-brand transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {canSeePanels ? (
            <p className="pt-2 text-sm text-muted-foreground">
              ¿Buscas montos y tendencias? Abre el{" "}
              <Link href="/bi" className="font-medium text-brand underline-offset-4 hover:underline">
                resumen del negocio
              </Link>{" "}
              o el{" "}
              <Link href="/informe" className="font-medium text-brand underline-offset-4 hover:underline">
                informe
              </Link>
              .
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
