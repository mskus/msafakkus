import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { getDb, type SubmissionStatus } from "@/lib/db";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;
  const db = getDb();
  const [submissions, projects] = await Promise.all([
    db.listSubmissions(),
    db.listProjects({ publishedOnly: false }),
  ]);
  return NextResponse.json({ submissions, projects });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    status?: SubmissionStatus;
  } | null;

  if (!body?.id || !body?.status) {
    return NextResponse.json({ error: "id ve status gerekli." }, { status: 400 });
  }

  const updated = await getDb().updateSubmissionStatus(body.id, body.status);
  if (!updated) {
    return NextResponse.json({ error: "Talep bulunamadi." }, { status: 404 });
  }
  return NextResponse.json({ submission: updated });
}
