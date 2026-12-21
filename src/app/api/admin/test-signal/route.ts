import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => ({}))) as {
    projectId?: string;
    eventType?: "session_start" | "auth_login" | "app_crash";
  };

  const db = getDb();
  const project = body.projectId ? await db.getProjectById(body.projectId) : null;
  const eventType = body.eventType || "auth_login";

  const created = await db.recordEvent({
    project_id: project?.id ?? null,
    source: project?.platform_type === "android" ? "android_sdk" : "web_sdk",
    event_type: eventType,
    event_name:
      eventType === "app_crash"
        ? "SimulatedNullPointerException"
        : "admin_sdk_test_ping",
    session_hash: `test_${Date.now().toString(36)}`,
    actor_label: "test_cihaz_01",
    path_or_screen:
      project?.platform_type === "android" ? "MainActivity" : "/dashboard",
    app_version: "1.0.0-test",
    os_info: project?.platform_type === "android" ? "Android 15" : "macOS 15",
    device_model:
      project?.platform_type === "android" ? "Pixel 8 (Test)" : "MacBook Pro (Test)",
    country_code: "TR",
    referrer: "https://www.google.com/",
    search_engine: "google",
    utm_source: "sdk_test",
    utm_medium: "verification",
    utm_campaign: "",
    error_message:
      eventType === "app_crash"
        ? "Test crash: Example NullPointerException in MainActivity"
        : "",
    error_stack:
      eventType === "app_crash"
        ? "at dev.mskus.app.MainActivity.onCreate(MainActivity.kt:42)"
        : "",
    error_resolved: false,
    metadata: { simulated: true },
  });

  return NextResponse.json({ ok: true, event: created });
}
