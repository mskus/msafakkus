"use client";

import { useState } from "react";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import type { ActivityEvent, SiteSettings } from "@/lib/db/types";

export function SettingsClient({
  initialSettings,
  dbMode,
  r2Configured,
  auditLogs,
}: {
  initialSettings: SiteSettings;
  dbMode: "supabase" | "local";
  r2Configured: boolean;
  auditLogs: ActivityEvent[];
}) {
  const [brandName, setBrandName] = useState(initialSettings.brand_name);
  const [headline, setHeadline] = useState(initialSettings.headline);
  const [subheadline, setSubheadline] = useState(initialSettings.subheadline);
  const [bio, setBio] = useState(initialSettings.bio);
  const [githubUsername, setGithubUsername] = useState(initialSettings.github_username);
  const [contactEmail, setContactEmail] = useState(initialSettings.contact_email);
  const [githubLink, setGithubLink] = useState(initialSettings.social_links.github || "");
  const [xLink, setXLink] = useState(initialSettings.social_links.x || "");
  const [linkedinLink, setLinkedinLink] = useState(
    initialSettings.social_links.linkedin || ""
  );
  const [playStoreLink, setPlayStoreLink] = useState(
    initialSettings.social_links.play_store || ""
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/seo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand_name: brandName,
          headline,
          subheadline,
          bio,
          github_username: githubUsername,
          contact_email: contactEmail,
          social_links: {
            github: githubLink,
            x: xLink,
            linkedin: linkedinLink,
            play_store: playStoreLink,
          },
        }),
      });
      setMsg(res.ok ? "Studyo ayarlari guncellendi." : "Kaydetme hatasi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
          STUDYO AYARLARI &amp; ALTYAPI
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Profil, Marka ve Guvenlik Kayitlari
        </h1>
      </div>

      {/* Infrastructure Status */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="craft-card rounded-xl p-4">
          <div className="font-mono text-[11px] text-[var(--text-muted)]">
            VERITABANI MODU
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold">
            <span className="h-2 w-2 rounded-full bg-[var(--status-ok)]" />
            <span>
              {dbMode === "supabase"
                ? "Supabase Postgres (Production)"
                : "Yerel Kalici Depo (.data/studio-db.json)"}
            </span>
          </div>
        </div>
        <div className="craft-card rounded-xl p-4">
          <div className="font-mono text-[11px] text-[var(--text-muted)]">
            DOSYA DEPOLAMA (APK / ZIP)
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold">
            <span
              className={`h-2 w-2 rounded-full ${
                r2Configured ? "bg-[var(--status-ok)]" : "bg-[var(--status-warn)]"
              }`}
            />
            <span>
              {r2Configured
                ? "Cloudflare R2 (Presigned PUT Aktif)"
                : "Yerel Dev Depolama + GitHub Releases"}
            </span>
          </div>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs">
          {msg}
        </div>
      )}

      <form onSubmit={onSave} className="craft-card space-y-4 rounded-2xl p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Marka / Domain Adi
            </label>
            <input
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              GitHub Kullanici Adi
            </label>
            <input
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Iletisim E-posta (Sozlesme sablonlarina otomatik eklenir)
            </label>
            <input
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              GitHub Profil URL
            </label>
            <input
              value={githubLink}
              onChange={(e) => setGithubLink(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-[var(--text-secondary)]">
            Ana Baslik (Hero Headline)
          </label>
          <input
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-[var(--text-secondary)]">
            Alt Baslik (Subheadline)
          </label>
          <textarea
            rows={2}
            value={subheadline}
            onChange={(e) => setSubheadline(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">X / Twitter</label>
            <input
              value={xLink}
              onChange={(e) => setXLink(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">LinkedIn</label>
            <input
              value={linkedinLink}
              onChange={(e) => setLinkedinLink(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Google Play Geliştirici URL</label>
            <input
              value={playStoreLink}
              onChange={(e) => setPlayStoreLink(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-[var(--text-secondary)]">Kisa Biyografi (Schema.org Person)</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          <span>Profili Kaydet</span>
        </button>
      </form>

      {/* Admin Audit Logs */}
      <section className="craft-card overflow-hidden rounded-2xl">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-5 py-4">
          <ShieldCheck className="h-4 w-4 text-[var(--status-ok)]" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Yonetici Guvenlik &amp; Denetim Kayitlari
          </h2>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {auditLogs.length === 0 ? (
            <div className="px-5 py-6 text-xs text-[var(--text-muted)]">
              Henuz yonetici islem kaydi yok.
            </div>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
              >
                <div className="font-mono">
                  <span className="text-[var(--text-primary)]">{log.event_type}</span>{" "}
                  <span className="text-[var(--text-muted)]">({log.event_name})</span>{" "}
                  &bull; @{log.actor_label}
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {new Date(log.created_at).toLocaleString("tr-TR")}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
