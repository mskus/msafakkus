import Link from "next/link";
import { ArrowRight, Download, FolderGit2, ShieldCheck, Star } from "lucide-react";
import { getDb } from "@/lib/db";
import { DeviceFrame } from "@/components/showcase/device-frame";
import { ProjectGridClient } from "@/components/showcase/project-grid-client";
import { JsonLd, buildHomeJsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = getDb();
  const [settings, projects, allAssets] = await Promise.all([
    db.getSiteSettings(),
    db.listProjects({ publishedOnly: true }),
    db.listAllAssets(),
  ]);

  const downloadsByProject: Record<string, number> = {};
  let totalDownloads = 0;
  for (const a of allAssets) {
    downloadsByProject[a.project_id] =
      (downloadsByProject[a.project_id] || 0) + (a.download_count || 0);
    totalDownloads += a.download_count || 0;
  }

  const totalStars = projects.reduce((acc, p) => acc + (p.github_stars || 0), 0);
  const featured = projects.filter((p) => p.is_featured).slice(0, 2);

  const baseUrl = (
    settings.canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  return (
    <>
      <JsonLd
        data={buildHomeJsonLd({
          baseUrl,
          brandName: settings.brand_name,
          headline: settings.headline,
          bio: settings.bio,
          githubUsername: settings.github_username,
          socialLinks: settings.social_links,
        })}
      />

      {/* Hero Section */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
            <span>GITHUB SENKRON &bull; @{settings.github_username}</span>
          </div>

          <h1 className="mt-6 max-w-3xl text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
            {settings.headline}
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            {settings.subheadline}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#projects"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-90"
            >
              <span>Projeleri Incele</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </a>
            <Link
              href="/hakkimda"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
            >
              <span>Studyo ve Iletisim</span>
            </Link>
          </div>

          {/* Minimalist KPI Strip */}
          <div className="mt-14 grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-8 sm:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                {projects.length}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">
                Yayinlanan Proje
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                {totalDownloads}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">
                Dogrulanmis Indirme
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                {totalStars}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">
                GitHub Yildizi
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-mono text-2xl font-semibold text-[var(--text-primary)]">
                <ShieldCheck className="h-5 w-5 text-[var(--status-ok)]" strokeWidth={1.75} />
                <span>SHA-256</span>
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">
                Imza ve Surum Kontrolu
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Showcase Section with Device Frames */}
      {featured.length > 0 && (
        <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="mb-10">
              <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
                ONE CIKAN URUNLER
              </span>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                Vitrin ve Surum Dagitimlari
              </h2>
            </div>

            <div className="space-y-12">
              {featured.map((project, idx) => {
                const shot = project.screenshots[0];
                const frameDevice =
                  shot?.device ||
                  (project.platform_type === "android"
                    ? "android"
                    : project.platform_type === "macos"
                    ? "macos"
                    : "web");

                return (
                  <div
                    key={project.id}
                    className="craft-card grid items-center gap-8 rounded-2xl p-6 sm:p-10 lg:grid-cols-12"
                  >
                    <div className={`lg:col-span-6 ${idx % 2 === 1 ? "lg:order-2" : ""}`}>
                      <div className="flex items-center gap-2 font-mono text-[11px] uppercase text-[var(--text-muted)]">
                        <span>{project.platform_type}</span>
                        {project.package_id && (
                          <>
                            <span>&bull;</span>
                            <span>{project.package_id}</span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                        {project.name}
                      </h3>

                      <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                        {project.description || project.tagline}
                      </p>

                      <div className="mt-6 flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1">
                          <Star className="h-3.5 w-3.5" strokeWidth={1.5} />
                          {project.github_stars} yildiz
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1">
                          <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                          {downloadsByProject[project.id] || 0} indirme
                        </span>
                        {project.primary_language && (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1">
                            <FolderGit2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                            {project.primary_language}
                          </span>
                        )}
                      </div>

                      <div className="mt-7 flex flex-wrap gap-3">
                        <Link
                          href={`/projects/${project.slug}/download`}
                          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-90"
                        >
                          <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Indirme Merkezi</span>
                        </Link>
                        <Link
                          href={`/projects/${project.slug}`}
                          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
                        >
                          <span>Detay ve Dokumanlar</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Link>
                      </div>
                    </div>

                    <div className={`lg:col-span-6 ${idx % 2 === 1 ? "lg:order-1" : ""}`}>
                      <DeviceFrame
                        device={frameDevice}
                        title={project.name}
                        imageUrl={shot?.url}
                        caption={shot?.caption}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Filterable Catalog */}
      <ProjectGridClient
        projects={projects}
        downloadsByProject={downloadsByProject}
      />
    </>
  );
}
