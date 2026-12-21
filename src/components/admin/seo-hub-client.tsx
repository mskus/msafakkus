"use client";

import { useState } from "react";
import { ExternalLink, Globe, Loader2, Radio, Save } from "lucide-react";
import type { SeoPingLog, SiteSettings } from "@/lib/db/types";

export function SeoHubClient({
  initialSettings,
  initialLogs,
}: {
  initialSettings: SiteSettings;
  initialLogs: SeoPingLog[];
}) {
  const [canonicalUrl, setCanonicalUrl] = useState(initialSettings.canonical_url);
  const [googleKey, setGoogleKey] = useState(initialSettings.google_site_verification);
  const [yandexKey, setYandexKey] = useState(initialSettings.yandex_verification);
  const [bingKey, setBingKey] = useState(initialSettings.bing_verification);
  const [indexNowKey, setIndexNowKey] = useState(initialSettings.indexnow_key);
  const [indexNowEnabled, setIndexNowEnabled] = useState(
    initialSettings.indexnow_enabled
  );
  const [appAdsTxt, setAppAdsTxt] = useState(initialSettings.app_ads_txt);
  const [logs, setLogs] = useState(initialLogs);
  const [saving, setSaving] = useState(false);
  const [pinging, setPinging] = useState(false);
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
          canonical_url: canonicalUrl,
          google_site_verification: googleKey,
          yandex_verification: yandexKey,
          bing_verification: bingKey,
          indexnow_key: indexNowKey,
          indexnow_enabled: indexNowEnabled,
          app_ads_txt: appAdsTxt,
        }),
      });
      if (res.ok) {
        setMsg(
          "Google, Yandex, Bing dogrulama anahtarlari ve app-ads.txt kaydedildi."
        );
      } else {
        setMsg("Kaydetme hatasi.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function onPingIndexNow() {
    setPinging(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/seo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as { summary?: string };
      setMsg(data.summary || "IndexNow istegi tamamlandi.");
      const refreshed = await fetch("/api/admin/seo").then((r) => r.json());
      if (refreshed.logs) setLogs(refreshed.logs);
    } finally {
      setPinging(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            GOOGLE, YANDEX &amp; BING SEO MERKEZI
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Arama Motoru Dogrulama &amp; IndexNow
          </h1>
        </div>

        <button
          type="button"
          onClick={onPingIndexNow}
          disabled={pinging}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
        >
          {pinging ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Radio className="h-3.5 w-3.5" />
          )}
          <span>IndexNow ile Yandex &amp; Bing&apos;e Bildir</span>
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs">
          {msg}
        </div>
      )}

      {/* Discovery Endpoints */}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "sitemap.xml", href: "/sitemap.xml" },
          { label: "robots.txt", href: "/robots.txt" },
          { label: "feed.xml (RSS)", href: "/feed.xml" },
          { label: "llms.txt", href: "/llms.txt" },
          { label: "app-ads.txt", href: "/app-ads.txt" },
          { label: "IndexNow Key", href: `/${indexNowKey}.txt` },
        ].map((link) => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className="craft-card craft-card-hover flex items-center justify-between rounded-xl px-3.5 py-3 font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <span className="truncate">{link.label}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        ))}
      </div>

      <form onSubmit={onSave} className="craft-card space-y-5 rounded-2xl p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Globe className="h-4 w-4" />
          <span>Webmaster Dogrulama Anahtarlari &amp; Kanonik Alan Adi</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Kanonik Site Adresi (Canli Domain)
            </label>
            <input
              value={canonicalUrl}
              onChange={(e) => setCanonicalUrl(e.target.value)}
              placeholder="https://mskus.dev"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Google Search Console (google-site-verification)
            </label>
            <input
              value={googleKey}
              onChange={(e) => setGoogleKey(e.target.value)}
              placeholder="Google meta dogrulama kodu"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Yandex Webmaster (yandex-verification &amp; /yandex_*.html)
            </label>
            <input
              value={yandexKey}
              onChange={(e) => setYandexKey(e.target.value)}
              placeholder="Yandex dogrulama kodu"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Bing Webmaster Tools (msvalidate.01 &amp; /BingSiteAuth.xml)
            </label>
            <input
              value={bingKey}
              onChange={(e) => setBingKey(e.target.value)}
              placeholder="Bing XML/meta dogrulama kodu"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              IndexNow Anahtari (Yandex &amp; Bing Anlik Indeks)
            </label>
            <input
              value={indexNowKey}
              onChange={(e) => setIndexNowKey(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={indexNowEnabled}
                onChange={(e) => setIndexNowEnabled(e.target.checked)}
              />
              <span>Yeni proje veya sayfa yayinlandiginda IndexNow otomatik calissin</span>
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-[var(--text-secondary)]">
            app-ads.txt Icerigi (Google AdMob / Play Store Dogrulamasi)
          </label>
          <textarea
            rows={4}
            value={appAdsTxt}
            onChange={(e) => setAppAdsTxt(e.target.value)}
            placeholder="google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" />
          <span>SEO Ayarlarini Kaydet</span>
        </button>
      </form>

      {/* Ping History */}
      <section className="craft-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            IndexNow Bildirim Gecmisi
          </h2>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {logs.map((log) => (
            <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
              <div>
                <div className="font-mono text-[var(--text-primary)]">
                  [{log.status_code}] {log.response_summary}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {log.urls.join(", ")}
                </div>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {new Date(log.created_at).toLocaleString("tr-TR")}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
