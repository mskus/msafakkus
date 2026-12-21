"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Download, Loader2, Send } from "lucide-react";
import type { InteractiveWidget, ProjectRelease, ReleaseAsset } from "@/lib/db/types";

export function InteractiveWidgetBlock({
  widget,
  projectSlug,
  projectName,
  releases = [],
  assets = [],
}: {
  widget: InteractiveWidget;
  projectSlug: string;
  projectName: string;
  releases?: ProjectRelease[];
  assets?: ReleaseAsset[];
}) {
  const [email, setEmail] = useState("");
  const [accountIdentifier, setAccountIdentifier] = useState("");
  const [message, setMessage] = useState("");
  const [submissionType, setSubmissionType] = useState<"feedback" | "bug_report">(
    "feedback"
  );
  const [submitting, setSubmitting] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (widget === "none") return null;

  if (widget === "release_downloads") {
    return (
      <section className="craft-card mt-10 rounded-xl p-6">
        <h3 className="text-base font-semibold text-[var(--text-primary)]">
          Surum Indirmeleri
        </h3>
        <div className="mt-4 space-y-3">
          {assets.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Henuz eklenmis dosya bulunmuyor.
            </p>
          ) : (
            assets.map((asset) => {
              const rel = releases.find((r) => r.id === asset.release_id);
              return (
                <div
                  key={asset.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {asset.label}
                    </div>
                    <div className="font-mono text-xs text-[var(--text-muted)]">
                      {rel?.version_name || "v1.0"} &bull; {asset.file_name}
                    </div>
                  </div>
                  <Link
                    href={`/d/${asset.id}`}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-3.5 text-xs font-medium text-[var(--accent-fg)] transition hover:opacity-90"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Indir</span>
                  </Link>
                </div>
              );
            })
          )}
        </div>
      </section>
    );
  }

  const isDeletion = widget === "account_deletion_form";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/v1/projects/${encodeURIComponent(projectSlug)}/feedback`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            submission_type: isDeletion ? "account_deletion" : submissionType,
            contact_email: email,
            account_identifier: accountIdentifier,
            message:
              message.trim() ||
              (isDeletion ? "Hesap ve veri silme talebi." : ""),
          }),
        }
      );
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Talep gonderilemedi.");
      } else {
        setDoneId(data.id || "ok");
        setMessage("");
      }
    } catch {
      setErrorMsg("Ag baglantisi hatasi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="craft-card mt-10 rounded-xl p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[var(--text-primary)]">
          {isDeletion
            ? `${projectName} — Hesap ve Veri Silme Formu`
            : `${projectName} — Geri Bildirim ve Hata Bildirimi`}
        </h3>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {isDeletion
            ? "Talebiniz gelistirici gelen kutusuna dogrudan duserek takip numarasina baglanir."
            : "Oneri veya hata raporunuz dogrudan yonetim paneline iletilir."}
        </p>
      </div>

      {doneId ? (
        <div className="flex items-start gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-ok)]"
            strokeWidth={1.75}
          />
          <div className="text-sm">
            <div className="font-medium text-[var(--text-primary)]">
              Talebiniz basariyla alindi.
            </div>
            <div className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
              Takip Kodu: {doneId}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {!isDeletion && (
            <div className="flex gap-2">
              {(["feedback", "bug_report"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSubmissionType(t)}
                  className={`h-8 rounded-md border px-3 text-xs font-medium transition cursor-pointer ${
                    submissionType === t
                      ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                      : "border-[var(--border-subtle)] text-[var(--text-muted)]"
                  }`}
                >
                  {t === "feedback" ? "Genel Geri Bildirim" : "Hata Raporu"}
                </button>
              ))}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Iletisim E-posta Adresiniz *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@alanadi.com"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
              />
            </div>

            {isDeletion && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Uygulama Kullanici ID / Hesap Adi *
                </label>
                <input
                  type="text"
                  required
                  value={accountIdentifier}
                  onChange={(e) => setAccountIdentifier(e.target.value)}
                  placeholder="orn. usr_4912 veya kullanici adi"
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              {isDeletion ? "Silme Talebi Notu" : "Mesajiniz *"}
            </label>
            <textarea
              required={!isDeletion}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isDeletion
                  ? "Opsiyonel aciklama ekleyebilirsiniz..."
                  : "Karsilastiginiz durumu veya onerinizi yazin..."
              }
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-[var(--status-danger)]">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span>{isDeletion ? "Silme Talebini Gonder" : "Mesaji Gonder"}</span>
          </button>
        </form>
      )}
    </section>
  );
}
