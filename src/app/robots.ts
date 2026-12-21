import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const db = getDb();
  const settings = await db.getSiteSettings();
  const baseUrl = (
    settings.canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  let host = "localhost:3000";
  try {
    host = new URL(baseUrl).host;
  } catch {
    host = "localhost:3000";
  }

  return {
    rules: [
      {
        userAgent: ["Googlebot", "Yandex", "bingbot", "*"],
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/admin", "/api/webhooks"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host,
  };
}
