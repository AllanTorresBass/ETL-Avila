import type { Permission } from "@/lib/access";

export const NOTIFICATION_GROUPS = {
  citas: "Citas",
  cuentas: "Cuentas",
  revision: "Revisión",
  seguridad: "Seguridad",
} as const;

export type NotificationGroup = keyof typeof NOTIFICATION_GROUPS;

export const GROUP_ORDER = ["citas", "cuentas", "revision", "seguridad"] as const satisfies readonly NotificationGroup[];

export type KindSpec = {
  group: NotificationGroup;
  label: string;
  description: string;
  /** Permission someone needs to ever receive this kind. `null` means everyone. */
  requires: Permission | null;
  /** Security notices cannot be switched off. */
  locked: boolean;
};

export const NOTIFICATION_KINDS = {
  cita_creada: {
    group: "citas",
    label: "Cita nueva",
    description: "Cuando alguien del equipo agenda una cita.",
    requires: "citas.manage",
    locked: false,
  },
  cita_estado: {
    group: "citas",
    label: "Cambio de estado",
    description: "Cuando una cita se confirma, se realiza o se cancela.",
    requires: "citas.read",
    locked: false,
  },
  cita_reasignada: {
    group: "citas",
    label: "Cita reprogramada",
    description: "Cuando cambia la hora, el lugar o quien atiende.",
    requires: "citas.read",
    locked: false,
  },
  cita_proxima: {
    group: "citas",
    label: "Recordatorio de cita",
    description: "Un aviso cuando una cita empieza en las próximas 24 horas.",
    requires: "citas.read",
    locked: false,
  },
  indicacion_publicada: {
    group: "citas",
    label: "Indicación publicada",
    description: "Cuando un médico publica indicaciones de una consulta.",
    requires: "citas.manage",
    locked: false,
  },
  tratamiento_publicado: {
    group: "citas",
    label: "Tratamiento por aplicar",
    description: "Cuando un médico publica tratamientos de una consulta.",
    requires: "citas.manage",
    locked: false,
  },
  estudio_publicado: {
    group: "citas",
    label: "Estudios por agendar",
    description: "Cuando un médico publica estudios de una consulta.",
    requires: "citas.manage",
    locked: false,
  },
  cuenta_creada: {
    group: "cuentas",
    label: "Cuenta nueva",
    description: "Cuando se crea una cuenta para alguien del equipo.",
    requires: "users.manage",
    locked: false,
  },
  cuenta_rol: {
    group: "cuentas",
    label: "Cambio de rol",
    description: "Cuando un super admin cambia tu rol.",
    requires: null,
    locked: false,
  },
  revision_resuelta: {
    group: "revision",
    label: "Revisión resuelta",
    description: "Cuando otra persona acepta o rechaza una propuesta.",
    requires: "revision.review",
    locked: false,
  },
  seguridad_clave: {
    group: "seguridad",
    label: "Cambios de contraseña",
    description: "Cuando se cambia tu contraseña. No se puede desactivar.",
    requires: null,
    locked: true,
  },
} as const satisfies Record<string, KindSpec>;

export type NotificationKind = keyof typeof NOTIFICATION_KINDS;

export const NOTIFICATION_KIND_LIST = Object.keys(NOTIFICATION_KINDS) as NotificationKind[];

export function isNotificationKind(value: unknown): value is NotificationKind {
  return typeof value === "string" && Object.hasOwn(NOTIFICATION_KINDS, value);
}

export function isNotificationGroup(value: unknown): value is NotificationGroup {
  return typeof value === "string" && Object.hasOwn(NOTIFICATION_GROUPS, value);
}

export function groupOf(kind: string): NotificationGroup {
  return isNotificationKind(kind) ? NOTIFICATION_KINDS[kind].group : "cuentas";
}

export function kindsInGroup(group: NotificationGroup): NotificationKind[] {
  return NOTIFICATION_KIND_LIST.filter((kind) => NOTIFICATION_KINDS[kind].group === group);
}

/** The kinds a person can ever receive, given what their role allows. */
export function kindsForPermissions(permissions: readonly string[]): NotificationKind[] {
  return NOTIFICATION_KIND_LIST.filter((kind) => {
    const { requires } = NOTIFICATION_KINDS[kind];
    return requires === null || permissions.includes(requires);
  });
}

export function groupsForPermissions(permissions: readonly string[]): NotificationGroup[] {
  const kinds = kindsForPermissions(permissions);
  return GROUP_ORDER.filter((group) => kinds.some((kind) => NOTIFICATION_KINDS[kind].group === group));
}
