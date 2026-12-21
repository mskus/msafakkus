import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import {
  Download,
  FileArchive,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { getDb, getProjectWithDetails } from "@/lib/db";
import { CopyButton } from "@/components/showcase/copy-button";
import { MarkdownView } from "@/components/showcase/markdown-view";
import { JsonLd, buildSoftwareAppJsonLd } from "@/components/seo/json-ld";
import { PageBeacon } from "@/components/showcase/page-beacon";
import { ProjectMicrositeNav } from "@/components/showcase/project-microsite-nav";

export const dynamic = "force-dynamic";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "Degisken boyut";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const details = await getProjectWithDetails(slug, { publishedOnly: true });
  if (!details) return { title: "Indirme Merkezi" };

  const settings = await getDb().getSiteSettings();
  const baseUrl = (settings.canonical_url || "http://localhost:3000").replace(/\/+$/, "");

  return {
    title: `${details.project.name} Indir — APK, Surumler ve SHA-256`,
    description: `${details.project.name} resmi indirme merkezi. Dogrulanmis dosya baglantilari, QR kod ve surum gecmisi.`,
    alternates: {
      canonical: `${baseUrl}/projects/${details.project.slug}/download`,
    },
  };
}

export default async function ProjectDownloadPage({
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
  const baseUrl = (
    settings.canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const latest = releases[0];
  const primaryAsset =
    latest?.assets.find((a) => a.platform === "android_apk") ??
    latest?.assets.find((a) => a.platform !== "source_zip") ??
    latest?.assets[0];

  const qrTargetUrl = primaryAsset
    ? `${baseUrl}/d/${primaryAsset.id}`
    : `${baseUrl}/projects/${project.slug}/download`;

  const qrSvg = await QRCode.toString(qrTargetUrl, {
    type: "svg",
    margin: 1,
    width: 164,
    color: {
      dark: "#09090b",
      light: "#fafafa",
    },
  });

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
          downloadUrl: qrTargetUrl,
          fileSizeBytes: primaryAsset?.file_size_bytes,
          githubUsername: settings.github_username,
          stars: project.github_stars,
        })}
      />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <ProjectMicrositeNav
          project={project}
          pages={pages}
          activeTab="download"
          latestVersion={latest?.release.version_name}
        />

        <div className="mt-2 flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)] pb-8 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
              DOGRULANMIS INDIRME MERKEZI
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {project.name} Surumleri
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Tum paketler SHA-256 butunluk ozeti ve surum kodu ile yayinlanir.
            </p>
          </div>
          {latest && (
            <div className="font-mono text-xs text-[var(--text-secondary)]">
              Guncel: <span className="text-[var(--text-primary)]">{latest.release.version_name}</span> (Code {latest.release.version_code})
            </div>
          )}
        </div>

        {/* Primary Download Card + QR */}
        {primaryAsset && (
          <div className="craft-card mt-8 grid gap-6 rounded-2xl p-6 sm:grid-cols-12 sm:items-center sm:p-8">
            <div className="space-y-4 sm:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
                <Smartphone className="h-3.5 w-3.5 text-[var(--status-ok)]" strokeWidth={1.5} />
                <span>ONERILEN PAKET &bull; {primaryAsset.platform.toUpperCase()}</span>
              </div>

              <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                {primaryAsset.label}
              </h2>

              <div className="flex flex-wrap gap-4 font-mono text-xs text-[var(--text-muted)]">
                <span>Dosya: {primaryAsset.file_name}</span>
                <span>Boyut: {formatBytes(primaryAsset.file_size_bytes)}</span>
                {primaryAsset.min_android_sdk && (
                  <span>Min SDK: Android API {primaryAsset.min_android_sdk}+</span>
                )}
                <span>{primaryAsset.download_count} indirme</span>
              </div>

              {primaryAsset.sha256_checksum && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--status-ok)]">
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                      SHA-256 CHECKSUM
                    </span>
                    <CopyButton value={primaryAsset.sha256_checksum} label="Hash Kopyala" />
                  </div>
                  <div className="mt-1.5 break-all font-mono text-[11px] text-[var(--text-secondary)]">
                    {primaryAsset.sha256_checksum}
                  </div>
                </div>
              )}

              <div className="pt-1">
                <Link
                  href={`/d/${primaryAsset.id}`}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-90"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  <span>Simdi Indir ({formatBytes(primaryAsset.file_size_bytes)})</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 sm:col-span-4">
              <div
                className="overflow-hidden rounded-lg bg-[#fafafa] p-2"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <span className="mt-3 text-center font-mono text-[11px] text-[var(--text-muted)]">
                Telefon kamerasi ile okutup direkt indirin
              </span>
            </div>
          </div>
        )}

        {/* Release Archive */}
        <section className="mt-12 space-y-5">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Tum Surumler ve Arsiv
          </h2>

          {releases.length === 0 ? (
            <div className="craft-card rounded-xl p-8 text-sm text-[var(--text-muted)]">
              Bu proje icin henuz bir surum yayinlanmadi.
            </div>
          ) : (
            releases.map(({ release, assets }) => (
              <div key={release.id} className="craft-card rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-base font-semibold text-[var(--text-primary)]">
                      {release.version_name}
                    </span>
                    <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                      {release.channel}
                    </span>
                    {release.is_latest && (
                      <span className="rounded bg-[var(--accent-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--accent-fg)]">
                        GUNCEL
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {new Date(release.published_at).toLocaleDateString("tr-TR")}
                  </span>
                </div>

                {release.release_notes && (
                  <div className="mt-4">
                    <MarkdownView content={release.release_notes} />
                  </div>
                )}

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {assets.map((asset) => (
                    <Link
                      key={asset.id}
                      href={`/d/${asset.id}`}
                      className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs transition hover:border-[var(--border-strong)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileArchive className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[var(--text-primary)]">
                            {asset.label}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--text-muted)]">
                            {formatBytes(asset.file_size_bytes)} &bull; {asset.download_count} indirme
                          </div>
                        </div>
                      </div>
                      <Download className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.75} />
                    </Link>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </>
  );
}
