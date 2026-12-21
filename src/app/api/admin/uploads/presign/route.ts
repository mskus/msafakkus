import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createR2PresignedUpload, isR2Configured } from "@/lib/storage/r2";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => ({}))) as {
    projectSlug?: string;
    fileName?: string;
    contentType?: string;
  };

  const safeSlug = (body.projectSlug || "general")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-");
  const safeFile = (body.fileName || "file.bin").replace(/[^a-zA-Z0-9._-]+/g, "_");
  const objectKey = `projects/${safeSlug}/${Date.now()}-${safeFile}`;

  if (isR2Configured()) {
    const signed = await createR2PresignedUpload({
      objectKey,
      contentType: body.contentType || "application/octet-stream",
    });
    return NextResponse.json({
      mode: "r2",
      uploadUrl: signed.uploadUrl,
      publicUrl: signed.publicUrl,
      objectKey: signed.objectKey,
    });
  }

  return NextResponse.json({
    mode: "local",
    uploadUrl: `/api/admin/uploads/local?key=${encodeURIComponent(objectKey)}`,
    publicUrl: `/uploads/${objectKey}`,
    objectKey,
  });
}
