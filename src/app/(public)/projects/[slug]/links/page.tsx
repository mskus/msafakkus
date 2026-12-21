import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  Link2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { getDb, getProjectWithDetails } from "@/lib/db";
import { ProjectMicrositeNav } from "@/components/showcase/project-microsite-nav";
import { CopyButton } from "@/components/showcase/copy-button";
import { PageBeacon } from "@/components/showcase/page-beacon";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const details = await getProjectWithDetails(slug, { publishedOnly: true });
  if (!details) return { title: "Baglantilar Bulunamadi" };
  const settings = await getDb().getSiteSettings();
  const baseUrl = (settings.canonical_url || "http://localhost:3000").replace(/\/+$/, "");

  return {
    title: `${details.project.name} — Resmi Baglantilar ve Indirmeler`,
    description: `${details.project.name} icin resmi indirme, magaza, GitHub, gizlilik politikasi ve destek baglantilari.`,
    alternates: {
      canonical: `${baseUrl}/projects/${details.project.slug}/links`,
    },
  };
}

export default async function ProjectLinksHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [details, settings] = await Promise.all([
    getProjectWithDetails(slug, { publishedOnly: true }),
    getDb().getSiteSettings(),
  ]);
  if (!details) notFound();

  const { project, releases, pages } = details;
  const latest = releases[0];
  const primaryAsset =
    latest?.assets.find((a) => a.platform === "android_apk") ??
    latest?.assets.find((a) => a.platform !== "source_zip") ??
    latest?.assets[0];

  const baseUrl = (settings.canonical_url || "http://localhost:3000").replace(/\/+$/, "");
  const shareUrl = `${baseUrl}/projects/${project.slug}/links`;
  const customLinks = Array.isArray(project.custom_links) ? project.custom_links : [];
  const publishedPages = pages.filter((p) => p.is_published);

  return (
    <>
      <PageBeacon projectSlug={project.slug} />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ProjectMicrositeNav
          project={project}
          pages={pages}
          activeTab="links"
          latestVersion={latest?.release.version_name}
        />

        {/* Centered Link Hub Header */}
        <div className="mx-auto max-w-2xl">
          <div className="craft-card rounded-2xl p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono text-sm font-bold text-[var(--text-primary)]">
              {project.name.slice(0, 2).toUpperCase()}
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {project.name}
            </h1>
            {project.tagline && (
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {project.tagline}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-[11px] uppercase text-[var(--text-muted)]">
                {project.platform_type}
              </span>
              {latest && (
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--status-ok)]">
                  {latest.release.version_name}
                </span>
              )}
              <CopyButton value={shareUrl} label="Baglanti Sayfasini Kopyala" />
            </div>
          </div>

          {/* Primary Actions & Downloads */}
          <div className="mt-6 space-y-2.5">
            <div className="px-1 font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              Resmi Baglantilar &amp; Indirme
            </div>

            {primaryAsset && (
              <a
                href={`/d/${primaryAsset.id}`}
                className="flex items-center justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--accent-bg)] px-5 py-4 text-[var(--accent-fg)] transition hover:opacity-90"
              >
                <div className="flex items-center gap-3">
                  <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <div>
                    <div className="text-sm font-semibold">{primaryAsset.label}</div>
                    <div className="font-mono text-[11px] opacity-75">
                      {primaryAsset.file_name} &bull; {latest?.release.version_name}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </a>
            )}

            <Link
              href={`/projects/${project.slug}/download`}
              className="craft-card flex items-center justify-between rounded-xl px-5 py-3.5 transition hover:border-[var(--border-strong)]"
            >
              <div className="flex items-center gap-3">
                <Download className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.6} />
                <div>
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    Tum Surumler &amp; SHA-256 Indirme Merkezi
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Dogrulanabilir paketler, surum notlari ve kaynak kodu
                  </div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" />
            </Link>

            {project.play_store_url && (
              <a
                href={project.play_store_url}
                target="_blank"
                rel="noopener noreferrer"
                className="craft-card flex items-center justify-between rounded-xl px-5 py-3.5 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="h-4 w-4 text-[var(--status-ok)]" strokeWidth={1.6} />
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      Google Play Store
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      Resmi Android magaza sayfasi
                    </div>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 text-[var(--text-muted)]" />
              </a>
            )}

            {project.external_url && (
              <a
                href={project.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="craft-card flex items-center justify-between rounded-xl px-5 py-3.5 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center gap-3">
                  <Globe className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.6} />
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      Canli Web / Demo Sayfasi
                    </div>
                    <div className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                      {project.external_url}
                    </div>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 text-[var(--text-muted)]" />
              </a>
            )}

            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="craft-card flex items-center justify-between rounded-xl px-5 py-3.5 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center gap-3">
                  <FolderGit2 className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.6} />
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      GitHub Kaynak Kodu
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {project.github_full_name || project.github_url}
                    </div>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 text-[var(--text-muted)]" />
              </a>
            )}
          </div>

          {/* Owner Custom Links */}
          {customLinks.length > 0 && (
            <div className="mt-7 space-y-2.5">
              <div className="px-1 font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                Ozel Proje Baglantilari ({customLinks.length})
              </div>
              {customLinks.map((lnk) => (
                <a
                  key={lnk.id}
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="craft-card flex items-center justify-between rounded-xl px-5 py-3.5 transition hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-center gap-3">
                    <Link2 className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.6} />
                    <div>
                      <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                        <span>{lnk.label}</span>
                        {lnk.badge && (
                          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                            {lnk.badge}
                          </span>
                        )}
                      </div>
                      {lnk.description && (
                        <div className="text-xs text-[var(--text-muted)]">
                          {lnk.description}
                        </div>
                      )}
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-[var(--text-muted)]" />
                </a>
              ))}
            </div>
          )}

          {/* Legal & Dynamic Subpages */}
          {publishedPages.length > 0 && (
            <div className="mt-7 space-y-2.5">
              <div className="px-1 font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                Sozlesmeler, Gizlilik &amp; Proje Sayfalari
              </div>
              {publishedPages.map((pg) => {
                const isLegal =
                  pg.page_type === "privacy_policy" ||
                  pg.page_type === "terms" ||
                  pg.page_type === "kvkk" ||
                  pg.page_type === "account_deletion";
                return (
                  <Link
                    key={pg.id}
                    href={`/projects/${project.slug}/${pg.slug}`}
                    className="craft-card flex items-center justify-between rounded-xl px-5 py-3.5 transition hover:border-[var(--border-strong)]"
                  >
                    <div className="flex items-center gap-3">
                      {isLegal ? (
                        <ShieldCheck className="h-4 w-4 text-[var(--status-ok)]" strokeWidth={1.6} />
                      ) : (
                        <FileText className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.6} />
                      )}
                      <div>
                        <div className="text-sm font-medium text-[var(--text-primary)]">
                          {pg.title}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">
                          /projects/{project.slug}/{pg.slug}
                        </div>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
