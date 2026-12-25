"use client";

import { useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { lockedRolePermissions, type Permission } from "@/lib/access";
import { saveRoleAction } from "@/app/(reader)/usuarios/actions";
import { cn } from "@/lib/utils";

type MatrixRole = { code: string; name_es: string };
type MatrixPermission = { code: Permission; area: string; name_es: string };

function isLocked(roleCode: string, permission: Permission, actorRole: string, lockOwn: boolean): boolean {
  if (lockedRolePermissions(roleCode).includes(permission)) return true;
  return lockOwn && roleCode === actorRole && permission === "roles.manage";
}

function changeCount(current: Set<string>, saved: Set<string>): number {
  let count = 0;
  for (const code of current) if (!saved.has(code)) count += 1;
  for (const code of saved) if (!current.has(code)) count += 1;
  return count;
}

function changesLabel(count: number): string {
  if (count === 0) return "Sin cambios";
  return count === 1 ? "1 cambio sin guardar" : `${count} cambios sin guardar`;
}

function RoleForm({ id, roleCode, checked }: { id: string; roleCode: string; checked: Set<string> }) {
  return (
    <form id={id} action={saveRoleAction}>
      <input type="hidden" name="role" value={roleCode} />
      {[...checked].map((code) => (
        <input key={code} type="hidden" name="permission" value={code} />
      ))}
    </form>
  );
}

function SaveButton({ formId, dirty, className }: { formId: string; dirty: boolean; className?: string }) {
  return (
    <button
      type="submit"
      form={formId}
      disabled={!dirty}
      className={cn(
        "inline-flex min-h-10 items-center justify-center rounded-full px-5 text-sm font-medium transition-opacity",
        dirty
          ? "btn-green-gradient text-white hover:opacity-90"
          : "cursor-not-allowed border border-border text-muted-foreground opacity-60",
        className,
      )}
    >
      Guardar
    </button>
  );
}

function Box({
  role,
  item,
  checked,
  locked,
  onToggle,
}: {
  role: MatrixRole;
  item: MatrixPermission;
  checked: boolean;
  locked: boolean;
  onToggle: () => void;
}) {
  return (
    <input
      type="checkbox"
      checked={checked}
      disabled={locked}
      onChange={onToggle}
      className="size-5 cursor-pointer accent-primary disabled:cursor-not-allowed"
      aria-label={
        locked ? `${item.name_es} para ${role.name_es}, siempre activo` : `${item.name_es} para ${role.name_es}`
      }
    />
  );
}

export function AccesoMatrix({
  roles,
  catalog,
  grants,
  actorRole,
  lockOwnRolesManage,
}: {
  roles: MatrixRole[];
  catalog: MatrixPermission[];
  grants: Record<string, string[]>;
  actorRole: string;
  lockOwnRolesManage: boolean;
}) {
  const [phoneRole, setPhoneRole] = useState(roles[0]?.code ?? "");
  const [draft, setDraft] = useState<Record<string, Set<string>>>({});

  const areas = useMemo(() => {
    const out: { name: string; items: MatrixPermission[] }[] = [];
    for (const item of catalog) {
      const last = out[out.length - 1];
      if (!last || last.name !== item.area) out.push({ name: item.area, items: [item] });
      else last.items.push(item);
    }
    return out;
  }, [catalog]);

  const saved = useMemo(() => {
    const out: Record<string, Set<string>> = {};
    for (const role of roles) {
      const set = new Set(grants[role.code] ?? []);
      for (const item of catalog) if (isLocked(role.code, item.code, actorRole, lockOwnRolesManage)) set.add(item.code);
      out[role.code] = set;
    }
    return out;
  }, [roles, catalog, grants, actorRole, lockOwnRolesManage]);

  const current = (roleCode: string): Set<string> => draft[roleCode] ?? saved[roleCode] ?? new Set<string>();
  const changes = (roleCode: string): number => changeCount(current(roleCode), saved[roleCode] ?? new Set<string>());

  function toggle(roleCode: string, permission: string) {
    const next = new Set(current(roleCode));
    if (next.has(permission)) next.delete(permission);
    else next.add(permission);
    setDraft((prev) => ({ ...prev, [roleCode]: next }));
  }

  const selected = roles.find((role) => role.code === phoneRole) ?? roles[0];
  const template = `minmax(11rem,1.6fr) repeat(${Math.max(roles.length, 1)}, minmax(6.5rem,1fr))`;

  return (
    <section aria-labelledby="permisos-title" className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="permisos-title" className="text-lg font-semibold">
            Qué puede hacer cada rol
          </h2>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            Marca lo que cada rol puede hacer y guarda ese rol. Aplica a todas sus cuentas.
          </p>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock aria-hidden="true" className="size-3.5" />
          Siempre activo: no se puede quitar
        </p>
      </div>

      {roles.map((role) => (
        <RoleForm key={`d-${role.code}`} id={`desk-${role.code}`} roleCode={role.code} checked={current(role.code)} />
      ))}
      {roles.map((role) => (
        <RoleForm key={`p-${role.code}`} id={`phone-${role.code}`} roleCode={role.code} checked={current(role.code)} />
      ))}

      <div className="mt-5 hidden md:block">
        <div
          className="sticky top-16 z-20 -mx-4 grid items-end gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6"
          style={{ gridTemplateColumns: template }}
        >
          <span className="text-xs font-medium text-muted-foreground">Permiso</span>
          {roles.map((role) => {
            const count = changes(role.code);
            return (
              <div key={role.code} className="flex flex-col items-center gap-1.5 text-center">
                <p className="text-sm font-semibold">{role.name_es}</p>
                <p
                  aria-live="polite"
                  className={cn("text-[11px] leading-tight", count > 0 ? "font-medium text-brand" : "text-muted-foreground")}
                >
                  {changesLabel(count)}
                </p>
                <SaveButton formId={`desk-${role.code}`} dirty={count > 0} className="w-full max-w-36" />
              </div>
            );
          })}
        </div>

        {areas.map((area) => (
          <div key={area.name} className="mt-4">
            <div className="grid items-center gap-3 rounded-xl bg-muted/60 px-4 py-2" style={{ gridTemplateColumns: template }}>
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{area.name}</p>
              {roles.map((role) => {
                const active = area.items.filter((item) => current(role.code).has(item.code)).length;
                return (
                  <p key={role.code} className="text-center text-xs text-muted-foreground">
                    {active} de {area.items.length}
                  </p>
                );
              })}
            </div>
            {area.items.map((item) => (
              <div
                key={item.code}
                className="grid items-center gap-3 rounded-xl px-4 hover:bg-muted/40"
                style={{ gridTemplateColumns: template }}
              >
                <span className="py-3 text-sm">{item.name_es}</span>
                {roles.map((role) => {
                  const locked = isLocked(role.code, item.code, actorRole, lockOwnRolesManage);
                  return (
                    <label
                      key={role.code}
                      className="flex min-h-12 items-center justify-center gap-1.5"
                      title={locked ? "Siempre activo" : undefined}
                    >
                      <Box
                        role={role}
                        item={item}
                        checked={current(role.code).has(item.code)}
                        locked={locked}
                        onToggle={() => toggle(role.code, item.code)}
                      />
                      {locked ? <Lock aria-hidden="true" className="size-3.5 text-muted-foreground" /> : null}
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="mt-5 md:hidden">
        <div role="group" aria-label="Elegir rol" className="flex gap-2 overflow-x-auto pb-1">
          {roles.map((role) => {
            const active = role.code === selected?.code;
            return (
              <button
                key={role.code}
                type="button"
                onClick={() => setPhoneRole(role.code)}
                aria-pressed={active}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium",
                  active ? "bg-brand/15 text-brand" : "border border-border text-foreground",
                )}
              >
                {role.name_es}
                {changes(role.code) > 0 ? (
                  <span aria-label="Con cambios sin guardar" className="size-2 rounded-full bg-brand" />
                ) : null}
              </button>
            );
          })}
        </div>

        {selected ? (
          <div className="mt-4">
            <div className="sticky top-16 z-20 -mx-4 flex items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md">
              <p
                aria-live="polite"
                className={cn("text-sm", changes(selected.code) > 0 ? "font-medium text-brand" : "text-muted-foreground")}
              >
                {changesLabel(changes(selected.code))}
              </p>
              <SaveButton formId={`phone-${selected.code}`} dirty={changes(selected.code) > 0} />
            </div>
            {areas.map((area) => (
              <fieldset key={area.name} className="mt-4">
                <legend className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {area.name}
                </legend>
                {area.items.map((item) => {
                  const locked = isLocked(selected.code, item.code, actorRole, lockOwnRolesManage);
                  return (
                    <label
                      key={item.code}
                      className="flex min-h-12 items-center justify-between gap-3 border-b border-border/60 text-sm last:border-b-0"
                    >
                      <span>{item.name_es}</span>
                      <span className="flex items-center gap-2">
                        {locked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Lock aria-hidden="true" className="size-3" />
                            Siempre activo
                          </span>
                        ) : null}
                        <Box
                          role={selected}
                          item={item}
                          checked={current(selected.code).has(item.code)}
                          locked={locked}
                          onToggle={() => toggle(selected.code, item.code)}
                        />
                      </span>
                    </label>
                  );
                })}
              </fieldset>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
