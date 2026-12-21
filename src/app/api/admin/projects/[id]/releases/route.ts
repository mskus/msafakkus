import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth/admin";
import { getDb, type AssetPlatform, type AssetSourceType } from "@/lib/db";
import { pingIndexNow } from "@/lib/seo/indexnow";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();
  const project = await db.getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: "Proje bulunamadi." }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as {
    version_name?: string;
    version_code?: number;
    channel?: "stable" | "beta" | "alpha";
    release_notes?: string;
    is_latest?: boolean;
    asset?: {
      label: string;
      file_name: string;
      platform: AssetPlatform;
      source_type: AssetSourceType;
      download_url: string;
      r2_object_key?: string;
      file_size_bytes?: number;
      sha256_checksum?: string;
      min_android_sdk?: number | null;
    };
  } | null;

  if (!body?.version_name) {
    return NextResponse.json(
      { error: "Surum adi (orn. v1.5.0) zorunludur." },
      { status: 400 }
    );
  }

  const release = await db.upsertRelease({
    project_id: project.id,
    version_name: body.version_name.trim(),
    version_code: Number(body.version_code) || 1,
    channel: body.channel || "stable",
    release_notes: body.release_notes || "",
    is_latest: body.is_latest ?? true,
  });

  let createdAsset = null;
  if (body.asset && body.asset.download_url) {
    createdAsset = await db.upsertAsset({
      release_id: release.id,
      project_id: project.id,
      label: body.asset.label || body.asset.file_name,
      file_name: body.asset.file_name || "release-asset",
      platform: body.asset.platform || "android_apk",
      source_type: body.asset.source_type || "external_url",
      download_url: body.asset.download_url,
      r2_object_key: body.asset.r2_object_key || "",
      file_size_bytes: body.asset.file_size_bytes || 0,
      sha256_checksum: body.asset.sha256_checksum || "",
      min_android_sdk: body.asset.min_android_sdk ?? null,
    });
  }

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

  return NextResponse.json({ release, asset: createdAsset }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;
  const assetId = new URL(request.url).searchParams.get("assetId");
  if (!assetId) {
    return NextResponse.json({ error: "assetId gerekli." }, { status: 400 });
  }
  const ok = await getDb().deleteAsset(assetId);
  return NextResponse.json({ ok });
}
