import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ClientAccessCard } from "@/components/client-access-card";
import { PersonaDossierTabs, PersonaSummary } from "@/components/persona-dossier";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import {
  getPersonaDetail,
  getPersonaPageTitle,
  resolvePersonaDefaultTab,
} from "@/lib/persona-data";
import { listCitasForPerson, orderCitasForDossier } from "@/lib/cita-data";
import { listMesaResultadosForPerson } from "@/lib/estudio-desk-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const title = await getPersonaPageTitle(id);
  if (!title) return { title: "Persona · Ávila GPS" };
  return { title: `${title} · Personas · Ávila GPS` };
}

export default async function PersonaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ authPage?: string; tab?: string }>;
}) {
  const user = await requirePermission("personas.read");
  const { id } = await params;
  const sp = await searchParams;
  const detail = await getPersonaDetail(id, sp.authPage);
  if (!detail) notFound();
  const citas = can(user.permissions, "citas.read") ? orderCitasForDossier(await listCitasForPerson(id)) : undefined;
  const mesaResultados = can(user.permissions, "estudios.read")
    ? await listMesaResultadosForPerson(user, id)
    : [];

  const defaultTab = resolvePersonaDefaultTab(sp.tab, detail);
  const crumbLabel =
    detail.person.full_name?.trim() || detail.person.identity_number || "Persona";

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { href: "/inicio", label: "Inicio" },
          { href: "/personas", label: "Personas" },
          { label: crumbLabel },
        ]}
      />

      <PersonaSummary detail={detail} personId={id} />

      {can(user.permissions, "users.manage") || can(user.permissions, "citas.manage") ? (
        <ClientAccessCard
          personId={id}
          fullName={detail.person.full_name}
          identityNumber={detail.person.identity_number}
          identityType={detail.person.identity_type}
        />
      ) : null}

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-3xl border border-border bg-muted/40" />
        }
      >
        <PersonaDossierTabs
          detail={detail}
          personId={id}
          defaultTab={defaultTab}
          citas={citas}
          mesaResultados={mesaResultados}
        />
      </Suspense>
    </div>
  );
}
