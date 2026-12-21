import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { verifyProjectApiKey } from "@/lib/auth/project-key";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Project-Key",
};

const handshakeSchema = z.object({
  sdk_platform: z.string().min(1).max(64).default("unknown"),
  sdk_version: z.string().max(32).optional().default("1.0.0"),
  app_version: z.string().max(64).optional().default("1.0.0"),
  version_code: z.number().int().nonnegative().optional().default(1),
  package_id: z.string().max(160).optional().default(""),
  capabilities: z.array(z.string().max(48)).max(20).optional().default([]),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();
  const project = await db.getProjectBySlug(slug);

  if (!project) {
    return NextResponse.json(
      { error: "Proje bulunamadi." },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const providedKey = request.headers.get("x-project-key");
  if (!verifyProjectApiKey(project, providedKey)) {
    return NextResponse.json(
      { error: "Gecersiz veya eksik X-Project-Key." },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  const rawBody = await request.json().catch(() => ({}));
  const parsed = handshakeSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Handshake verisi gecersiz.", details: parsed.error.flatten() },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const data = parsed.data;
  const now = new Date().toISOString();

  await db.updateProject(project.id, {
    package_id: project.package_id || data.package_id || "",
    integration_status: {
      connected: true,
      last_handshake_at: now,
      sdk_platform: data.sdk_platform,
      sdk_version: data.sdk_version,
      last_app_version: data.app_version,
      capabilities:
        data.capabilities.length > 0
          ? data.capabilities
          : ["telemetry", "remote_config"],
    },
  });

  await db.recordEvent({
    project_id: project.id,
    source:
      data.sdk_platform.includes("android") || data.sdk_platform.includes("flutter")
        ? "android_sdk"
        : data.sdk_platform.includes("macos") || data.sdk_platform.includes("swift")
        ? "desktop_sdk"
        : "web_sdk",
    event_type: "custom_event",
    event_name: "sdk_handshake",
    session_hash: `hs_${Date.now().toString(36)}`,
    actor_label: data.sdk_platform,
    path_or_screen: "/handshake",
    app_version: data.app_version,
    os_info: data.sdk_platform,
    device_model: data.package_id || project.slug,
    country_code: request.headers.get("x-vercel-ip-country") || "",
    referrer: "",
    search_engine: "none",
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    error_message: "",
    error_stack: "",
    error_resolved: false,
    metadata: {
      sdk_version: data.sdk_version,
      version_code: data.version_code,
      capabilities: data.capabilities,
    },
  });

  const baseUrl = new URL(request.url).origin;
  return NextResponse.json(
    {
      ok: true,
      connected: true,
      last_handshake_at: now,
      project: {
        id: project.id,
        slug: project.slug,
        name: project.name,
        platform_type: project.platform_type,
      },
      endpoints: {
        config: `${baseUrl}/api/v1/projects/${project.slug}/config`,
        events: `${baseUrl}/api/v1/projects/${project.slug}/events`,
        feedback: `${baseUrl}/api/v1/projects/${project.slug}/feedback`,
        releases: `${baseUrl}/api/v1/projects/${project.slug}/releases`,
        integration_md: `${baseUrl}/api/v1/projects/${project.slug}/integration.md`,
      },
      links: {
        project_page: `${baseUrl}/projects/${project.slug}`,
        download_hub: `${baseUrl}/projects/${project.slug}/download`,
        privacy_policy: `${baseUrl}/projects/${project.slug}/privacy-policy`,
        terms: `${baseUrl}/projects/${project.slug}/terms`,
        account_deletion: `${baseUrl}/projects/${project.slug}/delete-account`,
      },
    },
    { status: 200, headers: CORS_HEADERS }
  );
}
