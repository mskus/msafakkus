import { getDb } from "@/lib/db";
import { InboxClient } from "@/components/admin/inbox-client";

export const dynamic = "force-dynamic";

export default async function AdminInboxPage() {
  const db = getDb();
  const [submissions, projects] = await Promise.all([
    db.listSubmissions(),
    db.listProjects({ publishedOnly: false }),
  ]);

  return <InboxClient initialSubmissions={submissions} projects={projects} />;
}
