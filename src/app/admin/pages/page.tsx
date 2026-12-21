import { getDb } from "@/lib/db";
import { PagesStudioClient } from "@/components/admin/pages-studio-client";

export const dynamic = "force-dynamic";

export default async function AdminPagesStudioPage() {
  const db = getDb();
  const [pages, projects, settings] = await Promise.all([
    db.listPages(),
    db.listProjects({ publishedOnly: false }),
    db.getSiteSettings(),
  ]);

  return (
    <PagesStudioClient
      initialPages={pages}
      projects={projects}
      contactEmail={settings.contact_email}
      baseUrl={settings.canonical_url}
    />
  );
}
