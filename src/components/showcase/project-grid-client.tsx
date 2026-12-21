"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Download, GitFork, Star } from "lucide-react";
import type { Project } from "@/lib/db/types";

const FILTERS = [
  { id: "all", label: "Tumu" },
  { id: "android", label: "Android" },
  { id: "macos", label: "macOS" },
  { id: "web", label: "Web" },
  { id: "cli", label: "CLI / Araclar" },
] as const;

export function ProjectGridClient({
  projects,
  downloadsByProject,
}: {
  projects: Project[];
  downloadsByProject: Record<string, number>;
}) {
  const [filter, setFilter] = useState<string>("all");

  const visible = useMemo(() => {
    if (filter === "all") return projects;
    if (filter === "cli") {
      return projects.filter(
        (p) => p.platform_type === "cli" || p.platform_type === "library"
      );
    }
    return projects.filter((p) => p.platform_type === filter);
  }, [projects, filter]);

  return (
    <section id="projects" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            YAZILIM KATALOGU
          </span>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Tum Projeler ve Indirmeler
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`h-8 rounded-md border px-3 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "border-[var(--border-strong)] bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="craft-card rounded-xl p-10 text-center text-sm text-[var(--text-muted)]">
          Bu platformda henuz yayinlanmis proje bulunmuyor.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((project) => {
            const dlCount = downloadsByProject[project.id] || 0;
            return (
              <article
                key={project.id}
                className="craft-card craft-card-hover flex flex-col justify-between rounded-xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
                      {project.platform_type}
                    </span>

                    <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3" strokeWidth={1.5} />
                        {project.github_stars}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GitFork className="h-3 w-3" strokeWidth={1.5} />
                        {project.github_forks}
                      </span>
                    </div>
                  </div>

                  <Link href={`/projects/${project.slug}`} className="mt-4 block">
                    <h3 className="text-lg font-semibold text-[var(--text-primary)] hover:underline underline-offset-4">
                      {project.name}
                    </h3>
                  </Link>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {project.tagline || project.description}
                  </p>

                  {project.topics.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {project.topics.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    {dlCount > 0 ? `${dlCount} indirme` : project.primary_language || "Acik Kaynak"}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/projects/${project.slug}/download`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
                    >
                      <Download className="h-3 w-3" strokeWidth={1.75} />
                      <span>Indir</span>
                    </Link>
                    <Link
                      href={`/projects/${project.slug}`}
                      aria-label={`${project.name} detay`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
