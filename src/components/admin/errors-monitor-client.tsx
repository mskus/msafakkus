"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Radio } from "lucide-react";
import type { ActivityEvent, Project } from "@/lib/db/types";

export function ErrorsMonitorClient({
  initialErrors,
  projects,
}: {
  initialErrors: ActivityEvent[];
  projects: Project[];
}) {
  const [errors, setErrors] = useState(initialErrors);
  const [simulating, setSimulating] = useState(false);

  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  async function toggleResolve(ev: ActivityEvent) {
    const next = !ev.error_resolved;
    const res = await fetch("/api/admin/analytics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: ev.id, resolved: next }),
    });
    if (res.ok) {
      setErrors((prev) =>
        prev.map((item) =>
          item.id === ev.id ? { ...item, error_resolved: next } : item
        )
      );
    }
  }

  async function simulateCrash() {
    setSimulating(true);
    try {
      const res = await fetch("/api/admin/test-signal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: projects[0]?.id,
          eventType: "app_crash",
        }),
      });
      const data = (await res.json()) as { event?: ActivityEvent };
      if (data.event) {
        setErrors((prev) => [data.event!, ...prev]);
      }
    } finally {
      setSimulating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            HATA &amp; COKME IZLEYICI
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Uygulama Cokmeleri ve JS Hatalari
          </h1>
        </div>

        <button
          type="button"
          onClick={simulateCrash}
          disabled={simulating}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium hover:border-[var(--border-strong)] cursor-pointer"
        >
          <Radio className="h-3.5 w-3.5 text-[var(--status-danger)]" />
          <span>Ornek Cokme Simule Et</span>
        </button>
      </div>

      {errors.length === 0 ? (
        <div className="craft-card rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
          Harika. Henuz bildirilmis uygulama cokmesi veya JS hatasi yok.
        </div>
      ) : (
        <div className="space-y-3">
          {errors.map((ev) => (
            <div key={ev.id} className="craft-card rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {ev.error_resolved ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--status-ok)]" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-[var(--status-danger)]" />
                    )}
                    <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                      {ev.event_type} &bull; {ev.event_name || "Exception"}
                    </span>
                    <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                      {ev.project_id ? projectMap.get(ev.project_id) || "Proje" : "Web"}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    {ev.error_message || "Bilinmeyen hata"}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    {ev.device_model || ev.os_info || "-"} &bull; Surum:{" "}
                    {ev.app_version || "-"} &bull;{" "}
                    {new Date(ev.created_at).toLocaleString("tr-TR")}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleResolve(ev)}
                  className={`h-8 rounded-md border px-3 text-xs font-medium cursor-pointer ${
                    ev.error_resolved
                      ? "border-[var(--status-ok)]/40 bg-[var(--status-ok)]/10 text-[var(--status-ok)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  }`}
                >
                  {ev.error_resolved ? "Cozuldu (Geri Ac)" : "Cozuldu Isaretle"}
                </button>
              </div>

              {ev.error_stack && (
                <pre className="mt-3 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-secondary)]">
                  {ev.error_stack}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
