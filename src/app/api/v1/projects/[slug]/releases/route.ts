import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { verifyProjectApiKey } from "@/lib/auth/project-key";
import { pingIndexNow } from "@/lib/seo/indexnow";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Project-Key",
};

const releaseSchema = z.object({
  version_name: z.string().min(1).max(64),
  version_code: z.number().int().positive().default(1),
  channel: z.enum(["stable", "beta", "alpha"]).default("stable"),
  release_notes: z.string().max(10000).optional().default(""),
  is_latest: z.boolean().optional().default(true),
  asset: z
    .object({
      label: z.string().min(1).max(160),
      file_name: z.string().min(1).max(200),
      platform: z
        .enum([
          "android_apk",
          "android_aab",
          "macos_dmg",
          "windows_exe",
          "source_zip",
          "other",
        ])
        .default("other"),
      download_url: z.string().url(),
      file_size_bytes: z.number().int().nonnegative().optional().default(0),
      sha256_checksum: z.string().max(128).optional().default(""),
      min_android_sdk: z.number().int().positive().nullable().optional().default(null),
    })
    .optional(),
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

  if (!verifyProjectApiKey(project, request.headers.get("x-project-key"))) {
    return NextResponse.json(
      { error: "Gecersiz veya eksik X-Project-Key." },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = releaseSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Surum verisi gecersiz.", details: parsed.error.flatten() },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const data = parsed.data;
  const release = await db.upsertRelease({
    project_id: project.id,
    version_name: data.version_name.trim(),
    version_code: data.version_code,
    channel: data.channel,
    release_notes: data.release_notes,
    is_latest: data.is_latest,
  });

  let createdAsset = null;
  if (data.asset) {
    createdAsset = await db.upsertAsset({
      release_id: release.id,
      project_id: project.id,
      label: data.asset.label,
      file_name: data.asset.file_name,
      platform: data.asset.platform,
      source_type: "external_url",
      download_url: data.asset.download_url,
      file_size_bytes: data.asset.file_size_bytes,
      sha256_checksum: data.asset.sha256_checksum,
      min_android_sdk: data.asset.min_android_sdk,
    });
  }

  await db.recordEvent({
    project_id: project.id,
    source: "web_sdk",
    event_type: "custom_event",
    event_name: "ci_release_published",
    session_hash: `ci_${Date.now().toString(36)}`,
    actor_label: "ci_pipeline",
    path_or_screen: `/projects/${project.slug}/download`,
    app_version: release.version_name,
    os_info: "CI/CD",
    device_model: "GitHub Actions",
    country_code: "",
    referrer: "",
    search_engine: "none",
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    error_message: "",
    error_stack: "",
    error_resolved: false,
    metadata: { version_code: release.version_code, channel: release.channel },
  });

  revalidatePath(`/projects/${project.slug}`);
  revalidatePath(`/projects/${project.slug}/download`);
  revalidatePath("/feed.xml");

  if (project.is_published) {
    after(async () => {
      await pingIndexNow([
        `/projects/${project.slug}`,
        `/projects/${project.slug}/download`,
      ]);
    });
  }

  return NextResponse.json(
    { ok: true, release, asset: createdAsset },
    { status: 201, headers: CORS_HEADERS }
  );
}
