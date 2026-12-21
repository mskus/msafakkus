import type { DynamicPage, Project, ProjectRelease, ReleaseAsset } from "@/lib/db/types";

export interface RemoteConfigResponse {
  project: {
    slug: string;
    name: string;
    platform_type: string;
  };
  maintenance: {
    active: boolean;
    message: string;
  };
  version: {
    latest_name: string;
    latest_code: number;
    min_required_code: number;
    force_update: boolean;
    update_available: boolean;
    must_update: boolean;
    release_notes: string;
    download_url: string;
    sha256: string;
  };
  announcement: {
    active: boolean;
    title: string;
    body: string;
    url: string;
  };
  feature_flags: Record<string, boolean | string | number>;
  links: {
    project_page: string;
    download_hub: string;
    privacy_policy: string;
    terms: string;
    account_deletion: string;
  };
  timestamp: string;
}

export function buildRemoteConfig(input: {
  project: Project;
  releases: ProjectRelease[];
  assets: ReleaseAsset[];
  pages?: DynamicPage[];
  clientVersionCode?: number | null;
  baseUrl: string;
}): RemoteConfigResponse {
  const { project, releases, assets, pages = [], clientVersionCode, baseUrl } = input;
  const latestRelease =
    releases.find((r) => r.is_latest) ?? releases[0] ?? null;

  const latestAssets = latestRelease
    ? assets.filter((a) => a.release_id === latestRelease.id)
    : assets;

  const primaryAsset =
    latestAssets.find((a) => a.platform === "android_apk") ??
    latestAssets.find((a) => a.platform === "macos_dmg") ??
    latestAssets.find((a) => a.platform !== "source_zip") ??
    latestAssets[0] ??
    null;

  const latestCode = latestRelease?.version_code ?? 1;
  const minRequired = project.min_required_version_code || 1;
  const parsedClient =
    typeof clientVersionCode === "number" && Number.isFinite(clientVersionCode)
      ? clientVersionCode
      : null;

  const updateAvailable = parsedClient !== null ? parsedClient < latestCode : false;
  const mustUpdate =
    parsedClient !== null
      ? project.force_update && parsedClient < minRequired
      : false;

  const cleanBase = baseUrl.replace(/\/+$/, "");
  const downloadUrl = primaryAsset
    ? `${cleanBase}/d/${primaryAsset.id}`
    : `${cleanBase}/projects/${project.slug}/download`;

  const findPageUrl = (type: DynamicPage["page_type"], fallbackSlug: string) => {
    const found = pages.find((pg) => pg.page_type === type && pg.is_published);
    return `${cleanBase}/projects/${project.slug}/${found?.slug || fallbackSlug}`;
  };

  return {
    project: {
      slug: project.slug,
      name: project.name,
      platform_type: project.platform_type,
    },
    maintenance: {
      active: project.maintenance_mode,
      message: project.maintenance_message,
    },
    version: {
      latest_name: latestRelease?.version_name || "v1.0.0",
      latest_code: latestCode,
      min_required_code: minRequired,
      force_update: project.force_update,
      update_available: updateAvailable,
      must_update: mustUpdate,
      release_notes: latestRelease?.release_notes || "",
      download_url: downloadUrl,
      sha256: primaryAsset?.sha256_checksum || "",
    },
    announcement: project.announcement,
    feature_flags: project.feature_flags || {},
    links: {
      project_page: `${cleanBase}/projects/${project.slug}`,
      download_hub: `${cleanBase}/projects/${project.slug}/download`,
      privacy_policy: findPageUrl("privacy_policy", "privacy-policy"),
      terms: findPageUrl("terms", "terms"),
      account_deletion: findPageUrl("account_deletion", "delete-account"),
    },
    timestamp: new Date().toISOString(),
  };
}
