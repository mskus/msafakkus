"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Download,
  Loader2,
  LogIn,
  LogOut,
  Radio,
  RefreshCw,
  Terminal,
} from "lucide-react";
import type { ActivityEvent, ProjectLog, ProjectLogLevel } from "@/lib/db/types";

interface TelemetryData {
  logs: ProjectLog[];
  events: ActivityEvent[];
  summary: {
    activeSessions: number;
    logins: number;
    logouts: number;
    downloads: number;
    errors: number;
    totalLogs: number;
  };
  health: {
    ok: boolean;
    status: number;
    latencyMs: number;
    url: string;
  } | null;
}

const LEVEL_STYLES: Record<ProjectLogLevel, string> = {
  debug: "border-[var(--border-subtle)] text-[var(--text-muted)]",
  info: "border-[var(--border-strong)] text-[var(--text-primary)]",
  warn: "border-amber-500/40 text-amber-400",
  error: "border-red-500/40 text-red-400",
  fatal: "border-red-600/60 bg-red-500/10 text-red-400",
};

export function ProjectLiveLogsPanel({
  projectId,
  projectSlug,
  healthCheckUrl,
}: {
  projectId: string;
  projectSlug: string;
  healthCheckUrl?: string;
}) {
  const [data, setData] = useState<TelemetryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState<string>("");
  const [search, setSearch] = useState("");
  const [subTab, setSubTab] = useState<"logs" | "traffic">("logs");
  const [sendingTest, setSendingTest] = useState(false);

  const loadData = useCallback(
    async (ping = false) => {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (level) qs.set("level", level);
        if (ping) qs.set("ping", "1");
        const res = await fetch(
          `/api/admin/projects/${projectId}/telemetry?${qs.toString()}`
        );
        if (res.ok) {
          const json = (await res.json()) as TelemetryData;
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [projectId, level]
  );

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (level) qs.set("level", level);
    fetch(`/api/admin/projects/${projectId}/telemetry?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: TelemetryData | null) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, level]);

  async function sendTestLog() {
    setSendingTest(true);
    try {
      await fetch(`/api/admin/projects/${projectId}/telemetry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_log" }),
      });
      await loadData(false);
    } finally {
      setSendingTest(false);
    }
  }

  const filteredLogs = (data?.logs ?? []).filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.message.toLowerCase().includes(q) ||
      l.source.toLowerCase().includes(q) ||
      l.actor_label.toLowerCase().includes(q)
    );
  });

  const filteredEvents = (data?.events ?? []).filter((e) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.event_type.toLowerCase().includes(q) ||
      e.actor_label.toLowerCase().includes(q) ||
      e.path_or_screen.toLowerCase().includes(q) ||
      e.error_message.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="craft-card rounded-xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">Aktif Oturum</span>
            <Activity className="h-3.5 w-3.5 text-[var(--status-ok)]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {data?.summary.activeSessions ?? 0}
          </div>
        </div>
        <div className="craft-card rounded-xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">Girenler (Login)</span>
            <LogIn className="h-3.5 w-3.5 text-[var(--status-ok)]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {data?.summary.logins ?? 0}
          </div>
        </div>
        <div className="craft-card rounded-xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">Cikanlar (Logout)</span>
            <LogOut className="h-3.5 w-3.5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {data?.summary.logouts ?? 0}
          </div>
        </div>
        <div className="craft-card rounded-xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">Indirmeler</span>
            <Download className="h-3.5 w-3.5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {data?.summary.downloads ?? 0}
          </div>
        </div>
        <div className="craft-card rounded-xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">Acik Hata</span>
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--status-danger)]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {data?.summary.errors ?? 0}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="craft-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("logs")}
            className={`h-8 rounded-lg px-3 text-xs font-medium cursor-pointer ${
              subTab === "logs"
                ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                : "border border-[var(--border-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            Yapilandirilmis Loglar ({data?.logs.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("traffic")}
            className={`h-8 rounded-lg px-3 text-xs font-medium cursor-pointer ${
              subTab === "traffic"
                ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                : "border border-[var(--border-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            Girenler / Cikanlar / Indirenler ({data?.events.length ?? 0})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Log veya kullanici ara..."
            className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs"
          />
          {subTab === "logs" && (
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs"
            >
              <option value="">Tum Seviyeler</option>
              <option value="info">INFO</option>
              <option value="warn">WARN</option>
              <option value="error">ERROR</option>
              <option value="fatal">FATAL</option>
              <option value="debug">DEBUG</option>
            </select>
          )}
          {healthCheckUrl && (
            <button
              type="button"
              onClick={() => void loadData(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Radio className="h-3.5 w-3.5 text-[var(--status-ok)]" />
              <span>Saglik Ping</span>
            </button>
          )}
          <button
            type="button"
            onClick={sendTestLog}
            disabled={sendingTest}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Test Logu At</span>
          </button>
          <button
            type="button"
            onClick={() => void loadData(false)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
            aria-label="Yenile"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {data?.health && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs">
          Saglik Kontrolu ({data.health.url}):{" "}
          <span
            className={
              data.health.ok ? "text-[var(--status-ok)]" : "text-[var(--status-danger)]"
            }
          >
            {data.health.ok ? `ONLINE (HTTP ${data.health.status})` : "ERISILEMEDI"}
          </span>{" "}
          &bull; {data.health.latencyMs}ms
        </div>
      )}

      {/* Stream Body */}
      {loading && !data ? (
        <div className="craft-card flex items-center justify-center gap-2 rounded-2xl p-10 text-xs text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Canli loglar yukleniyor...</span>
        </div>
      ) : subTab === "logs" ? (
        <div className="craft-card overflow-hidden rounded-2xl">
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
            POST /api/v1/projects/{projectSlug}/logs &bull; Header: X-Project-Key
          </div>
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              Henuz yapilandirilmis log kaydi yok. &ldquo;Test Logu At&rdquo; butonuna
              tiklayabilir veya projenizden{" "}
              <code className="font-mono">/api/v1/projects/{projectSlug}/logs</code>{" "}
              uc noktasina POST istegi gonderebilirsiniz.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] font-mono text-xs">
              {filteredLogs.map((l) => (
                <div key={l.id} className="space-y-1 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] uppercase ${LEVEL_STYLES[l.level]}`}
                      >
                        {l.level}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        [{l.source}]
                      </span>
                      {l.actor_label && (
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          @{l.actor_label}
                        </span>
                      )}
                      {l.request_path && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {l.request_path}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {new Date(l.created_at).toLocaleString("tr-TR")}
                    </span>
                  </div>
                  <div className="text-[var(--text-primary)]">{l.message}</div>
                  {l.context && Object.keys(l.context).length > 0 && (
                    <pre className="overflow-x-auto rounded bg-[var(--bg-canvas)] p-2 text-[10px] text-[var(--text-muted)]">
                      {JSON.stringify(l.context)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="craft-card overflow-x-auto rounded-2xl">
          {filteredEvents.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              Bu proje icin henuz oturum, giris/cikis veya indirme kaydi bulunmuyor.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Olay</th>
                  <th className="px-4 py-3">Kullanici / Oturum</th>
                  <th className="px-4 py-3">Ekran / Yol</th>
                  <th className="px-4 py-3">Surum / Cihaz</th>
                  <th className="px-4 py-3 text-right">Zaman</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-primary)]">
                      {ev.event_type}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-secondary)]">
                      {ev.actor_label || ev.session_hash.slice(0, 12)}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {ev.path_or_screen || ev.error_message || "-"}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {ev.app_version || ev.source} {ev.os_info ? `· ${ev.os_info}` : ""}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-[10px] text-[var(--text-muted)]">
                      {new Date(ev.created_at).toLocaleString("tr-TR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
