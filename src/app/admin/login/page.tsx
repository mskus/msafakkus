"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FolderGit2, KeyRound, Loader2, Terminal } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onTokenSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Giris basarisiz.");
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("Sunucu baglantisi kurulamadi.");
    } finally {
      setLoading(false);
    }
  }

  async function onGitHubLogin() {
    setOauthLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "github" }),
      });
      const data = (await res.json()) as { redirectUrl?: string; error?: string };
      if (!res.ok || !data.redirectUrl) {
        setError(data.error || "GitHub OAuth baslatilamadi.");
      } else {
        window.location.href = data.redirectUrl;
      }
    } catch {
      setError("OAuth istegi basarisiz.");
    } finally {
      setOauthLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--bg-canvas)] px-4">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Vitrine Don</span>
        </Link>

        <div className="craft-card rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
              <Terminal className="h-4 w-4 text-[var(--text-primary)]" strokeWidth={1.75} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[var(--text-primary)]">
                Komuta Merkezi Girisi
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Tek yonetici korumali erisim (@mskus)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGitHubLogin}
            disabled={oauthLoading}
            className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)] disabled:opacity-50 cursor-pointer"
          >
            {oauthLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FolderGit2 className="h-4 w-4" strokeWidth={1.5} />
            )}
            <span>GitHub OAuth ile Giris Yap (Supabase)</span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              veya erisim anahtari
            </span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          <form onSubmit={onTokenSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Admin Access Token
              </label>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]"
                  strokeWidth={1.5}
                />
                <input
                  type="password"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Yonetici anahtarinizi girin"
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-9 pr-3 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>
              {process.env.NODE_ENV !== "production" && (
                <p className="mt-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                  Yerel gelistirme varsayilan anahtari: <code>studio-local-admin</code>
                </p>
              )}
            </div>

            {error && (
              <p className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3 py-2 text-xs text-[var(--status-danger)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center rounded-lg bg-[var(--accent-bg)] text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Paneli Ac"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
