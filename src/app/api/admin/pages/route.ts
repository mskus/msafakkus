import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth/admin";
import { getDb, type InteractiveWidget, type PageType } from "@/lib/db";
import { pingIndexNow } from "@/lib/seo/indexnow";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;
  const db = getDb();
  const [pages, projects] = await Promise.all([
    db.listPages(),
    db.listProjects({ publishedOnly: false }),
  ]);
  return NextResponse.json({ pages, projects });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    project_id?: string | null;
    slug?: string;
    title?: string;
    page_type?: PageType;
    content_markdown?: string;
    interactive_widget?: InteractiveWidget;
    seo_title?: string;
    seo_description?: string;
    noindex?: boolean;
    is_published?: boolean;
  } | null;

  if (!body?.slug || !body?.title) {
    return NextResponse.json(
      { error: "Sayfa basligi ve URL slug zorunludur." },
      { status: 400 }
    );
  }

  const cleanSlug = body.slug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

  const db = getDb();
  const saved = await db.upsertPage({
    id: body.id,
    project_id: body.project_id || null,
    slug: cleanSlug,
    title: body.title.trim(),
    page_type: body.page_type || "custom",
    content_markdown: body.content_markdown || "",
    interactive_widget: body.interactive_widget || "none",
    seo_title: body.seo_title || "",
    seo_description: body.seo_description || "",
    noindex: Boolean(body.noindex),
    is_published: body.is_published ?? true,
  });

  let publicUrl = `/${saved.slug}`;
  if (saved.project_id) {
    const project = await db.getProjectById(saved.project_id);
    if (project) {
      publicUrl = `/projects/${project.slug}/${saved.slug}`;
    }
  }

  revalidatePath(publicUrl);
  revalidatePath("/sitemap.xml");

  if (saved.is_published && !saved.noindex) {
    after(async () => {
      await pingIndexNow([publicUrl]);
    });
  }

  return NextResponse.json({ page: saved, publicUrl }, { status: 201 });
}
