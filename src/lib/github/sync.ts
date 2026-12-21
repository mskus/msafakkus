import crypto from "crypto";
import { getDb, type AssetPlatform, type PlatformType, type Project } from "@/lib/db";

interface GitHubRepoApi {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  default_branch: string;
  fork: boolean;
  archived: boolean;
  private: boolean;
}

interface GitHubReleaseApi {
  id: number;
  tag_name: string;
  name: string | null;
  body: string | null;
  prerelease: boolean;
  draft: boolean;
  published_at: string;
  zipball_url: string;
  assets: Array<{
    id: number;
    name: string;
    size: number;
    browser_download_url: string;
    digest?: string | null;
  }>;
}

export function verifyGitHubWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  if (!signatureHeader.startsWith("sha256=")) return false;
  const expected = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex")}`;

  const sigBuf = Buffer.from(signatureHeader, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function inferPlatformType(
  repo: Pick<GitHubRepoApi, "language" | "topics" | "name" | "description">
): PlatformType {
  const hay = `${repo.name} ${repo.description || ""} ${(repo.topics || []).join(" ")} ${repo.language || ""}`.toLowerCase();
  if (hay.includes("android") || hay.includes("apk") || hay.includes("kotlin") || hay.includes("jetpack")) {
    return "android";
  }
  if (hay.includes("macos") || hay.includes("mac-") || hay.includes("swift") || hay.includes("widget")) {
    return "macos";
  }
  if (hay.includes("cli") || hay.includes("terminal")) {
    return "cli";
  }
  if (hay.includes("sdk") || hay.includes("library") || hay.includes("package")) {
    return "library";
  }
  return "web";
}

export function inferAssetPlatform(fileName: string): AssetPlatform {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".apk")) return "android_apk";
  if (lower.endsWith(".aab")) return "android_aab";
  if (lower.endsWith(".dmg") || lower.endsWith(".pkg")) return "macos_dmg";
  if (lower.endsWith(".exe") || lower.endsWith(".msi")) return "windows_exe";
  if (lower.endsWith(".zip") || lower.endsWith(".tar.gz")) return "source_zip";
  return "other";
}

export function parseVersionCode(tagName: string): number {
  const parts = tagName.replace(/^v/i, "").split(/[^0-9]+/).filter(Boolean).map(Number);
  if (parts.length === 0) return 1;
  if (parts.length === 1) return parts[0] || 1;
  if (parts.length === 2) return parts[0] * 100 + parts[1];
  return parts[0] * 10000 + parts[1] * 100 + parts[2];
}

function githubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "dev-studio-hub-sync",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchReadmeRaw(fullName: string): Promise<string> {
  try {
    const res = await fetch(`https://api.github.com/repos/${fullName}/readme`, {
      headers: {
        ...githubHeaders(),
        Accept: "application/vnd.github.raw+json",
      },
      cache: "no-store",
    });
    if (!res.ok) return "";
    return await res.text();
  } catch {
    return "";
  }
}

