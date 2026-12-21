"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Download,
  FolderGit2,
  Loader2,
  Radio,
  RefreshCw,
  X,
} from "lucide-react";
import type { ActivityEvent, Project } from "@/lib/db/types";

interface Props {
  initialProjects: Project[];
  initialEvents: ActivityEvent[];
  totalDownloads: number;
  openInboxCount: number;
  githubUsername: string;
}

const EVENT_BADGE: Record<string, { label: string; dot: string }> = {
  session_start: { label: "GIRIS", dot: "bg-[var(--status-ok)]" },
  auth_login: { label: "OTURUM ACTI", dot: "bg-[var(--status-ok)]" },
  session_heartbeat: { label: "AKTIF", dot: "bg-[var(--status-ok)]" },
  session_end: { label: "CIKIS", dot: "bg-[var(--text-muted)]" },
  auth_logout: { label: "OTURUM KAPATTI", dot: "bg-[var(--text-muted)]" },
  page_view: { label: "GORUNTULEME", dot: "bg-zinc-400" },
  asset_download: { label: "INDIRME", dot: "bg-[var(--status-ok)]" },
  app_crash: { label: "COKME", dot: "bg-[var(--status-danger)]" },
  web_error: { label: "JS HATA", dot: "bg-[var(--status-danger)]" },
  custom_event: { label: "OLAY", dot: "bg-zinc-300" },
  admin_login: { label: "ADMIN GIRIS", dot: "bg-[var(--status-warn)]" },
  admin_action: { label: "ADMIN ISLEM", dot: "bg-[var(--status-warn)]" },
};

