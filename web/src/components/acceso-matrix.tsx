"use client";

import { useState } from "react";
import { lockedRolePermissions, type Permission } from "@/lib/access";
import { HelpNote } from "@/components/help-note";
import { saveRoleAction } from "@/app/usuarios/actions";
import { cn } from "@/lib/utils";

type MatrixRole = { code: string; name_es: string };
type MatrixPermission = { code: Permission; area: string; name_es: string };

const saveClass = "rounded-full border border-border px-3 py-2 text-xs font-medium text-brand";

function isLocked(roleCode: string, permission: Permission, actorRole: string, lockOwn: boolean): boolean {
  if (lockedRolePermissions(roleCode).includes(permission)) return true;
  return lockOwn && roleCode === actorRole && permission === "roles.manage";
}

function RoleForm({
  id,
  role,
  catalog,
  actorRole,
  lockOwn,
}: {
  id: string;
  role: MatrixRole;
  catalog: MatrixPermission[];
  actorRole: string;
  lockOwn: boolean;
}) {
  const locked = catalog.filter((item) => isLocked(role.code, item.code, actorRole, lockOwn));
  return (
    <form id={id} action={saveRoleAction}>
      <input type="hidden" name="role" value={role.code} />
      {locked.map((item) => (
        <input key={item.code} type="hidden" name="permission" value={item.code} />
      ))}
    </form>
  );
}

function PermissionBox({
  formId,
  role,
  item,
  granted,
  actorRole,
  lockOwn,
  showLockNote = true,
}: {
  formId: string;
  role: MatrixRole;
  item: MatrixPermission;
  granted: boolean;
  actorRole: string;
  lockOwn: boolean;
  showLockNote?: boolean;
}) {
  const locked = isLocked(role.code, item.code, actorRole, lockOwn);
  return (
    <label className="flex min-h-8 flex-col justify-center gap-1">
      <input
        form={formId}
        type="checkbox"
        name={locked ? undefined : "permission"}
        value={item.code}
        defaultChecked={locked || granted}
        disabled={locked}
        className="size-4 accent-primary"
        aria-label={
          locked ? `${item.name_es} para ${role.name_es}, siempre activo` : `${item.name_es} para ${role.name_es}`
        }
      />
      {locked && showLockNote ? <span className="text-[11px] text-muted-foreground">Siempre activo</span> : null}
    </label>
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
  const areas: { name: string; items: MatrixPermission[] }[] = [];
  for (const item of catalog) {
    const last = areas[areas.length - 1];
    if (!last || last.name !== item.area) areas.push({ name: item.area, items: [item] });
    else last.items.push(item);
  }
  const selected = roles.find((role) => role.code === phoneRole) ?? roles[0];

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-lg font-medium">Permisos</h2>
      <HelpNote className="mt-3">
        Cada columna es un rol y cada fila es algo que se puede hacer. Marca una casilla para que ese rol pueda hacerlo
        y desmárcala para quitárselo. Los cambios aplican a todas las personas con ese rol cuando guardas.
      </HelpNote>
      <div className="mt-4 hidden overflow-x-auto sm:block">
        {roles.map((role) => (
          <RoleForm
            key={role.code}
            id={`desk-${role.code}`}
            role={role}
            catalog={catalog}
            actorRole={actorRole}
            lockOwn={lockOwnRolesManage}
          />
        ))}
        <div
          className="grid min-w-0 gap-3"
          style={{ gridTemplateColumns: `minmax(10rem, 1.4fr) repeat(${Math.max(roles.length, 1)}, minmax(7rem, 1fr))` }}
        >
          <span />
          {roles.map((role) => (
            <p key={role.code} className="text-sm font-medium">
              {role.name_es}
            </p>
          ))}
          {areas.map((area) => (
            <div key={area.name} className="contents">
              <p className="col-span-full mt-2 text-xs font-medium text-muted-foreground">{area.name}</p>
              {area.items.map((item) => (
                <div key={item.code} className="contents">
                  <span className="text-sm">{item.name_es}</span>
                  {roles.map((role) => (
                    <PermissionBox
                      key={`${role.code}-${item.code}`}
                      formId={`desk-${role.code}`}
                      role={role}
                      item={item}
                      granted={grants[role.code]?.includes(item.code) ?? false}
                      actorRole={actorRole}
                      lockOwn={lockOwnRolesManage}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
          <span />
          {roles.map((role) => (
            <button key={role.code} type="submit" form={`desk-${role.code}`} className={saveClass}>
              Guardar
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 sm:hidden">
        <div className="flex flex-wrap gap-2">
          {roles.map((role) => (
            <button
              key={role.code}
              type="button"
              onClick={() => setPhoneRole(role.code)}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-medium",
                role.code === selected?.code ? "bg-brand/15 text-brand" : "border border-border text-foreground",
              )}
              aria-pressed={role.code === selected?.code}
            >
              {role.name_es}
            </button>
          ))}
        </div>
        {roles.map((role) => (
          <div key={role.code} className={role.code === selected?.code ? "mt-4 space-y-4" : "hidden"}>
            <RoleForm
              id={`phone-${role.code}`}
              role={role}
              catalog={catalog}
              actorRole={actorRole}
              lockOwn={lockOwnRolesManage}
            />
            {areas.map((area) => (
              <fieldset key={area.name} className="space-y-2">
                <legend className="text-xs font-medium text-muted-foreground">{area.name}</legend>
                {area.items.map((item) => {
                  const locked = isLocked(role.code, item.code, actorRole, lockOwnRolesManage);
                  return (
                    <div key={item.code} className="flex min-h-11 items-center justify-between gap-3 text-sm">
                      <span>{item.name_es}</span>
                      <span className="flex items-center gap-2">
                        {locked ? <span className="text-[11px] text-muted-foreground">Siempre activo</span> : null}
                        <PermissionBox
                          formId={`phone-${role.code}`}
                          role={role}
                          item={item}
                          granted={grants[role.code]?.includes(item.code) ?? false}
                          actorRole={actorRole}
                          lockOwn={lockOwnRolesManage}
                          showLockNote={false}
                        />
                      </span>
                    </div>
                  );
                })}
              </fieldset>
            ))}
            <button type="submit" form={`phone-${role.code}`} className={saveClass}>
              Guardar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
