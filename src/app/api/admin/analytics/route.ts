import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const projectId = url.searchParams.get("projectId") || undefined;
  const sessionHash = url.searchParams.get("sessionHash") || undefined;
  const onlyErrors = url.searchParams.get("onlyErrors") === "true";
  const limit = Math.min(Number(url.searchParams.get("limit") || 120), 500);

  const db = getDb();
  const [events, projects, assets] = await Promise.all([
    db.listEvents({ projectId, sessionHash, onlyErrors, limit }),
    db.listProjects({ publishedOnly: false }),
    db.listAllAssets(),
  ]);

  return NextResponse.json({ events, projects, assets });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => null)) as {
    eventId?: string;
    resolved?: boolean;
  } | null;

  if (!body?.eventId) {
    return NextResponse.json({ error: "eventId gerekli." }, { status: 400 });
  }

  const updated = await getDb().markErrorResolved(
    body.eventId,
    Boolean(body.resolved)
  );
  if (!updated) {
    return NextResponse.json({ error: "Kayit bulunamadi." }, { status: 404 });
  }
  return NextResponse.json({ event: updated });
}
