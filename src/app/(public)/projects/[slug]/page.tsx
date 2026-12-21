import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  FileText,
  FolderGit2,
  GitFork,
  ShieldCheck,
  Star,
} from "lucide-react";
import { getDb, getProjectWithDetails } from "@/lib/db";
import { DeviceFrame } from "@/components/showcase/device-frame";
import { MarkdownView } from "@/components/showcase/markdown-view";
import { JsonLd, buildSoftwareAppJsonLd } from "@/components/seo/json-ld";
import { PageBeacon } from "@/components/showcase/page-beacon";
import { ProjectMicrositeNav } from "@/components/showcase/project-microsite-nav";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const details = await getProjectWithDetails(slug, { publishedOnly: true });
  if (!details) return { title: "Proje Bulunamadi" };

  const { project } = details;
  const settings = await getDb().getSiteSettings();
  const baseUrl = (settings.canonical_url || "http://localhost:3000").replace(/\/+$/, "");

  const title = project.seo_title || `${project.name} — ${project.tagline}`;
  const description = project.seo_description || project.description || project.tagline;

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}/projects/${project.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/projects/${project.slug}`,
      images: [
        `/api/og?title=${encodeURIComponent(project.name)}&subtitle=${encodeURIComponent(
          project.tagline || project.platform_type
        )}&badge=${encodeURIComponent(project.platform_type.toUpperCase())}`,
      ],
    },
  };
}

export default async function ProjectDetailPage({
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
  const shot = project.screenshots[0];
  const frameDevice =
    shot?.device ||
    (project.platform_type === "android"
      ? "android"
      : project.platform_type === "macos"
      ? "macos"
      : "web");

  return (
    <>
      <PageBeacon projectSlug={project.slug} />
      <JsonLd
        data={buildSoftwareAppJsonLd({
          baseUrl,
          slug: project.slug,
          name: project.name,
          description: project.description || project.tagline,
          platformType: project.platform_type,
          applicationCategory: project.application_category,
          versionName: latest?.release.version_name || "v1.0.0",
          downloadUrl: primaryAsset
            ? `${baseUrl}/d/${primaryAsset.id}`
            : `${baseUrl}/projects/${project.slug}/download`,
          fileSizeBytes: primaryAsset?.file_size_bytes,
          githubUsername: settings.github_username,
          stars: project.github_stars,
          screenshotUrl: shot?.url
            ? shot.url.startsWith("http")
              ? shot.url
              : `${baseUrl}${shot.url}`
            : undefined,
        })}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <ProjectMicrositeNav
          project={project}
          pages={pages}
          activeTab="overview"
          latestVersion={latest?.release.version_name}
        />

        {/* Project Hero */}
        <div className="mt-2 grid gap-10 border-b border-[var(--border-subtle)] pb-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
                {project.platform_type}
              </span>
              {latest && (
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1">
                  {latest.release.version_name}
                </span>
              )}
              {project.package_id && (
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1">
                  {project.package_id}
                </span>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              {project.name}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {project.description || project.tagline}
            </p>

            {/* Announcement Banner if Active */}
            {project.announcement?.active && project.announcement.title && (
              <div className="mt-5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
                <div className="font-semibold text-[var(--text-primary)]">
                  {project.announcement.title}
                </div>
                {project.announcement.body && (
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    {project.announcement.body}
                  </p>
                )}
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={`/projects/${project.slug}/download`}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-90"
              >
                <Download className="h-4 w-4" strokeWidth={1.75} />
                <span>Indirme Merkezi &amp; QR</span>
              </Link>

              {project.github_url && (
                <a
                  href={project.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
                >
                  <FolderGit2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>GitHub Repo</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
                </a>
              )}

              {project.play_store_url && (
                <a
                  href={project.play_store_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
                >
                  <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                  <span>Google Play</span>
                </a>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-5 font-mono text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5" strokeWidth={1.5} />
                {project.github_stars} yildiz
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GitFork className="h-3.5 w-3.5" strokeWidth={1.5} />
                {project.github_forks} fork
              </span>
              {project.primary_language && <span>{project.primary_language}</span>}
              {primaryAsset?.sha256_checksum && (
                <span className="inline-flex items-center gap-1 text-[var(--status-ok)]">
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                  SHA-256 Dogrulanmis
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <DeviceFrame
              device={frameDevice}
              title={project.name}
              imageUrl={shot?.url}
              caption={shot?.caption}
            />
          </div>
        </div>

        {/* Subpages Bar (Legal, Privacy Policy, Account Deletion, Docs) */}
        {pages.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-6">
            <span className="mr-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Proje Sayfalari:
            </span>
            {pages.map((pg) => (
              <Link
                key={pg.id}
                href={`/projects/${project.slug}/${pg.slug}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <FileText className="h-3 w-3" strokeWidth={1.5} />
                <span>{pg.title}</span>
              </Link>
            ))}
          </div>
        )}

        {/* Main Content: README + Sidebar Release Box */}
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="craft-card rounded-2xl p-6 sm:p-8">
              <div className="mb-6 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <span className="font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
                  README.md &amp; DOKUMANTASYON
                </span>
                {project.github_full_name && (
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {project.github_full_name}
                  </span>
                )}
              </div>
              <MarkdownView
                content={
                  project.raw_readme ||
                  `# ${project.name}\n\n${project.description || project.tagline}`
                }
              />
            </div>
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="craft-card rounded-xl p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Hizli Indirme
              </h2>
              {latest ? (
                <div className="mt-3 space-y-3">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-[var(--text-secondary)]">
                      Son Surum
                    </span>
                    <span className="text-[var(--text-primary)]">
                      {latest.release.version_name}
                    </span>
                  </div>
                  {latest.assets.map((asset) => (
                    <Link
                      key={asset.id}
                      href={`/d/${asset.id}`}
                      className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs transition hover:border-[var(--border-strong)]"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate font-medium text-[var(--text-primary)]">
                          {asset.label}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          {asset.file_size_bytes > 0
                            ? `${(asset.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
                            : "Kaynak Kod"}{" "}
                          &bull; {asset.download_count} indirme
                        </div>
                      </div>
                      <Download className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.75} />
                    </Link>
                  ))}
                  {project.source_zip_url && (
                    <a
                      href={project.source_zip_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    >
                      <span>GitHub Kaynak Kodu (.zip)</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </a>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Surum dosyasi henuz yayinlanmadi.
                </p>
              )}
            </div>

            {project.external_admin_url && (
              <div className="craft-card rounded-xl p-5">
                <div className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
                  HARICI PANEL
                </div>
                <a
                  href={project.external_admin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] hover:underline"
                >
                  <span>Proje Ozel Admin Sayfasi</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
