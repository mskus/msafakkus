import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth/admin";
import { getDb } from "@/lib/db";
import { syncAllGitHubRepositories } from "@/lib/github/sync";
import { pingIndexNow } from "@/lib/seo/indexnow";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => ({}))) as {
    username?: string;
    autoPublishNew?: boolean;
  };

  const result = await syncAllGitHubRepositories({
    username: body.username,
    autoPublishNew: body.autoPublishNew ?? true,
  });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  const db = getDb();
  await db.recordEvent({
    project_id: null,
    source: "admin",
    event_type: "admin_action",
    event_name: "github_sync",
    session_hash: "admin_session",
    actor_label: auth.session.actor,
    path_or_screen: "/admin",
    app_version: "web",
    os_info: "",
    device_model: "",
    country_code: "",
    referrer: "",
    search_engine: "none",
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    error_message: "",
    error_stack: "",
    error_resolved: false,
    metadata: { syncedCount: result.syncedCount },
  });

  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/feed.xml");
  for (const p of result.projectSlugs) {
    revalidatePath(p);
    revalidatePath(`${p}/download`);
  }

  if (result.projectSlugs.length > 0) {
    after(async () => {
      await pingIndexNow(["/", ...result.projectSlugs]);
    });
  }

  return NextResponse.json({ ok: true, ...result });
}
