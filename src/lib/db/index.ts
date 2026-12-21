import { LocalStudioDatabase } from "./local-store";
import { SupabaseStudioDatabase } from "./supabase-store";
import type { ProjectWithDetails, StudioDatabase } from "./types";

let cachedDb: StudioDatabase | null = null;

export function getDb(): StudioDatabase {
  if (cachedDb) return cachedDb;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serverSecret = process.env.STUDIO_SERVER_DB_SECRET?.trim();

  if (supabaseUrl && (serviceKey || (anonKey && serverSecret))) {
    cachedDb = new SupabaseStudioDatabase(
      supabaseUrl,
      serviceKey || anonKey!,
      serverSecret
    );
  } else {
    cachedDb = new LocalStudioDatabase();
  }
  return cachedDb;
}

export async function getProjectWithDetails(
  slug: string,
  options?: { publishedOnly?: boolean }
): Promise<ProjectWithDetails | null> {
  const db = getDb();
  const project = await db.getProjectBySlug(slug, options);
  if (!project) return null;

  const [releases, assets, pages] = await Promise.all([
    db.listReleasesByProject(project.id),
    db.listAssetsByProject(project.id),
    db.listPages({
      projectId: project.id,
      publishedOnly: options?.publishedOnly,
    }),
  ]);

  const assetsByRelease = new Map<string, typeof assets>();
  for (const asset of assets) {
    const list = assetsByRelease.get(asset.release_id) ?? [];
    list.push(asset);
    assetsByRelease.set(asset.release_id, list);
  }

  return {
    project,
    releases: releases.map((release) => ({
      release,
      assets: assetsByRelease.get(release.id) ?? [],
    })),
    pages,
  };
}

export * from "./types";
export { generateProjectApiKey, hashApiKey } from "./seed";
