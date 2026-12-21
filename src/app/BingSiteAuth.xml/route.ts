import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const settings = await db.getSiteSettings();
  const key = settings.bing_verification?.trim();

  if (!key) {
    return new NextResponse("Bing verification key not configured.", { status: 404 });
  }

  const xml = `<?xml version="1.0"?>\n<users>\n  <user>${key}</user>\n</users>\n`;
  return new NextResponse(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
