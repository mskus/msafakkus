"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Cpu,
  ExternalLink,
  FileText,
  FolderGit2,
  Gauge,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Terminal,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const NAV_ITEMS = [
  { href: "/admin", label: "Komuta Merkezi", icon: LayoutDashboard },
  { href: "/admin/projects", label: "Projeler & SDK", icon: FolderGit2 },
  { href: "/admin/integrate", label: "Hizli Entegrasyon & AI", icon: Cpu },
  { href: "/admin/ai-usage", label: "Yapay Zeka & Token", icon: Gauge },
  { href: "/admin/pages", label: "Sayfa & Sozlesme", icon: FileText },
  { href: "/admin/analytics", label: "Analitik & Oturumlar", icon: Activity },
  { href: "/admin/errors", label: "Hata & Cokme", icon: AlertTriangle },
  { href: "/admin/seo", label: "SEO (Google/Yandex/Bing)", icon: Globe },
  { href: "/admin/inbox", label: "Gelen Kutusu", icon: Inbox },
  { href: "/admin/settings", label: "Studyo Ayarlari", icon: Settings },
];

export function AdminShell({
  children,
  actor,
}: {
  children: React.ReactNode;
  actor: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function onLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
              <Terminal className="h-3.5 w-3.5" strokeWidth={1.75} />
            </span>
            <div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Dev Studio Hub
              </div>
              <div className="font-mono text-[10px] text-[var(--text-muted)]">
                @{actor}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-[var(--text-muted)] lg:hidden"
            aria-label="Menuyu kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] border border-transparent"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
        <Link
          href="/"
          className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <span>Canli Vitrine Git</span>
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
        </Link>
        <div className="flex items-center justify-between gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={onLogout}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Cikis</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-canvas)] lg:block">
        <div className="sticky top-0 h-dvh">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 text-xs"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            Admin @{actor}
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