export function CommandCenterClient({
  initialProjects,
  initialEvents,
  totalDownloads,
  openInboxCount,
  githubUsername,
}: Props) {
  const [projects, setProjects] = useState(initialProjects);
  const [events, setEvents] = useState(initialEvents);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [livePolling, setLivePolling] = useState(true);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [referenceTime, setReferenceTime] = useState<number>(() =>
    initialEvents[0] ? new Date(initialEvents[0].created_at).getTime() : 0
  );

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const refreshFeed = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/analytics?limit=80", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        events?: ActivityEvent[];
        projects?: Project[];
      };
      if (data.events) setEvents(data.events);
      if (data.projects) setProjects(data.projects);
      setReferenceTime(Date.now());
    } catch {}
  }, []);

  useEffect(() => {
    if (!livePolling) return;
    const timer = setInterval(refreshFeed, 5000);
    return () => clearInterval(timer);
  }, [livePolling, refreshFeed]);

  async function onSyncGitHub() {
    setSyncing(true);
    setSyncStatus(null);
    try {
      const res = await fetch("/api/admin/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: githubUsername, autoPublishNew: true }),
      });
      const data = (await res.json()) as { syncedCount?: number; error?: string };
      if (!res.ok) {
        setSyncStatus(data.error || "Senkronizasyon hatasi.");
      } else {
        setSyncStatus(`${data.syncedCount ?? 0} GitHub deposu senkronize edildi.`);
        await refreshFeed();
      }
    } catch {
      setSyncStatus("GitHub API baglantisi basarisiz.");
    } finally {
      setSyncing(false);
    }
  }

  async function onSendTestSignal() {
    setSendingTest(true);
    try {
      const firstProj = projects[0];
      await fetch("/api/admin/test-signal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: firstProj?.id,
          eventType: "auth_login",
        }),
      });
      await refreshFeed();
    } finally {
      setSendingTest(false);
    }
  }

  const openErrorCount = useMemo(
    () =>
      events.filter(
        (e) =>
          (e.event_type === "app_crash" || e.event_type === "web_error") &&
          !e.error_resolved
      ).length,
    [events]
  );

  const uniqueActiveSessions = useMemo(() => {
    const cutoff = referenceTime - 30 * 60_000;
    const set = new Set<string>();
    for (const ev of events) {
      if (new Date(ev.created_at).getTime() >= cutoff) {
        set.add(ev.session_hash);
      }
    }
    return set.size;
  }, [events, referenceTime]);

  const sessionTimeline = useMemo(() => {
    if (!selectedSession) return [];
    return events
      .filter((e) => e.session_hash === selectedSession)
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
  }, [events, selectedSession]);

  return (
    <div className="space-y-8">
      {/* Header + Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            KOMUTA MERKEZI
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Canli Ekosistem &amp; Girenler-Cikanlar
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSendTestSignal}
            disabled={sendingTest}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] cursor-pointer"
          >
            {sendingTest ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Radio className="h-3.5 w-3.5 text-[var(--status-ok)]" strokeWidth={1.75} />
            )}
            <span>Test Sinyali Gonder</span>
          </button>

          <button
            type="button"
            onClick={onSyncGitHub}
            disabled={syncing}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} strokeWidth={1.75} />
            <span>GitHub (@{githubUsername}) Senkronize Et</span>
          </button>
        </div>
      </div>

      {syncStatus && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs text-[var(--text-primary)]">
          {syncStatus}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="craft-card rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Projeler</span>
            <FolderGit2 className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold tabular-nums">
            {projects.length}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            {projects.filter((p) => p.is_published).length} yayinda
          </div>
        </div>

        <div className="craft-card rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Toplam Indirme</span>
            <Download className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold tabular-nums">
            {totalDownloads}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            APK, DMG ve kaynak kod
          </div>
        </div>

        <div className="craft-card rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Son 30dk Oturum</span>
            <Activity className="h-4 w-4 text-[var(--status-ok)]" strokeWidth={1.5} />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold tabular-nums">
            {uniqueActiveSessions}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            Web + Android + Masaustu
          </div>
        </div>

        <div className="craft-card rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Acik Hata / Gelen</span>
            <AlertTriangle className="h-4 w-4 text-[var(--status-warn)]" strokeWidth={1.5} />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold tabular-nums">
            {openErrorCount} / {openInboxCount}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            Cokme raporu / Gelen talepler
          </div>
        </div>
      </div>

      {/* Live Stream Table */}
      <section className="craft-card rounded-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2 w-2 rounded-full ${
                livePolling ? "bg-[var(--status-ok)] animate-pulse" : "bg-[var(--text-muted)]"
              }`}
            />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Canli Girenler-Cikanlar ve Aktivite Akisi
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLivePolling((v) => !v)}
              className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-[11px] text-[var(--text-secondary)] cursor-pointer"
            >
              {livePolling ? "Canli Akis: ACIK (5s)" : "Canli Akis: DURDURULDU"}
            </button>
            <Link
              href="/admin/analytics"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <span>Tum Analitik</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Olay</th>
                <th className="px-4 py-3">Proje / Kaynak</th>
                <th className="px-4 py-3">Kullanici / Oturum</th>
                <th className="px-4 py-3">Ekran / Yol</th>
                <th className="px-4 py-3">Cihaz &amp; Arama</th>
                <th className="px-4 py-3 text-right">Zaman</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {events.slice(0, 25).map((ev) => {
                const badge = EVENT_BADGE[ev.event_type] || {
                  label: ev.event_type.toUpperCase(),
                  dot: "bg-zinc-400",
                };
                const proj = ev.project_id ? projectMap.get(ev.project_id) : null;
                return (
                  <tr
                    key={ev.id}
                    onClick={() => setSelectedSession(ev.session_hash)}
                    className="cursor-pointer transition hover:bg-[var(--bg-elevated)]"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                        <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--text-primary)]">
                        {proj ? proj.name : "Vitrin Web"}
                      </div>
                      <div className="font-mono text-[10px] text-[var(--text-muted)]">
                        {ev.source}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <div className="text-[var(--text-primary)]">
                        {ev.actor_label || "Anonim"}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        {ev.session_hash.slice(0, 14)}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-secondary)] max-w-[200px] truncate">
                      {ev.path_or_screen || "/"}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      <div>
                        {ev.device_model || ev.os_info || "-"}
                        {ev.app_version ? ` (${ev.app_version})` : ""}
                      </div>
                      {ev.search_engine !== "none" && (
                        <div className="font-mono text-[10px] text-[var(--status-ok)]">
                          kaynak: {ev.search_engine}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                      {new Date(ev.created_at).toLocaleTimeString("tr-TR", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Project Matrix */}
      <section className="craft-card rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Projelerim — Hizli Durum
          </h2>
          <Link
            href="/admin/projects"
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Tumunu Yonet &rarr;
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.slice(0, 6).map((p) => (
            <Link
              key={p.id}
              href={`/admin/projects/${p.id}`}
              className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 transition hover:border-[var(--border-strong)]"
            >
              <div className="min-w-0 pr-3">
                <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                  {p.name}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {p.platform_type.toUpperCase()} &bull; {p.is_published ? "Yayinda" : "Taslak"}
                  {p.maintenance_mode ? " • BAKIM" : ""}
                  {p.force_update ? " • ZORUNLU GUNCELLEME" : ""}
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            </Link>
          ))}
        </div>
      </section>

      {/* Session Journey Drawer */}
      {selectedSession && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
          onClick={() => setSelectedSession(null)}
        >
          <div
            className="h-full w-full max-w-md overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--bg-surface)] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  OTURUM ZAMAN CIZELGESI
                </span>
                <h3 className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                  {selectedSession}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {sessionTimeline.map((item) => {
                const proj = item.project_id
                  ? projectMap.get(item.project_id)
                  : null;
                return (
                  <div
                    key={item.id}
                    className="relative border-l border-[var(--border-strong)] pl-4 pb-2"
                  >
                    <span className="absolute -left-1 top-1.5 h-2 w-2 rounded-full bg-[var(--text-primary)]" />
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {item.event_type}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {new Date(item.created_at).toLocaleTimeString("tr-TR")}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[var(--text-secondary)]">
                      {proj ? proj.name : "Vitrin"} &rarr;{" "}
                      <span className="font-mono">{item.path_or_screen || "/"}</span>
                    </div>
                    {item.actor_label && (
                      <div className="mt-0.5 font-mono text-[10px] text-[var(--status-ok)]">
                        kullanici: {item.actor_label}
                      </div>
                    )}
                    {item.error_message && (
                      <div className="mt-1 rounded bg-[var(--status-danger)]/10 p-2 font-mono text-[10px] text-[var(--status-danger)]">
                        {item.error_message}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
