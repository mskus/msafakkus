import { getDb } from "@/lib/db";
import { CommandCenterClient } from "@/components/admin/command-center-client";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const db = getDb();
  const [settings, projects, events, assets, submissions] = await Promise.all([
    db.getSiteSettings(),
    db.listProjects({ publishedOnly: false }),
    db.listEvents({ limit: 80 }),
    db.listAllAssets(),
    db.listSubmissions({ status: "open" }),
  ]);

  const totalDownloads = assets.reduce(
    (sum, a) => sum + (a.download_count || 0),
    0
  );

  return (
    <CommandCenterClient
      initialProjects={projects}
      initialEvents={events}
      totalDownloads={totalDownloads}
      openInboxCount={submissions.length}
      githubUsername={settings.github_username}
    />
  );
}
