import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth/admin";
import { getDb } from "@/lib/db";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const ok = await getDb().deletePage(id);
  revalidatePath("/sitemap.xml");
  return NextResponse.json({ ok });
}
