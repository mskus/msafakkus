import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { ProjectEditorClient } from "@/components/admin/project-editor-client";

export const dynamic = "force-dynamic";

export default async function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();
  const project = await db.getProjectById(id);
  if (!project) notFound();

  const [releases, assets, pages, settings] = await Promise.all([
    db.listReleasesByProject(project.id),
    db.listAssetsByProject(project.id),
    db.listPages({ projectId: project.id }),
    db.getSiteSettings(),
  ]);

  return (
    <ProjectEditorClient
      initialProject={project}
      initialReleases={releases}
      initialAssets={assets}
      initialPages={pages}
      baseUrl={settings.canonical_url}
    />
  );
}
