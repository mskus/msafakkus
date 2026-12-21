"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Eye, EyeOff, FolderPlus, Loader2, RefreshCw, Star } from "lucide-react";
import type { PlatformType, Project } from "@/lib/db/types";

export function ProjectsManagerClient({
  initialProjects,
  githubUsername,
}: {
  initialProjects: Project[];
  githubUsername: string;
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [platformType, setPlatformType] = useState<PlatformType>("android");
  const [packageId, setPackageId] = useState("");
  const [newApiKey, setNewApiKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSync() {
    setSyncing(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/sync", { method: "POST" });
      const data = (await res.json()) as { syncedCount?: number; error?: string };
      if (!res.ok) {
        setMessage(data.error || "Senkronizasyon basarisiz.");
      } else {
        setMessage(`${data.syncedCount ?? 0} GitHub projesi guncellendi.`);
        const refreshed = await fetch("/api/admin/projects").then((r) => r.json());
        if (refreshed.projects) setProjects(refreshed.projects);
      }
    } finally {
      setSyncing(false);
    }
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug:
            slug ||
            name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, ""),
          tagline,
          platform_type: platformType,
          package_id: packageId,
          is_published: true,
        }),
      });
      const data = (await res.json()) as {
        project?: Project;
        rawApiKey?: string;
        error?: string;
      };
      if (!res.ok || !data.project) {
        setMessage(data.error || "Proje olusturulamadi.");
      } else {
        setProjects((prev) => [data.project!, ...prev]);
        setNewApiKey(data.rawApiKey || null);
        setName("");
        setSlug("");
        setTagline("");
        setPackageId("");
        setShowCreate(false);
      }
    } finally {
      setCreating(false);
    }
  }

  async function togglePublish(project: Project) {
    const next = !project.is_published;
    const res = await fetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: next }),
    });
    if (res.ok) {
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, is_published: next } : p))
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            PROJE &amp; SDK YONETIMI
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Tum Projeler ({projects.length})
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onSync}
            disabled={syncing}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>@{githubUsername} Sync</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-90 cursor-pointer"
          >
            <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Kodsuz Proje Ekle</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs">
          {message}
        </div>
      )}

      {newApiKey && (
        <div className="rounded-xl border border-[var(--status-ok)]/50 bg-[var(--status-ok)]/10 p-4 text-xs">
          <div className="font-semibold text-[var(--text-primary)]">
            Yeni Proje Olusturuldu — SDK API Anahtari (tek seferlik gosterim):
          </div>
          <code className="mt-2 block break-all rounded bg-[var(--bg-canvas)] p-2 font-mono text-[11px]">
            {newApiKey}
          </code>
        </div>
      )}

      {showCreate && (
        <form onSubmit={onCreate} className="craft-card space-y-4 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Yeni Proje Olustur (GitHub veya Harici Uygulama)
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Proje Adi *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="orn. Finans Takip Android"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                URL Slug
              </label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="otomatik-uretilir"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Platform
              </label>
              <select
                value={platformType}
                onChange={(e) => setPlatformType(e.target.value as PlatformType)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="android">Android</option>
                <option value="macos">macOS</option>
                <option value="web">Web</option>
                <option value="cli">CLI</option>
                <option value="library">Library / SDK</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Paket ID (Android Play Store icin)
              </label>
              <input
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                placeholder="dev.mskus.uygulama"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Kisa Aciklama (Tagline)
            </label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Tek cumlelik net urun ozeti"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="h-9 rounded-lg border border-[var(--border-subtle)] px-4 text-xs cursor-pointer"
            >
              Vazgec
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
            >
              {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Olustur ve Yayinla</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-3">
        {projects.map((p) => (
          <div
            key={p.id}
            className="craft-card flex flex-col justify-between gap-4 rounded-xl p-5 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                  {p.platform_type}
                </span>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {p.name}
                </h3>
                {p.is_featured && (
                  <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--status-ok)]">
                    VITRIN
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                {p.tagline || p.description || p.slug}
              </p>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--text-muted)]">
                <span>/{p.slug}</span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3" /> {p.github_stars}
                </span>
                <span>SDK Key: {p.api_key_preview || "Tanimli"}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => togglePublish(p)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs cursor-pointer ${
                  p.is_published
                    ? "border-[var(--status-ok)]/40 bg-[var(--status-ok)]/10 text-[var(--status-ok)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                }`}
              >
                {p.is_published ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Yayinda</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Gizli</span>
                  </>
                )}
              </button>

              {p.external_admin_url && (
                <a
                  href={p.external_admin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--status-ok)]/40 bg-[var(--status-ok)]/10 px-2.5 text-xs text-[var(--status-ok)] hover:opacity-80"
                >
                  <span>Proje Admin</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              )}

              <Link
                href={`/projects/${p.slug}/links`}
                target="_blank"
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <span>Baglantilar</span>
              </Link>

              <Link
                href={`/admin/projects/${p.id}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent-bg)] px-3 text-xs font-semibold text-[var(--accent-fg)]"
              >
                <span>Yonet &amp; Loglar</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
