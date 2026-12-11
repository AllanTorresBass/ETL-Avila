import Link from "next/link";
import { ArrowRight, LogOut } from "lucide-react";
import { ACCESS_ROLE_HINTS } from "@/lib/access";
import { formatDateEs } from "@/lib/format";
import { destinationsOf, INICIO, navFor } from "@/lib/navigation";
import { NAME_MAX } from "@/lib/profile-rules";
import type { ProfileRow } from "@/lib/profile-data";
import type { SessionUser } from "@/lib/session-db";
import { signOut } from "@/app/sign-in/actions";
import { updateProfile } from "@/app/perfil/actions";
import { cardClass, fieldClass, primaryButton, secondaryButton } from "@/components/profile-ui";

export function initialsOf(name: string | null, email: string) {
  const source = name?.trim() || email;
  const parts = source.split(/\s+/).filter(Boolean);
  const first = parts[0] ?? source;
  const second = parts[1];
  return (second ? `${first.charAt(0)}${second.charAt(0)}` : first.slice(0, 2)).toUpperCase();
}

export function ProfileHero({
  profile,
  user,
  sessionCount,
}: {
  profile: ProfileRow;
  user: SessionUser;
  sessionCount: number;
}) {
  const hint = (ACCESS_ROLE_HINTS as Record<string, string | undefined>)[user.role];
  const stats = [
    { label: "Miembro desde", value: formatDateEs(profile.createdAt) },
    { label: "Permisos", value: String(user.permissions.length) },
    { label: "Sesiones abiertas", value: String(sessionCount) },
  ];
  return (
    <section aria-labelledby="perfil-identidad" className={cardClass}>
      <div className="flex flex-wrap items-center gap-4 sm:gap-5">
        <span
          aria-hidden="true"
          className="grid size-16 shrink-0 place-items-center rounded-full bg-primary text-xl font-semibold text-primary-foreground sm:size-20 sm:text-2xl"
        >
          {initialsOf(profile.fullName, profile.email)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="perfil-identidad" className="text-xl font-semibold text-balance sm:text-2xl">
            {profile.fullName?.trim() || "Sin nombre todavía"}
          </h2>
          <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-full bg-brand/10 px-3 py-0.5 text-xs font-medium text-brand">
              {user.roleName}
            </span>
            {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
          </p>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-5 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl bg-muted/40 px-4 py-3">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="mt-0.5 text-base font-semibold">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ProfileForm({ profile, roleName }: { profile: ProfileRow; roleName: string }) {
  return (
    <section aria-labelledby="perfil-datos" className={cardClass}>
      <h2 id="perfil-datos" className="text-lg font-semibold">
        Datos personales
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        El nombre es lo que ven tus compañeros en el sistema.
      </p>
      <form action={updateProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium sm:col-span-2">
          Nombre
          <input
            name="full_name"
            defaultValue={profile.fullName ?? ""}
            maxLength={NAME_MAX}
            autoComplete="name"
            placeholder="Nombre y apellido"
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Correo
          <input value={profile.email} readOnly className={fieldClass} />
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            Para cambiarlo, pide ayuda a un super admin.
          </span>
        </label>
        <label className="block text-sm font-medium">
          Rol
          <input value={roleName} readOnly className={fieldClass} />
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            Lo asigna un super admin.
          </span>
        </label>
        <div className="sm:col-span-2">
          <button type="submit" className={primaryButton}>
            Guardar nombre
          </button>
        </div>
      </form>
    </section>
  );
}

export function QuickLinks({ user }: { user: SessionUser }) {
  const items = navFor(user.permissions)
    .flatMap((entry) => destinationsOf(entry))
    .filter((item) => item.href !== INICIO.href)
    .slice(0, 6);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="perfil-atajos" className={cardClass}>
      <h2 id="perfil-atajos" className="text-lg font-semibold">
        Ir a
      </h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group flex min-h-14 items-center gap-3 rounded-xl border border-border px-3 py-2 outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{item.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{item.hint}</span>
                </span>
                <ArrowRight
                  className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SignOutCard() {
  return (
    <section aria-labelledby="perfil-salir" className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="perfil-salir" className="text-lg font-semibold">
            Terminar por hoy
          </h2>
          <p className="text-sm text-muted-foreground">Cierra tu sesión en este dispositivo.</p>
        </div>
        <form action={signOut}>
          <button type="submit" className={secondaryButton}>
            <LogOut className="mr-2 size-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </section>
  );
}
