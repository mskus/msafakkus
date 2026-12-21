import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb, getProjectWithDetails } from "@/lib/db";
import { MarkdownView } from "@/components/showcase/markdown-view";
import { InteractiveWidgetBlock } from "@/components/showcase/interactive-widget";
import { PageBeacon } from "@/components/showcase/page-beacon";
import { ProjectMicrositeNav } from "@/components/showcase/project-microsite-nav";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; pageSlug: string }>;
}): Promise<Metadata> {
  const { slug, pageSlug } = await params;
  const db = getDb();
  const project = await db.getProjectBySlug(slug, { publishedOnly: true });
  if (!project) return { title: "Sayfa Bulunamadi" };

  const page = await db.getPageBySlug(project.id, pageSlug, { publishedOnly: true });
  if (!page) return { title: "Sayfa Bulunamadi" };

  const settings = await db.getSiteSettings();
  const baseUrl = (settings.canonical_url || "http://localhost:3000").replace(/\/+$/, "");

  return {
    title: page.seo_title || `${page.title} — ${project.name}`,
    description: page.seo_description || `${project.name} ${page.title}`,
    robots: page.noindex ? { index: false, follow: true } : undefined,
    alternates: {
      canonical: `${baseUrl}/projects/${project.slug}/${page.slug}`,
    },
  };
}

export default async function ProjectSubPage({
  params,
}: {
  params: Promise<{ slug: string; pageSlug: string }>;
}) {
  const { slug, pageSlug } = await params;
  const details = await getProjectWithDetails(slug, { publishedOnly: true });
  if (!details) notFound();

  const page = await getDb().getPageBySlug(details.project.id, pageSlug, {
    publishedOnly: true,
  });
  if (!page) notFound();

  const allAssets = details.releases.flatMap((r) => r.assets);
  const allReleases = details.releases.map((r) => r.release);

  return (
    <>
      <PageBeacon projectSlug={details.project.slug} />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ProjectMicrositeNav
          project={details.project}
          pages={details.pages}
          activeTab={page.slug}
          latestVersion={details.releases[0]?.release.version_name}
        />

        <article className="craft-card rounded-2xl p-6 sm:p-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4 font-mono text-[11px] uppercase text-[var(--text-muted)]">
            <span>{details.project.name} &bull; {page.page_type.replace("_", " ")}</span>
            <span>Guncelleme: {new Date(page.updated_at).toLocaleDateString("tr-TR")}</span>
          </div>
          <MarkdownView content={page.content_markdown} />
        </article>

        <InteractiveWidgetBlock
          widget={page.interactive_widget}
          projectSlug={details.project.slug}
          projectName={details.project.name}
          releases={allReleases}
          assets={allAssets}
        />
      </div>
    </>
  );
}
