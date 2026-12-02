import { prisma } from "./prisma";

const ASSIGNED_STATUSES = ["Activo", "Reparacion"] as const;

export function mexicoDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Un mantenimiento entra a pendientes si vence hoy o dentro de los próximos 30 días. */
export const MAINTENANCE_PENDING_DAYS = 30;

function addDaysToMexicoDay(day: string, days: number) {
  const base = new Date(`${day}T12:00:00-06:00`);
  base.setUTCDate(base.getUTCDate() + days);
  return mexicoDay(base);
}

/** Fin del día, dentro de un mes, en Ciudad de México. */
export function endOfMaintenancePendingWindow(now = new Date()) {
  const day = addDaysToMexicoDay(mexicoDay(now), MAINTENANCE_PENDING_DAYS);
  return new Date(`${day}T23:59:59.999-06:00`);
}

function daysFromToday(date: Date, today: string) {
  const target = new Date(`${mexicoDay(date)}T12:00:00-06:00`);
  const base = new Date(`${today}T12:00:00-06:00`);
  return Math.round((target.getTime() - base.getTime()) / (1000 * 60 * 60 * 24));
}

export type MaintenanceControlRow = {
  id: string;
  maintenanceId: string | null;
  scheduledDate: string | null;
  status: string;
  notes: string | null;
  days: number | null;
  situation: "Pendiente" | "En regla";
  asset: {
    id: string;
    name: string;
    category: string;
    serialNumber: string;
    status: string;
    assignments: Array<{ employee: { name: string } }>;
  };
};

export async function loadMaintenanceControl() {
  const today = mexicoDay(new Date());
  const assets = await prisma.asset.findMany({
    where: {
      category: "Laptop",
      status: { in: [...ASSIGNED_STATUSES] },
      assignments: { some: { unassignedAt: null } },
    },
    orderBy: { name: "asc" },
    include: {
      assignments: {
        where: { unassignedAt: null },
        include: { employee: true },
      },
      maintenances: {
        where: { completedDate: null },
        orderBy: { scheduledDate: "asc" },
        take: 1,
      },
    },
  });

  const pending: MaintenanceControlRow[] = [];
  const current: MaintenanceControlRow[] = [];

  for (const asset of assets) {
    const next = asset.maintenances[0];
    const days = next ? daysFromToday(next.scheduledDate, today) : null;
    const situation: MaintenanceControlRow["situation"] =
      !next || days === null || days <= MAINTENANCE_PENDING_DAYS
        ? "Pendiente"
        : "En regla";
    const row: MaintenanceControlRow = {
      id: next?.id || asset.id,
      maintenanceId: next?.id || null,
      scheduledDate: next ? next.scheduledDate.toISOString() : null,
      status: next?.status || "Sin programa",
      notes: next?.notes || null,
      days,
      situation,
      asset: {
        id: asset.id,
        name: asset.name,
        category: asset.category,
        serialNumber: asset.serialNumber,
        status: asset.status,
        assignments: asset.assignments.map((assignment) => ({
          employee: { name: assignment.employee.name },
        })),
      },
    };
    if (situation === "Pendiente") pending.push(row);
    else current.push(row);
  }

  pending.sort((a, b) => (a.days ?? -9999) - (b.days ?? -9999));
  current.sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999));

  return {
    pending,
    current,
    summary: { pending: pending.length, current: current.length },
  };
}
