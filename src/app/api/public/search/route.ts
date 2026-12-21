import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const [projects, pages] = await Promise.all([
    db.listProjects({ publishedOnly: true }),
    db.listPages({ publishedOnly: true }),
  ]);

  const slugByProjectId = new Map(projects.map((p) => [p.id, p.slug]));
  const nameByProjectId = new Map(projects.map((p) => [p.id, p.name]));

  const items = [
    ...projects.map((p) => ({
      id: `proj_${p.id}`,
      type: "project" as const,
      title: p.name,
      subtitle: `${p.platform_type.toUpperCase()} — ${p.tagline || p.slug}`,
      href: `/projects/${p.slug}`,
    })),
    ...projects.map((p) => ({
      id: `dl_${p.id}`,
      type: "download" as const,
      title: `${p.name} Indirme Merkezi`,
      subtitle: "APK / DMG / Kaynak Kod ve SHA-256",
      href: `/projects/${p.slug}/download`,
    })),
    ...pages.map((pg) => {
      const pSlug = pg.project_id ? slugByProjectId.get(pg.project_id) : null;
      const pName = pg.project_id ? nameByProjectId.get(pg.project_id) : "Genel";
      return {
        id: `page_${pg.id}`,
        type: "page" as const,
        title: pg.title,
        subtitle: `${pName} — ${pg.page_type}`,
        href: pSlug ? `/projects/${pSlug}/${pg.slug}` : `/${pg.slug}`,
      };
    }),
  ];

  return NextResponse.json({ items });
}
