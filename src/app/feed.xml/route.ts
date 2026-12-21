import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const db = getDb();
  const [settings, projects] = await Promise.all([
    db.getSiteSettings(),
    db.listProjects({ publishedOnly: true }),
  ]);

  const baseUrl = (
    settings.canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const items = projects
    .map(
      (p) => `    <item>
      <title>${escapeXml(p.name)} — ${escapeXml(p.tagline || p.platform_type)}</title>
      <link>${escapeXml(`${baseUrl}/projects/${p.slug}`)}</link>
      <guid isPermaLink="true">${escapeXml(`${baseUrl}/projects/${p.slug}`)}</guid>
      <pubDate>${new Date(p.updated_at).toUTCString()}</pubDate>
      <description>${escapeXml(p.description || p.tagline || "")}</description>
    </item>`
    )
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(settings.brand_name)} — Projeler ve Surumler</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(settings.headline)}</description>
    <language>tr</language>
    <atom:link href="${escapeXml(`${baseUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300",
    },
  });
}
