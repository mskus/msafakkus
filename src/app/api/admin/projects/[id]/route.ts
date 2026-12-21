import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth/admin";
import { generateProjectApiKey, getDb } from "@/lib/db";
import { pingIndexNow } from "@/lib/seo/indexnow";

export async function GET(
  _req: Request,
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
  const [releases, assets, pages] = await Promise.all([
    db.listReleasesByProject(project.id),
    db.listAssetsByProject(project.id),
    db.listPages({ projectId: project.id }),
  ]);
  return NextResponse.json({ project, releases, assets, pages });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const db = getDb();

  let newRawKey: string | undefined;
  const patch: Record<string, unknown> = { ...body };
  delete patch.id;
  delete patch.rotate_api_key;
  delete patch.api_key_hash;

  if (body.rotate_api_key === true) {
    const keyPair = generateProjectApiKey();
    patch.api_key_hash = keyPair.hash;
    patch.api_key_preview = keyPair.preview;
    newRawKey = keyPair.rawKey;
  }

  const updated = await db.updateProject(id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Proje bulunamadi." }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath(`/projects/${updated.slug}`);
  revalidatePath(`/projects/${updated.slug}/download`);
  revalidatePath(`/projects/${updated.slug}/links`);
  revalidatePath("/sitemap.xml");

  if (updated.is_published) {
    after(async () => {
      await pingIndexNow([
        `/projects/${updated.slug}`,
        `/projects/${updated.slug}/download`,
      ]);
    });
  }

  return NextResponse.json({ project: updated, newRawKey });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const ok = await getDb().deleteProject(id);
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  return NextResponse.json({ ok });
}
