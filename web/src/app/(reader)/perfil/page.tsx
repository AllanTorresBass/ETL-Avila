import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessSummary } from "@/components/profile-access";
import { ProfileTabs, profileViewFrom } from "@/components/profile-nav";
import { PageHeader } from "@/components/page-header";
import { PasswordForm } from "@/components/profile-password-form";
import { ProfileForm, ProfileHero, QuickLinks, SignOutCard } from "@/components/profile-overview";
import { SessionList } from "@/components/profile-sessions";
import { getProfile, listOwnSessions } from "@/lib/profile-data";
import { listPermissionCatalog, listRoles } from "@/lib/role-data";
import { getCurrentSessionHash, getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Mi perfil · Ávila GPS",
};

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  nombre: "El nombre es demasiado largo. Usa 80 caracteres o menos.",
  faltan: "Completa los tres campos de la contraseña.",
  corta: "La nueva contraseña necesita al menos 8 caracteres.",
  larga: "La nueva contraseña es demasiado larga.",
  distinta: "Las dos contraseñas nuevas no coinciden.",
  igual: "La nueva contraseña tiene que ser distinta de la actual.",
  actual: "La contraseña actual no es correcta.",
  bloqueado: "Demasiados intentos. Espera unos minutos y vuelve a probar.",
  sesion: "No pudimos cerrar esa sesión.",
  "foto-falta": "Elige una imagen antes de guardar.",
  "foto-peso": "La foto pesa más de 2 MB. Elige una más liviana.",
  "foto-tipo": "Usa una imagen JPG, PNG o WebP.",
  "foto-fallo": "No pudimos guardar la foto. Inténtalo de nuevo.",
  vista: "Mientras ves otra cuenta no puedes cambiar su perfil.",
};

const OK: Record<string, string> = {
  perfil: "Nombre guardado.",
  clave: "Contraseña cambiada. Cerramos tus otras sesiones.",
  sesiones: "Cerramos las demás sesiones.",
  sesion: "Sesión cerrada.",
  foto: "Foto actualizada.",
  "foto-quitada": "Foto eliminada.",
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; ok?: string | string[]; vista?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  const sessionHash = await getCurrentSessionHash();
  if (!user || !sessionHash) redirect("/sign-in");

  const sp = await searchParams;
  const view = profileViewFrom(first(sp.vista));
  const error = ERRORS[first(sp.error)];
  const ok = OK[first(sp.ok)];

  const [profile, sessions, catalog, roles] = await Promise.all([
    getProfile(user.id),
    listOwnSessions(user.id, sessionHash),
    listPermissionCatalog(),
    listRoles(),
  ]);
  if (!profile) redirect("/sign-in");
  const roleDescription = roles.find((role) => role.code === user.role)?.description ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mi cuenta"
        title="Mi perfil"
        description="Tus datos, tu contraseña y lo que puedes hacer en el sistema."
        help="Aquí cambias tu nombre y tu contraseña, y ves en qué dispositivos tienes la sesión abierta. Tu rol lo asigna un super admin."
      />

      <ProfileTabs view={view} />

      {error ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
      {ok ? (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          {ok}
        </p>
      ) : null}

      {view === "resumen" ? (
        <div className="space-y-5">
          <ProfileHero profile={profile} user={user} sessionCount={sessions.length} />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <ProfileForm profile={profile} roleName={user.roleName} />
            <QuickLinks user={user} />
          </div>
          <SignOutCard />
        </div>
      ) : null}

      {view === "seguridad" ? (
        <div className="space-y-5">
          <PasswordForm />
          <SessionList sessions={sessions} />
        </div>
      ) : null}

      {view === "acceso" ? <AccessSummary user={user} catalog={catalog} description={roleDescription} /> : null}
    </div>
  );
}
