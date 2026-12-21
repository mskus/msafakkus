import Link from "next/link";
import { Terminal, ShieldCheck, ArrowUpRight } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { CommandPalette } from "@/components/ui/command-palette";
import type { SiteSettings } from "@/lib/db/types";

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)]">
              <Terminal className="h-3.5 w-3.5" strokeWidth={1.75} />
            </span>
            <span>{settings.brand_name}</span>
          </Link>

          <nav className="hidden items-center gap-5 text-xs font-medium text-[var(--text-secondary)] md:flex">
            <Link href="/#projects" className="transition hover:text-[var(--text-primary)]">
              Projeler
            </Link>
            <Link href="/hakkimda" className="transition hover:text-[var(--text-primary)]">
              Studyo
            </Link>
            <a
              href={settings.social_links.github || `https://github.com/${settings.github_username}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 transition hover:text-[var(--text-primary)]"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <CommandPalette />
          <ThemeToggle />
          <Link
            href="/admin"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Admin</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="mt-24 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-10 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1">
          <div className="font-medium text-[var(--text-secondary)]">
            {settings.brand_name} &mdash; @{settings.github_username}
          </div>
          <p>
            SHA-256 dogrulanabilir surumler, cerezsiz telemetri ve kodsuz yonetim merkezi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 font-mono text-[11px]">
          <Link href="/hakkimda" className="hover:text-[var(--text-primary)]">
            Hakkinda
          </Link>
          <a href="/sitemap.xml" className="hover:text-[var(--text-primary)]">
            sitemap.xml
          </a>
          <a href="/feed.xml" className="hover:text-[var(--text-primary)]">
            feed.xml
          </a>
          <a href="/app-ads.txt" className="hover:text-[var(--text-primary)]">
            app-ads.txt
          </a>
          <Link href="/admin" className="hover:text-[var(--text-primary)]">
            Komuta Merkezi
          </Link>
        </div>
      </div>
    </footer>
  );
}
