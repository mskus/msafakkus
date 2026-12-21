import { getDb } from "@/lib/db";
import { AiUsageClient } from "@/components/admin/ai-usage-client";

export const dynamic = "force-dynamic";

export default async function AdminAiUsagePage() {
  const db = getDb();
  const [accounts, logs, projects, settings] = await Promise.all([
    db.listAiAccounts(),
    db.listAiUsage({ limit: 300 }),
    db.listProjects(),
    db.getSiteSettings(),
  ]);

  const safeAccounts = accounts.map(({ api_key_secret, ...rest }) => ({
    ...rest,
    has_api_key: Boolean(api_key_secret && api_key_secret.length > 0),
  }));

  const baseUrl = (
    settings.canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://dev-studio-hub.vercel.app"
  ).replace(/\/+$/, "");

  return (
    <AiUsageClient
      initialAccounts={safeAccounts}
      initialLogs={logs}
      projects={projects.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        platform_type: p.platform_type,
      }))}
      baseUrl={baseUrl}
    />
  );
}
