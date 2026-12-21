import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { buildRemoteConfig } from "@/lib/projects/remote-config";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Project-Key",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(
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

  const url = new URL(request.url);
  const vcRaw = url.searchParams.get("version_code");
  const clientVersionCode = vcRaw !== null ? Number(vcRaw) : null;

  const [releases, assets, pages] = await Promise.all([
    db.listReleasesByProject(project.id),
    db.listAssetsByProject(project.id),
    db.listPages({ projectId: project.id, publishedOnly: true }),
  ]);

  const payload = buildRemoteConfig({
    project,
    releases,
    assets,
    pages,
    clientVersionCode,
    baseUrl: url.origin,
  });

  return NextResponse.json(payload, {
    headers: {
      ...CORS_HEADERS,
      "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
    },
  });
}
