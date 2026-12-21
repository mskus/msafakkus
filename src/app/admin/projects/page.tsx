import { getDb } from "@/lib/db";
import { ProjectsManagerClient } from "@/components/admin/projects-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const db = getDb();
  const [projects, settings] = await Promise.all([
    db.listProjects({ publishedOnly: false }),
    db.getSiteSettings(),
  ]);

  return (
    <ProjectsManagerClient
      initialProjects={projects}
      githubUsername={settings.github_username}
    />
  );
}
