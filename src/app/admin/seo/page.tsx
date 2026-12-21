import { getDb } from "@/lib/db";
import { SeoHubClient } from "@/components/admin/seo-hub-client";

export const dynamic = "force-dynamic";

export default async function AdminSeoPage() {
  const db = getDb();
  const [settings, logs] = await Promise.all([
    db.getSiteSettings(),
    db.listSeoPings(30),
  ]);

  return <SeoHubClient initialSettings={settings} initialLogs={logs} />;
}
