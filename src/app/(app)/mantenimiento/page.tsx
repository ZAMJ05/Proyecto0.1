"use client";

import { useEffect, useState } from "react";
import { Pencil, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  PageHeader,
} from "@/components/ui";
import {
  AssetPreview,
  AssetPreviewButton,
} from "@/components/AssetPreview";
import { AssetEditModal } from "@/components/AssetEditModal";
import { ListFooter, ListToolbar } from "@/components/ListToolbar";
import { SortableTh } from "@/components/SortableTh";
import { useListControls } from "@/hooks/useListControls";
import { formatDate } from "@/lib/utils";
import type { MaintenanceControlRow } from "@/lib/maintenance-control";

function mexicoInputDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function daysLabel(days: number | null) {
  if (days === null) return "Sin fecha";
  if (days < 0) return `Vencido hace ${Math.abs(days)} día${Math.abs(days) === 1 ? "" : "s"}`;
  if (days === 0) return "Hoy";
  return `En ${days} día${days === 1 ? "" : "s"}`;
}

function MaintenanceSection({
  title,
  empty,
  rows,
  storageKey,
  role,
  onPreview,
  onEdit,
  onSchedule,
  onComplete,
}: {
  title: string;
  empty: string;
  rows: MaintenanceControlRow[];
  storageKey: string;
  role: "ADMIN" | "USER";
  onPreview: (id: string) => void;
  onEdit: (id: string) => void;
  onSchedule: (row: MaintenanceControlRow) => void;
  onComplete: (id: string) => void;
}) {
  const list = useListControls(rows, {
    storageKey,
    defaultView: "list",
    getName: (row) =>
      `${row.asset.name} ${row.asset.serialNumber} ${row.asset.assignments[0]?.employee.name || ""} ${row.status}`,
    defaultSortKey: "days",
    defaultSortDir: "asc",
    sortFields: {
      name: { label: "Equipo", getValue: (row) => row.asset.name },
      user: {
        label: "Usuario",
        getValue: (row) => row.asset.assignments[0]?.employee.name || "",
      },
      scheduledDate: {
        label: "Programado",
        getValue: (row) =>
          row.scheduledDate ? new Date(row.scheduledDate).getTime() : 0,
      },
      days: { label: "Días", getValue: (row) => row.days ?? -9999 },
      status: { label: "Estado", getValue: (row) => row.status },
    },
  });

  return (
    <section>
      <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">
        {title}
      </h2>
      <ListToolbar
        name=""
        onNameChange={() => {}}
        showSearch={false}
        view={list.view}
        onViewChange={list.setView}
        page={list.page}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        showingFrom={list.showingFrom}
        showingTo={list.showingTo}
        total={list.total}
        sortOptions={list.sortOptions}
        sortKey={list.sortKey}
        sortDir={list.sortDir}
        onSortChange={list.setSort}
      />
      {list.total === 0 ? (
        <EmptyState text={empty} />
      ) : list.view === "grid" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {list.pageItems.map((item) => (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{item.asset.name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {item.asset.serialNumber}
                  </p>
                </div>
                <Badge tone={item.situation === "Pendiente" ? "warn" : "success"}>
                  {item.situation}
                </Badge>
              </div>
              <div className="mt-3 space-y-1 text-sm">
                <p>
                  <span className="text-[var(--muted)]">Usuario: </span>
                  {item.asset.assignments[0]?.employee.name || "—"}
                </p>
                <p>
                  <span className="text-[var(--muted)]">Programado: </span>
                  {item.scheduledDate ? formatDate(item.scheduledDate) : "Sin programa"}
                </p>
                <p>
                  <span className="text-[var(--muted)]">Plazo: </span>
                  {daysLabel(item.days)}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <AssetPreviewButton onClick={() => onPreview(item.asset.id)} />
                {role === "ADMIN" && (
                  <Button
                    type="button"
                    variant="secondary"
                    className="px-2 py-1"
                    title="Editar"
                    onClick={() => onEdit(item.asset.id)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                {role === "ADMIN" && !item.scheduledDate && (
                  <Button onClick={() => onSchedule(item)}>Asignar fecha</Button>
                )}
                {role === "ADMIN" && item.maintenanceId && (
                  <Button onClick={() => onComplete(item.maintenanceId!)}>
                    Marcar completado
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="table-shell">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-xs uppercase text-[var(--muted)]">
              <tr>
                <SortableTh
                  label="Equipo"
                  columnKey="name"
                  activeKey={list.sortKey}
                  direction={list.sortDir}
                  onSort={list.toggleSort}
                />
                <SortableTh
                  label="Usuario"
                  columnKey="user"
                  activeKey={list.sortKey}
                  direction={list.sortDir}
                  onSort={list.toggleSort}
                  className="hide-phone"
                />
                <SortableTh
                  label="Programado"
                  columnKey="scheduledDate"
                  activeKey={list.sortKey}
                  direction={list.sortDir}
                  onSort={list.toggleSort}
                />
                <SortableTh
                  label="Plazo"
                  columnKey="days"
                  activeKey={list.sortKey}
                  direction={list.sortDir}
                  onSort={list.toggleSort}
                />
                <SortableTh
                  label="Estado"
                  columnKey="status"
                  activeKey={list.sortKey}
                  direction={list.sortDir}
                  onSort={list.toggleSort}
                  className="hide-narrow"
                />
                <th className="px-4 py-3 text-left">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {list.pageItems.map((item) => (
                <tr key={item.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3">
                    <p className="font-medium">{item.asset.name}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {item.asset.serialNumber}
                    </p>
                  </td>
                  <td className="hide-phone px-4 py-3">
                    {item.asset.assignments[0]?.employee.name || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {item.scheduledDate ? formatDate(item.scheduledDate) : "Sin programa"}
                  </td>
                  <td className="px-4 py-3">{daysLabel(item.days)}</td>
                  <td className="hide-narrow px-4 py-3">
                    <Badge tone={item.situation === "Pendiente" ? "warn" : "success"}>
                      {item.situation}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="row-actions">
                      <AssetPreviewButton onClick={() => onPreview(item.asset.id)} />
                      {role === "ADMIN" && (
                        <Button
                          type="button"
                          variant="secondary"
                          className="px-2 py-1"
                          title="Editar"
                          onClick={() => onEdit(item.asset.id)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {role === "ADMIN" && !item.scheduledDate && (
                        <Button
                          className="px-2 py-1"
                          onClick={() => onSchedule(item)}
                        >
                          Asignar fecha
                        </Button>
                      )}
                      {role === "ADMIN" && item.maintenanceId && (
                        <Button
                          className="px-2 py-1"
                          onClick={() => onComplete(item.maintenanceId!)}
                        >
                          Completar
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ListFooter
        page={list.page}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        showingFrom={list.showingFrom}
        showingTo={list.showingTo}
        total={list.total}
      />
    </section>
  );
}

export default function MantenimientoPage() {
  const [pending, setPending] = useState<MaintenanceControlRow[]>([]);
  const [current, setCurrent] = useState<MaintenanceControlRow[]>([]);
  const [role, setRole] = useState<"ADMIN" | "USER">("USER");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [scheduleRow, setScheduleRow] = useState<MaintenanceControlRow | null>(null);
  const [scheduleDate, setScheduleDate] = useState(mexicoInputDate);
  const [scheduleError, setScheduleError] = useState("");
  const [scheduling, setScheduling] = useState(false);

  async function load() {
    const [res, meRes] = await Promise.all([
      fetch("/api/maintenance?control=1"),
      fetch("/api/auth/me"),
    ]);
    const data = await res.json();
    const me = await meRes.json();
    setPending(data.pending || []);
    setCurrent(data.current || []);
    setRole(me.user?.role || "USER");
  }

  useEffect(() => {
    load();
  }, []);

  function openSchedule(row: MaintenanceControlRow) {
    setScheduleRow(row);
    setScheduleDate(mexicoInputDate());
    setScheduleError("");
  }

  async function saveSchedule() {
    if (!scheduleRow || !scheduleDate) {
      setScheduleError("Elige una fecha");
      return;
    }
    setScheduling(true);
    setScheduleError("");
    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "schedule",
        assetId: scheduleRow.asset.id,
        scheduledDate: scheduleDate,
      }),
    });
    const data = await res.json();
    setScheduling(false);
    if (!res.ok) {
      setScheduleError(data.error || "No se pudo asignar la fecha");
      return;
    }
    setScheduleRow(null);
    await load();
  }

  async function completeMaintenance(id: string) {
    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "complete" }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "No se pudo completar");
      return;
    }
    await load();
  }

  return (
    <div>
      <PageHeader
        module="Operación · Mantenimiento"
        title="Mantenimiento"
        subtitle="Solo laptops asignadas. No incluye stock, equipos sin usuario ni otras categorías. Pendiente es la que vence dentro de un mes, ya venció o no tiene fecha. En regla es la que falta más de un mes."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Card className="animate-rise">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
            Pendientes
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-4xl">
            {pending.length}
          </p>
        </Card>
        <Card className="animate-rise stagger-1">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
            En regla
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-4xl">
            {current.length}
          </p>
        </Card>
      </div>

      <div className="space-y-8">
        <MaintenanceSection
          title="Pendientes de mantenimiento"
          empty="No hay laptops asignadas con mantenimiento dentro del próximo mes."
          rows={pending}
          storageKey="mantenimiento-pendientes"
          role={role}
          onPreview={setPreviewId}
          onEdit={setEditId}
          onSchedule={openSchedule}
          onComplete={completeMaintenance}
        />
        <MaintenanceSection
          title="En regla"
          empty="No hay equipos asignados con el próximo mantenimiento todavía vigente."
          rows={current}
          storageKey="mantenimiento-en-regla"
          role={role}
          onPreview={setPreviewId}
          onEdit={setEditId}
          onSchedule={openSchedule}
          onComplete={completeMaintenance}
        />
      </div>

      <AssetPreview
        assetId={previewId}
        onClose={() => setPreviewId(null)}
        onSaved={load}
      />
      {editId && (
        <AssetEditModal
          assetId={editId}
          onClose={() => setEditId(null)}
          onSaved={load}
        />
      )}
      {scheduleRow && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px] animate-fade"
            aria-label="Cerrar"
            onClick={() => setScheduleRow(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Asignar fecha de mantenimiento"
            className="relative z-10 w-full max-w-md rounded-t-[1rem] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-lg)] animate-rise sm:rounded-[var(--radius-lg)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Sin programa
                </p>
                <h2 className="mt-0.5 font-[family-name:var(--font-display)] text-xl">
                  {scheduleRow.asset.name}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {scheduleRow.asset.serialNumber}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="px-2"
                aria-label="Cerrar"
                onClick={() => setScheduleRow(null)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="mt-4">
              <Label>Fecha de mantenimiento</Label>
              <Input
                type="date"
                value={scheduleDate}
                onChange={(event) => setScheduleDate(event.target.value)}
              />
            </div>
            {scheduleError && (
              <p className="mt-3 rounded-xl bg-[var(--badge-danger-bg)] px-3 py-2 text-sm text-[var(--badge-danger-fg)]">
                {scheduleError}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setScheduleRow(null)}
              >
                Cancelar
              </Button>
              <Button type="button" disabled={scheduling} onClick={saveSchedule}>
                {scheduling ? "Guardando..." : "Guardar fecha"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
