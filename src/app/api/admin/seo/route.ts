import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth/admin";
import { getDb } from "@/lib/db";
import { pingIndexNow } from "@/lib/seo/indexnow";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;
  const db = getDb();
  const [settings, logs, projects, pages] = await Promise.all([
    db.getSiteSettings(),
    db.listSeoPings(30),
    db.listProjects({ publishedOnly: true }),
    db.listPages({ publishedOnly: true }),
  ]);
  return NextResponse.json({ settings, logs, projects, pages });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const updated = await getDb().updateSiteSettings(body);

  revalidatePath("/");
  revalidatePath("/robots.txt");
  revalidatePath("/sitemap.xml");
  revalidatePath("/app-ads.txt");
  revalidatePath("/BingSiteAuth.xml");
  revalidatePath("/feed.xml");
  revalidatePath("/llms.txt");

  return NextResponse.json({ settings: updated });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => ({}))) as { urls?: string[] };
  const db = getDb();
  let urls = body.urls ?? [];

  if (urls.length === 0) {
    const [projects, pages] = await Promise.all([
      db.listProjects({ publishedOnly: true }),
      db.listPages({ publishedOnly: true }),
    ]);
    const pMap = new Map(projects.map((p) => [p.id, p.slug]));
    urls = [
      "/",
      ...projects.flatMap((p) => [`/projects/${p.slug}`, `/projects/${p.slug}/download`]),
      ...pages
        .filter((pg) => !pg.noindex)
        .map((pg) =>
          pg.project_id && pMap.has(pg.project_id)
            ? `/projects/${pMap.get(pg.project_id)}/${pg.slug}`
            : `/${pg.slug}`
        ),
    ];
  }

  const result = await pingIndexNow(urls);
  return NextResponse.json(result);
}
