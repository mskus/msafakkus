import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth/admin";
import { generateProjectApiKey, getDb } from "@/lib/db";
import { pingIndexNow } from "@/lib/seo/indexnow";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;
  const projects = await getDb().listProjects({ publishedOnly: false });
  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    slug?: string;
    tagline?: string;
    description?: string;
    platform_type?: "android" | "macos" | "web" | "cli" | "library";
    package_id?: string;
    is_published?: boolean;
  } | null;

  if (!body?.name || !body?.slug) {
    return NextResponse.json(
      { error: "Proje adi ve slug zorunludur." },
      { status: 400 }
    );
  }

  const cleanSlug = body.slug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

  const keyPair = generateProjectApiKey();
  const db = getDb();
  const project = await db.upsertProject({
    slug: cleanSlug,
    name: body.name.trim(),
    tagline: body.tagline?.trim() || "",
    description: body.description?.trim() || "",
    platform_type: body.platform_type || "android",
    package_id: body.package_id?.trim() || "",
    is_published: body.is_published ?? true,
    api_key_hash: keyPair.hash,
    api_key_preview: keyPair.preview,
  });

  revalidatePath("/");
  revalidatePath(`/projects/${project.slug}`);
  revalidatePath("/sitemap.xml");

  if (project.is_published) {
    after(async () => {
      await pingIndexNow([`/projects/${project.slug}`]);
    });
  }

  return NextResponse.json(
    { project, rawApiKey: keyPair.rawKey },
    { status: 201 }
  );
}
