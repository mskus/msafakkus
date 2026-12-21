import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const db = getDb();
  const [events, projects, assets] = await Promise.all([
    db.listEvents({ limit: 300 }),
    db.listProjects({ publishedOnly: false }),
    db.listAllAssets(),
  ]);

  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  const engineCounts = {
    google: 0,
    yandex: 0,
    bing: 0,
    other: 0,
    direct: 0,
  };

  const sourceCounts = {
    web: 0,
    web_sdk: 0,
    android_sdk: 0,
    desktop_sdk: 0,
  };

  for (const ev of events) {
    if (ev.search_engine === "google") engineCounts.google += 1;
    else if (ev.search_engine === "yandex") engineCounts.yandex += 1;
    else if (ev.search_engine === "bing") engineCounts.bing += 1;
    else if (ev.search_engine === "other" || ev.search_engine === "duckduckgo") {
      engineCounts.other += 1;
    } else {
      engineCounts.direct += 1;
    }

    if (ev.source in sourceCounts) {
      sourceCounts[ev.source as keyof typeof sourceCounts] += 1;
    }
  }

  const authEvents = events.filter(
    (e) =>
      e.event_type === "auth_login" ||
      e.event_type === "auth_logout" ||
      e.event_type === "session_start" ||
      e.event_type === "session_end"
  );

  const sortedAssets = [...assets].sort(
    (a, b) => b.download_count - a.download_count
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
          ANALITIK &amp; ARAMA MOTORU TRAFIGI
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Oturumlar, Arama Motorlari ve Indirmeler
        </h1>
      </div>

      {/* Search Engine Attribution */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Google Arama", val: engineCounts.google },
          { label: "Yandex Arama", val: engineCounts.yandex },
          { label: "Bing Arama", val: engineCounts.bing },
          { label: "Diger Referrer", val: engineCounts.other },
          { label: "Direkt / Uygulama", val: engineCounts.direct },
        ].map((item) => (
          <div key={item.label} className="craft-card rounded-xl p-4">
            <div className="text-xs text-[var(--text-muted)]">{item.label}</div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">
              {item.val}
            </div>
          </div>
        ))}
      </div>

      {/* Platform SDK Sources */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Web Vitrin", val: sourceCounts.web },
          { label: "Harici Web SDK (tracker.js)", val: sourceCounts.web_sdk },
          { label: "Android Kotlin SDK", val: sourceCounts.android_sdk },
          { label: "Masaustu SDK", val: sourceCounts.desktop_sdk },
        ].map((s) => (
          <div key={s.label} className="craft-card rounded-xl p-4">
            <div className="text-xs text-[var(--text-muted)]">{s.label}</div>
            <div className="mt-2 font-mono text-xl font-semibold tabular-nums">
              {s.val}
            </div>
          </div>
        ))}
      </div>

      {/* Top Downloads */}
      <section className="craft-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            En Cok Indirilen Dosyalar (APK / DMG / ZIP)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Dosya</th>
                <th className="px-4 py-3">Proje</th>
                <th className="px-4 py-3">Platform</th>
                <th className="px-4 py-3 text-right">Indirme</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {sortedAssets.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                    {a.label}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {projectMap.get(a.project_id) || "-"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-muted)]">
                    {a.platform}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                    {a.download_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Auth Login/Logout & Session Start/End Log */}
      <section className="craft-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Uygulamalara Girenler &amp; Cikanlar (Son Oturumlar)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3">Proje</th>
                <th className="px-4 py-3">Kullanici</th>
                <th className="px-4 py-3">Cihaz / OS</th>
                <th className="px-4 py-3 text-right">Tarih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {authEvents.slice(0, 40).map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    {ev.event_type}
                  </td>
                  <td className="px-4 py-3">
                    {ev.project_id ? projectMap.get(ev.project_id) || "-" : "Vitrin"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    {ev.actor_label || ev.session_hash.slice(0, 12)}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {ev.device_model || ev.os_info || "-"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[11px] text-[var(--text-muted)]">
                    {new Date(ev.created_at).toLocaleString("tr-TR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
