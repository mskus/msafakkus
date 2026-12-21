import { getDb } from "@/lib/db";
import { ErrorsMonitorClient } from "@/components/admin/errors-monitor-client";

export const dynamic = "force-dynamic";

export default async function AdminErrorsPage() {
  const db = getDb();
  const [errors, projects] = await Promise.all([
    db.listEvents({ onlyErrors: true, limit: 100 }),
    db.listProjects({ publishedOnly: false }),
  ]);

  return <ErrorsMonitorClient initialErrors={errors} projects={projects} />;
}
