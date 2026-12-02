"use client";

import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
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

type Renewal = {
  id: string;
  name: string;
  category: string;
  serialNumber: string;
  purchaseDate: string;
  renewalDate: string;
  status: string;
  daysToRenewal: number;
  renewalStatus: string;
  assignments: Array<{ employee: { name: string } }>;
};

export default function CicloVidaPage() {
  const [renewals, setRenewals] = useState<Renewal[]>([]);
  const [role, setRole] = useState<"ADMIN" | "USER">("USER");
  const [summary, setSummary] = useState({ renewalsDue: 0 });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  async function load() {
    const [lifeRes, meRes] = await Promise.all([
      fetch("/api/maintenance?lifecycle=1"),
      fetch("/api/auth/me"),
    ]);
    const life = await lifeRes.json();
    const me = await meRes.json();
    setRenewals(life.renewals || []);
    setSummary(life.summary || { renewalsDue: 0 });
    setRole(me.user?.role || "USER");
  }

  useEffect(() => {
    load();
  }, []);

  async function confirmInactive(item: Renewal) {
    if (item.renewalStatus !== "Vencido") return;
    const ok = confirm(
      `¿Confirmar que "${item.name}" (${item.serialNumber}) queda inactiva?\nDejará de aparecer en renovaciones y mantenimiento.`
    );
    if (!ok) return;

    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "confirmInactive",
        assetId: item.id,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "No se pudo confirmar");
      return;
    }
    await load();
  }

  function renewalTone(status: string) {
    if (status === "Vencido") return "danger" as const;
    if (status === "Por renovar") return "warn" as const;
    return "success" as const;
  }

  const renewalList = useListControls(renewals, {
    storageKey: "ciclo-renovaciones-p25",
    defaultView: "list",
    getName: (r) =>
      `${r.name} ${r.category} ${r.serialNumber} ${r.renewalStatus} ${r.assignments[0]?.employee.name || ""}`,
    defaultSortKey: "daysToRenewal",
    defaultSortDir: "asc",
    sortFields: {
      name: { label: "Equipo", getValue: (r) => r.name },
      serial: { label: "Serial", getValue: (r) => r.serialNumber },
      renewalDate: {
        label: "Renovación",
        getValue: (r) => new Date(r.renewalDate).getTime(),
      },
      renewalStatus: {
        label: "Estado",
        getValue: (r) => r.renewalStatus,
      },
      daysToRenewal: {
        label: "Días",
        getValue: (r) => r.daysToRenewal,
      },
    },
  });

  return (
    <div>
      <PageHeader
        module="Operación · Ciclo de vida"
        title="Ciclo de vida"
        subtitle="Renovación de laptops a 4 años. El mantenimiento de equipos asignados está en su propio apartado."
      />

      <div className="mb-6">
        <Card className="animate-rise max-w-sm">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
            Renovaciones por vencer o vencidas
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-4xl">
            {summary.renewalsDue}
          </p>
        </Card>
      </div>

      <div>
        <section>
          <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">
            Renovación de laptops (4 años)
          </h2>
          <ListToolbar
            name=""
            onNameChange={() => {}}
            showSearch={false}
            view={renewalList.view}
            onViewChange={renewalList.setView}
            page={renewalList.page}
            totalPages={renewalList.totalPages}
            onPageChange={renewalList.setPage}
            showingFrom={renewalList.showingFrom}
            showingTo={renewalList.showingTo}
            total={renewalList.total}
            sortOptions={renewalList.sortOptions}
            sortKey={renewalList.sortKey}
            sortDir={renewalList.sortDir}
            onSortChange={renewalList.setSort}
          />
          {renewalList.total === 0 ? (
            <EmptyState text="Sin equipos para renovación." />
          ) : renewalList.view === "grid" ? (
            <div className="space-y-3">
              {renewalList.pageItems.map((item) => (
                <Card key={item.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {item.category} · {item.serialNumber}
                      </p>
                    </div>
                    <Badge tone={renewalTone(item.renewalStatus)}>
                      {item.renewalStatus}
                    </Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <p>
                      <span className="text-[var(--muted)]">Compra: </span>
                      {formatDate(item.purchaseDate)}
                    </p>
                    <p>
                      <span className="text-[var(--muted)]">Renovación: </span>
                      {formatDate(item.renewalDate)}
                    </p>
                    <p>
                      <span className="text-[var(--muted)]">Días: </span>
                      {item.daysToRenewal}
                    </p>
                    <p>
                      <span className="text-[var(--muted)]">Asignado: </span>
                      {item.assignments[0]?.employee.name || "—"}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <AssetPreviewButton onClick={() => setPreviewId(item.id)} />
                    {role === "ADMIN" && (
                      <Button
                        type="button"
                        variant="secondary"
                        className="px-2 py-1"
                        title="Editar"
                        onClick={() => setEditId(item.id)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {role === "ADMIN" && item.renewalStatus === "Vencido" && (
                      <Button
                        variant="secondary"
                        onClick={() => confirmInactive(item)}
                      >
                        Confirmar como inactiva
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
                      activeKey={renewalList.sortKey}
                      direction={renewalList.sortDir}
                      onSort={renewalList.toggleSort}
                    />
                    <SortableTh
                      label="Serial"
                      columnKey="serial"
                      activeKey={renewalList.sortKey}
                      direction={renewalList.sortDir}
                      onSort={renewalList.toggleSort}
                    />
                    <SortableTh
                      label="Renovación"
                      columnKey="renewalDate"
                      activeKey={renewalList.sortKey}
                      direction={renewalList.sortDir}
                      onSort={renewalList.toggleSort}
                    />
                    <SortableTh
                      label="Estado"
                      columnKey="renewalStatus"
                      activeKey={renewalList.sortKey}
                      direction={renewalList.sortDir}
                      onSort={renewalList.toggleSort}
                    />
                    <th className="px-4 py-3 text-left">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {renewalList.pageItems.map((item) => (
                    <tr key={item.id} className="border-t border-[var(--border)]">
                      <td className="px-4 py-3">{item.name}</td>
                      <td className="px-4 py-3">{item.serialNumber}</td>
                      <td className="px-4 py-3">{formatDate(item.renewalDate)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={renewalTone(item.renewalStatus)}>
                          {item.renewalStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="row-actions">
                          <AssetPreviewButton
                            onClick={() => setPreviewId(item.id)}
                          />
                          {role === "ADMIN" && (
                            <Button
                              type="button"
                              variant="secondary"
                              className="px-2 py-1"
                              title="Editar"
                              onClick={() => setEditId(item.id)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
                          {role === "ADMIN" &&
                            item.renewalStatus === "Vencido" && (
                              <Button
                                className="px-2 py-1"
                                variant="secondary"
                                onClick={() => confirmInactive(item)}
                              >
                                Confirmar inactiva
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
            page={renewalList.page}
            totalPages={renewalList.totalPages}
            onPageChange={renewalList.setPage}
            showingFrom={renewalList.showingFrom}
            showingTo={renewalList.showingTo}
            total={renewalList.total}
          />
        </section>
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
    </div>
  );
}
