import { getDb } from "@/lib/db";
import { IntegrationHubClient } from "@/components/admin/integration-hub-client";

export const dynamic = "force-dynamic";

export default async function AdminIntegratePage() {
  const db = getDb();
  const [projects, pages, settings] = await Promise.all([
    db.listProjects({ publishedOnly: false }),
    db.listPages(),
    db.getSiteSettings(),
  ]);

  return (
    <IntegrationHubClient
      initialProjects={projects}
      initialPages={pages}
      baseUrl={settings.canonical_url}
    />
  );
}
