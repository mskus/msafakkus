import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getAdminSession } from "@/lib/auth/admin";
import { verifyProjectApiKey } from "@/lib/auth/project-key";
import { buildProjectIntegrationMarkdown } from "@/lib/sdk/prompts";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();
  const project = await db.getProjectBySlug(slug);

  if (!project) {
    return NextResponse.json({ error: "Proje bulunamadi." }, { status: 404 });
  }

  const url = new URL(request.url);
  const rawKey =
    request.headers.get("x-project-key")?.trim() ||
    url.searchParams.get("key")?.trim() ||
    "";

  const hasValidKey = verifyProjectApiKey(project, rawKey);
  const adminSession = hasValidKey ? null : await getAdminSession();

  if (!hasValidKey && !adminSession) {
    return NextResponse.json(
      { error: "Yetkisiz erisim. X-Project-Key veya Admin oturumu gerekli." },
      { status: 401 }
    );
  }

  const [pages, settings] = await Promise.all([
    db.listPages({ projectId: project.id }),
    db.getSiteSettings(),
  ]);

  const baseUrl =
    url.origin ||
    settings.canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";

  const markdown = buildProjectIntegrationMarkdown({
    project,
    baseUrl,
    apiKey: rawKey || `<X_PROJECT_KEY_${project.api_key_preview}>`,
    pages,
  });

  const isDownload = url.searchParams.get("download") === "1";
  const fileName = `STUDIO_HUB_${project.slug}.md`;

  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
