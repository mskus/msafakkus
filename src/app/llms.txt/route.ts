import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const [settings, projects, pages] = await Promise.all([
    db.getSiteSettings(),
    db.listProjects({ publishedOnly: true }),
    db.listPages({ publishedOnly: true }),
  ]);

  const baseUrl = (
    settings.canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const lines: string[] = [
    `# ${settings.brand_name}`,
    ``,
    `> ${settings.headline}`,
    ``,
    settings.bio ? `${settings.bio}\n` : "",
    `## Published Projects`,
    ...projects.map(
      (p) =>
        `- [${p.name}](${baseUrl}/projects/${p.slug}) (${p.platform_type}): ${p.tagline || p.description} | Download: ${baseUrl}/projects/${p.slug}/download`
    ),
    ``,
    `## Legal & Documentation Pages`,
    ...pages
      .filter((pg) => !pg.noindex && !pg.project_id)
      .map((pg) => `- [${pg.title}](${baseUrl}/${pg.slug})`),
  ];

  return new NextResponse(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
