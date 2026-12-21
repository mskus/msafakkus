"use client";

import { useState } from "react";
import type { InboxSubmission, Project, SubmissionStatus } from "@/lib/db/types";

export function InboxClient({
  initialSubmissions,
  projects,
}: {
  initialSubmissions: InboxSubmission[];
  projects: Project[];
}) {
  const [items, setItems] = useState(initialSubmissions);
  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  async function updateStatus(id: string, status: SubmissionStatus) {
    const res = await fetch("/api/admin/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
          GELEN KUTUSU
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Geri Bildirim, Hata &amp; Hesap Silme Talepleri
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="craft-card rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
          Gelen kutusu bos.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="craft-card rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span
                      className={`rounded px-2 py-0.5 uppercase ${
                        item.submission_type === "account_deletion"
                          ? "bg-[var(--status-danger)]/15 text-[var(--status-danger)]"
                          : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {item.submission_type}
                    </span>
                    <span className="text-[var(--text-primary)]">
                      {item.project_id ? projectMap.get(item.project_id) || "Proje" : "Genel"}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      &bull; {new Date(item.created_at).toLocaleString("tr-TR")}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--text-primary)]">{item.message}</p>

                  <div className="flex flex-wrap gap-4 font-mono text-[11px] text-[var(--text-muted)]">
                    {item.contact_email && <span>E-posta: {item.contact_email}</span>}
                    {item.account_identifier && (
                      <span>Hesap ID: {item.account_identifier}</span>
                    )}
                  </div>
                </div>

                <select
                  value={item.status}
                  onChange={(e) =>
                    updateStatus(item.id, e.target.value as SubmissionStatus)
                  }
                  className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 font-mono text-xs"
                >
                  <option value="open">Acik</option>
                  <option value="in_progress">Islemde</option>
                  <option value="resolved">Cozuldu</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