async function fetchReleasesForRepo(fullName: string): Promise<GitHubReleaseApi[]> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${fullName}/releases?per_page=10`,
      { headers: githubHeaders(), cache: "no-store" }
    );
    if (!res.ok) return [];
    return (await res.json()) as GitHubReleaseApi[];
  } catch {
    return [];
  }
}

export async function syncSingleRepository(
  repo: GitHubRepoApi,
  options?: { autoPublishNew?: boolean }
): Promise<Project> {
  const db = getDb();
  const slug = repo.name.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  const existing =
    (await db.getProjectByGithubId(repo.id)) ?? (await db.getProjectBySlug(slug));

  const [readme, releases] = await Promise.all([
    fetchReadmeRaw(repo.full_name),
    fetchReleasesForRepo(repo.full_name),
  ]);

  const sourceZipUrl = `https://github.com/${repo.full_name}/archive/refs/heads/${repo.default_branch || "main"}.zip`;

  const saved = await db.upsertProject({
    id: existing?.id,
    slug: existing?.slug || slug,
    github_repo_id: repo.id,
    github_full_name: repo.full_name,
    name: existing?.name || repo.name,
    tagline: existing?.tagline || repo.description || `${repo.name} GitHub projesi`,
    description: existing?.description || repo.description || "",
    raw_readme: readme || existing?.raw_readme || "",
    platform_type: existing?.platform_type || inferPlatformType(repo),
    primary_language: repo.language || existing?.primary_language || "",
    topics: repo.topics && repo.topics.length > 0 ? repo.topics : existing?.topics || [],
    github_stars: repo.stargazers_count,
    github_forks: repo.forks_count,
    github_open_issues: repo.open_issues_count,
    github_default_branch: repo.default_branch || "main",
    github_url: repo.html_url,
    source_zip_url: sourceZipUrl,
    external_url: existing?.external_url || repo.homepage || "",
    is_published: existing ? existing.is_published : (options?.autoPublishNew ?? !repo.private),
    github_synced_at: new Date().toISOString(),
  });

  const validReleases = releases.filter((r) => !r.draft);
  for (let i = 0; i < validReleases.length; i += 1) {
    const rel = validReleases[i];
    const savedRel = await db.upsertRelease({
      project_id: saved.id,
      github_release_id: rel.id,
      version_name: rel.tag_name,
      version_code: parseVersionCode(rel.tag_name),
      channel: rel.prerelease ? "beta" : "stable",
      release_notes: rel.body || "",
      is_latest: i === 0,
      published_at: rel.published_at || new Date().toISOString(),
    });

    for (const asset of rel.assets) {
      const cleanDigest = asset.digest?.startsWith("sha256:")
        ? asset.digest.replace("sha256:", "")
        : asset.digest || "";
      await db.upsertAsset({
        release_id: savedRel.id,
        project_id: saved.id,
        label: asset.name,
        file_name: asset.name,
        platform: inferAssetPlatform(asset.name),
        source_type: "github_release",
        download_url: asset.browser_download_url,
        file_size_bytes: asset.size,
        sha256_checksum: cleanDigest,
      });
    }

    if (rel.zipball_url) {
      await db.upsertAsset({
        release_id: savedRel.id,
        project_id: saved.id,
        label: `Kaynak Kodu (${rel.tag_name})`,
        file_name: `${saved.slug}-${rel.tag_name}-source.zip`,
        platform: "source_zip",
        source_type: "github_release",
        download_url: rel.zipball_url,
        file_size_bytes: 0,
      });
    }
  }

  return saved;
}

export async function syncAllGitHubRepositories(options?: {
  username?: string;
  autoPublishNew?: boolean;
  includeForks?: boolean;
}): Promise<{
  syncedCount: number;
  projectSlugs: string[];
  error?: string;
}> {
  const db = getDb();
  const settings = await db.getSiteSettings();
  const username = options?.username || settings.github_username || process.env.GITHUB_USERNAME || "mskus";

  const hasToken = Boolean(process.env.GITHUB_TOKEN?.trim());
  const endpoint = hasToken
    ? "https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner"
    : `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`;

  const res = await fetch(endpoint, {
    headers: githubHeaders(),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    return {
      syncedCount: 0,
      projectSlugs: [],
      error: `GitHub API hatasi (${res.status}): ${errText.slice(0, 180)}`,
    };
  }

  const repos = (await res.json()) as GitHubRepoApi[];
  const filtered = repos.filter((r) => {
    if (r.archived) return false;
    if (!options?.includeForks && r.fork) return false;
    return true;
  });

  const syncedSlugs: string[] = [];
  for (const repo of filtered) {
    const saved = await syncSingleRepository(repo, {
      autoPublishNew: options?.autoPublishNew ?? true,
    });
    if (saved.is_published) {
      syncedSlugs.push(`/projects/${saved.slug}`);
    }
  }

  return {
    syncedCount: filtered.length,
    projectSlugs: syncedSlugs,
  };
}
