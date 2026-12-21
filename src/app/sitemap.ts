import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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

  const projectById = new Map(projects.map((p) => [p.id, p]));

  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(settings.updated_at),
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  for (const project of projects) {
    entries.push({
      url: `${baseUrl}/projects/${project.slug}`,
      lastModified: new Date(project.updated_at),
      changeFrequency: "weekly",
      priority: project.is_featured ? 0.9 : 0.8,
    });
    entries.push({
      url: `${baseUrl}/projects/${project.slug}/download`,
      lastModified: new Date(project.updated_at),
      changeFrequency: "weekly",
      priority: 0.85,
    });
    entries.push({
      url: `${baseUrl}/projects/${project.slug}/links`,
      lastModified: new Date(project.updated_at),
      changeFrequency: "weekly",
      priority: 0.75,
    });
  }

  for (const page of pages) {
    if (page.noindex) continue;
    if (!page.project_id) {
      entries.push({
        url: `${baseUrl}/${page.slug}`,
        lastModified: new Date(page.updated_at),
        changeFrequency: "monthly",
        priority: 0.7,
      });
    } else {
      const parent = projectById.get(page.project_id);
      if (parent) {
        entries.push({
          url: `${baseUrl}/projects/${parent.slug}/${page.slug}`,
          lastModified: new Date(page.updated_at),
          changeFrequency: "monthly",
          priority: 0.65,
        });
      }
    }
  }

  return entries;
}
