import Link from "next/link";
import {
  ArrowLeft,
  Download,
  FileText,
  Globe,
  Link2,
  ShieldCheck,
} from "lucide-react";
import type { DynamicPage, Project } from "@/lib/db/types";

export function ProjectMicrositeNav({
  project,
  pages,
  activeTab,
  latestVersion,
}: {
  project: Project;
  pages: DynamicPage[];
  activeTab: "overview" | "download" | "links" | string;
  latestVersion?: string;
}) {
  const base = `/projects/${project.slug}`;
  const publishedPages = pages.filter((p) => p.is_published);

  return (
    <div className="mb-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono text-[11px] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3 w-3" strokeWidth={1.6} />
            <span>Studyo</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--status-ok)]" />
            <Link
              href={base}
              className="text-sm font-semibold tracking-tight text-[var(--text-primary)]"
            >
              {project.name}
            </Link>
            {latestVersion && (
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {latestVersion}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[var(--text-muted)]">
          <span>{project.platform_type}</span>
          {project.package_id && (
            <>
              <span>&bull;</span>
              <span className="hidden sm:inline">{project.package_id}</span>
            </>
          )}
        </div>
      </div>

      <nav
        aria-label={`${project.name} mikro-site menusu`}
        className="flex items-center gap-1 overflow-x-auto px-3 py-2 sm:px-4"
      >
        <Link
          href={base}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            activeTab === "overview"
              ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Globe className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Genel Bakis</span>
        </Link>

        <Link
          href={`${base}/download`}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            activeTab === "download"
              ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Indirme Merkezi</span>
        </Link>

        <Link
          href={`${base}/links`}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            activeTab === "links"
              ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Link2 className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Baglantilar</span>
        </Link>

        {publishedPages.map((pg) => {
          const isLegal =
            pg.page_type === "privacy_policy" ||
            pg.page_type === "terms" ||
            pg.page_type === "kvkk" ||
            pg.page_type === "account_deletion";
          return (
            <Link
              key={pg.id}
              href={`${base}/${pg.slug}`}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === pg.slug
                  ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isLegal ? (
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <FileText className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span>{pg.title}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
