import { getDb } from "@/lib/db";
import { isR2Configured } from "@/lib/storage/r2";
import { SettingsClient } from "@/components/admin/settings-client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const db = getDb();
  const [settings, auditLogs] = await Promise.all([
    db.getSiteSettings(),
    db.listEvents({
      eventTypes: ["admin_login", "admin_action"],
      limit: 25,
    }),
  ]);

  return (
    <SettingsClient
      initialSettings={settings}
      dbMode={db.mode}
      r2Configured={isR2Configured()}
      auditLogs={auditLogs}
    />
  );
}
