import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const target = url.searchParams.get("target") || "";
  const db = getDb();
  const settings = await db.getSiteSettings();

  // Yandex verification file: /yandex_<code>.html
  if (target.startsWith("yandex_") && target.endsWith(".html")) {
    const code = target.slice("yandex_".length, -".html".length);
    if (settings.yandex_verification && code === settings.yandex_verification.trim()) {
      const html = `<html>\n  <head>\n    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">\n  </head>\n  <body>Verification: ${code}</body>\n</html>`;
      return new NextResponse(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }
    return new NextResponse("Not found", { status: 404 });
  }

  // IndexNow verification file: /<indexnow_key>.txt
  if (target.endsWith(".txt")) {
    const key = target.slice(0, -".txt".length);
    if (settings.indexnow_key && key === settings.indexnow_key.trim()) {
      return new NextResponse(settings.indexnow_key.trim(), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse("Not found", { status: 404 });
}
