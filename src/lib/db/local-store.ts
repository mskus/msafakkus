import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { createInitialSeedData, generateProjectApiKey, type LocalDbSchema } from "./seed";
import type {
  ActivityEvent,
  AiAccount,
  AiProvider,
  AiUsageLog,
  DynamicPage,
  EventType,
  InboxSubmission,
  Project,
  ProjectLog,
  ProjectLogLevel,
  ProjectRelease,
  ReleaseAsset,
  SeoPingLog,
  SiteSettings,
  StudioDatabase,
  SubmissionStatus,
} from "./types";

const DB_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "studio-db.json");

let writeQueue: Promise<void> = Promise.resolve();

const DEFAULT_INTEGRATION_STATUS = {
  connected: false,
  last_handshake_at: null,
  sdk_platform: "",
  sdk_version: "",
  last_app_version: "",
  capabilities: [],
};

async function ensureDbFile(): Promise<LocalDbSchema> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalDbSchema;
    for (const p of parsed.projects) {
      if (!p.integration_status) {
        p.integration_status = { ...DEFAULT_INTEGRATION_STATUS };
      }
      if (!Array.isArray(p.custom_links)) {
        p.custom_links = [];
      }
      if (typeof p.health_check_url !== "string") {
        p.health_check_url = "";
      }
    }
    if (!Array.isArray(parsed.project_logs)) parsed.project_logs = [];
    if (!Array.isArray(parsed.ai_accounts)) parsed.ai_accounts = [];
    if (!Array.isArray(parsed.ai_usage_logs)) parsed.ai_usage_logs = [];
    return parsed;
  } catch {
    await fs.mkdir(DB_DIR, { recursive: true });
    const seed = createInitialSeedData();
    await fs.writeFile(DB_FILE, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
}

async function mutateDb<T>(mutator: (db: LocalDbSchema) => T | Promise<T>): Promise<T> {
  let result!: T;
  const run = writeQueue.then(async () => {
    const db = await ensureDbFile();
    result = await mutator(db);
    await fs.mkdir(DB_DIR, { recursive: true });
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  });
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  await run;
  return result;
}

export class LocalStudioDatabase implements StudioDatabase {
  mode = "local" as const;

  async getSiteSettings(): Promise<SiteSettings> {
    const db = await ensureDbFile();
    return db.site_settings;
  }

  async updateSiteSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    return mutateDb((db) => {
      db.site_settings = {
        ...db.site_settings,
        ...patch,
        id: 1,
        social_links: {
          ...db.site_settings.social_links,
          ...(patch.social_links ?? {}),
        },
        updated_at: new Date().toISOString(),
      };
      return db.site_settings;
    });
  }

  async listProjects(options?: { publishedOnly?: boolean }): Promise<Project[]> {
    const db = await ensureDbFile();
    const list = options?.publishedOnly
      ? db.projects.filter((p) => p.is_published)
      : db.projects;
    return [...list].sort((a, b) => {
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return b.github_stars - a.github_stars;
    });
  }

  async getProjectBySlug(
    slug: string,
    options?: { publishedOnly?: boolean }
  ): Promise<Project | null> {
    const db = await ensureDbFile();
    const found = db.projects.find((p) => p.slug === slug);
    if (!found) return null;
    if (options?.publishedOnly && !found.is_published) return null;
    return found;
  }

  async getProjectById(id: string): Promise<Project | null> {
    const db = await ensureDbFile();
    return db.projects.find((p) => p.id === id) ?? null;
  }

  async getProjectByGithubId(repoId: number): Promise<Project | null> {
    const db = await ensureDbFile();
    return db.projects.find((p) => p.github_repo_id === repoId) ?? null;
  }

  async upsertProject(
    input: Partial<Project> & { slug: string; name: string }
  ): Promise<Project> {
    return mutateDb((db) => {
      const now = new Date().toISOString();
      const idx = db.projects.findIndex(
        (p) =>
          (input.id && p.id === input.id) ||
          (input.github_repo_id && p.github_repo_id === input.github_repo_id) ||
          p.slug === input.slug
      );

      if (idx >= 0) {
        const existing = db.projects[idx];
        const updated: Project = {
          ...existing,
          ...input,
          announcement: {
            ...existing.announcement,
            ...(input.announcement ?? {}),
          },
          feature_flags: input.feature_flags ?? existing.feature_flags,
          updated_at: now,
        };
        db.projects[idx] = updated;
        return updated;
      }

      const keyPair = generateProjectApiKey();
      const created: Project = {
        id: input.id ?? crypto.randomUUID(),
        slug: input.slug,
        github_repo_id: input.github_repo_id ?? null,
        github_full_name: input.github_full_name ?? null,
        name: input.name,
        tagline: input.tagline ?? "",
        description: input.description ?? "",
        raw_readme: input.raw_readme ?? "",
        platform_type: input.platform_type ?? "web",
        package_id: input.package_id ?? "",
        primary_language: input.primary_language ?? "",
        topics: input.topics ?? [],
        github_stars: input.github_stars ?? 0,
        github_forks: input.github_forks ?? 0,
        github_open_issues: input.github_open_issues ?? 0,
        github_default_branch: input.github_default_branch ?? "main",
        github_url: input.github_url ?? "",
        source_zip_url: input.source_zip_url ?? "",
        play_store_url: input.play_store_url ?? "",
        app_store_url: input.app_store_url ?? "",
        external_url: input.external_url ?? "",
        external_admin_url: input.external_admin_url ?? "",
        health_check_url: input.health_check_url ?? "",
        custom_links: input.custom_links ?? [],
        cover_image_url: input.cover_image_url ?? "",
        screenshots: input.screenshots ?? [],
        is_published: input.is_published ?? false,
        is_featured: input.is_featured ?? false,
        sort_order: input.sort_order ?? db.projects.length + 1,
        seo_title: input.seo_title ?? "",
        seo_description: input.seo_description ?? "",
        application_category: input.application_category ?? "UtilitiesApplication",
        api_key_hash: input.api_key_hash || keyPair.hash,
        api_key_preview: input.api_key_preview || keyPair.preview,
        allowed_origins: input.allowed_origins ?? ["*"],
        maintenance_mode: input.maintenance_mode ?? false,
        maintenance_message:
          input.maintenance_message ??
          "Planli bakim calismasi suruyor. Lutfen kisa sure sonra tekrar deneyin.",
        force_update: input.force_update ?? false,
        min_required_version_code: input.min_required_version_code ?? 1,
        announcement: input.announcement ?? {
          active: false,
          title: "",
          body: "",
          url: "",
        },
        feature_flags: input.feature_flags ?? {},
        integration_status: input.integration_status ?? { ...DEFAULT_INTEGRATION_STATUS },
        github_synced_at: input.github_synced_at ?? null,
        created_at: now,
        updated_at: now,
      };
      db.projects.push(created);
      return created;
    });
  }

  async updateProject(id: string, patch: Partial<Project>): Promise<Project | null> {
    return mutateDb((db) => {
      const idx = db.projects.findIndex((p) => p.id === id);
      if (idx < 0) return null;
      const existing = db.projects[idx];
      const updated: Project = {
        ...existing,
        ...patch,
        id: existing.id,
        announcement: {
          ...existing.announcement,
          ...(patch.announcement ?? {}),
        },
        feature_flags: patch.feature_flags ?? existing.feature_flags,
        updated_at: new Date().toISOString(),
      };
      db.projects[idx] = updated;
      return updated;
    });
  }

  async deleteProject(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const prevLen = db.projects.length;
      db.projects = db.projects.filter((p) => p.id !== id);
      db.project_releases = db.project_releases.filter((r) => r.project_id !== id);
      db.release_assets = db.release_assets.filter((a) => a.project_id !== id);
      db.dynamic_pages = db.dynamic_pages.filter((pg) => pg.project_id !== id);
      db.activity_events = db.activity_events.filter((e) => e.project_id !== id);
      return db.projects.length < prevLen;
    });
  }

  async listReleasesByProject(projectId: string): Promise<ProjectRelease[]> {
    const db = await ensureDbFile();
    return db.project_releases
      .filter((r) => r.project_id === projectId)
      .sort(
        (a, b) =>
          new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      );
  }

  async upsertRelease(
    input: Partial<ProjectRelease> & { project_id: string; version_name: string }
  ): Promise<ProjectRelease> {
    return mutateDb((db) => {
      const idx = db.project_releases.findIndex(
        (r) =>
          (input.id && r.id === input.id) ||
          (input.github_release_id && r.github_release_id === input.github_release_id) ||
          (r.project_id === input.project_id && r.version_name === input.version_name)
      );

      if (input.is_latest) {
        for (const r of db.project_releases) {
          if (r.project_id === input.project_id) {
            r.is_latest = false;
          }
        }
      }

      if (idx >= 0) {
        const updated: ProjectRelease = {
          ...db.project_releases[idx],
          ...input,
        };
        db.project_releases[idx] = updated;
        return updated;
      }

      const created: ProjectRelease = {
        id: input.id ?? crypto.randomUUID(),
        project_id: input.project_id,
        github_release_id: input.github_release_id ?? null,
        version_name: input.version_name,
        version_code: input.version_code ?? 1,
        channel: input.channel ?? "stable",
        release_notes: input.release_notes ?? "",
        is_latest: input.is_latest ?? true,
        published_at: input.published_at ?? new Date().toISOString(),
      };
      db.project_releases.push(created);
      return created;
    });
  }

  async listAssetsByProject(projectId: string): Promise<ReleaseAsset[]> {
    const db = await ensureDbFile();
    return db.release_assets.filter((a) => a.project_id === projectId);
  }

  async listAllAssets(): Promise<ReleaseAsset[]> {
    const db = await ensureDbFile();
    return db.release_assets;
  }

  async getAssetById(assetId: string): Promise<ReleaseAsset | null> {
    const db = await ensureDbFile();
    return db.release_assets.find((a) => a.id === assetId) ?? null;
  }

  async upsertAsset(
    input: Partial<ReleaseAsset> & {
      release_id: string;
      project_id: string;
      label: string;
      file_name: string;
      download_url: string;
    }
  ): Promise<ReleaseAsset> {
    return mutateDb((db) => {
      const idx = db.release_assets.findIndex(
        (a) =>
          (input.id && a.id === input.id) ||
          (a.release_id === input.release_id && a.file_name === input.file_name)
      );

      if (idx >= 0) {
        const existing = db.release_assets[idx];
        const updated: ReleaseAsset = {
          ...existing,
          ...input,
          download_count: existing.download_count,
        };
        db.release_assets[idx] = updated;
        return updated;
      }

      const created: ReleaseAsset = {
        id: input.id ?? crypto.randomUUID(),
        release_id: input.release_id,
        project_id: input.project_id,
        label: input.label,
        file_name: input.file_name,
        platform: input.platform ?? "other",
        source_type: input.source_type ?? "external_url",
        download_url: input.download_url,
        r2_object_key: input.r2_object_key ?? "",
        file_size_bytes: input.file_size_bytes ?? 0,
        sha256_checksum: input.sha256_checksum ?? "",
        min_android_sdk: input.min_android_sdk ?? null,
        download_count: input.download_count ?? 0,
        created_at: new Date().toISOString(),
      };
      db.release_assets.push(created);
      return created;
    });
  }

  async deleteAsset(assetId: string): Promise<boolean> {
    return mutateDb((db) => {
      const len = db.release_assets.length;
      db.release_assets = db.release_assets.filter((a) => a.id !== assetId);
      return db.release_assets.length < len;
    });
  }

  async incrementAssetDownload(assetId: string): Promise<void> {
    await mutateDb((db) => {
      const asset = db.release_assets.find((a) => a.id === assetId);
      if (asset) {
        asset.download_count += 1;
      }
    });
  }

  async listPages(options?: {
    projectId?: string | null;
    publishedOnly?: boolean;
  }): Promise<DynamicPage[]> {
    const db = await ensureDbFile();
    return db.dynamic_pages
      .filter((pg) => {
        if (options?.publishedOnly && !pg.is_published) return false;
        if (options?.projectId !== undefined) {
          return pg.project_id === options.projectId;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
  }

  async getPageBySlug(
    projectId: string | null,
    slug: string,
    options?: { publishedOnly?: boolean }
  ): Promise<DynamicPage | null> {
    const db = await ensureDbFile();
    const found = db.dynamic_pages.find(
      (pg) => pg.project_id === projectId && pg.slug === slug
    );
    if (!found) return null;
    if (options?.publishedOnly && !found.is_published) return null;
    return found;
  }

  async getPageById(id: string): Promise<DynamicPage | null> {
    const db = await ensureDbFile();
    return db.dynamic_pages.find((pg) => pg.id === id) ?? null;
  }

  async upsertPage(
    input: Partial<DynamicPage> & { slug: string; title: string }
  ): Promise<DynamicPage> {
    return mutateDb((db) => {
      const projectId = input.project_id ?? null;
      const idx = db.dynamic_pages.findIndex(
        (pg) =>
          (input.id && pg.id === input.id) ||
          (pg.project_id === projectId && pg.slug === input.slug)
      );

      if (idx >= 0) {
        const updated: DynamicPage = {
          ...db.dynamic_pages[idx],
          ...input,
          project_id: projectId,
          updated_at: new Date().toISOString(),
        };
        db.dynamic_pages[idx] = updated;
        return updated;
      }

      const created: DynamicPage = {
        id: input.id ?? crypto.randomUUID(),
        project_id: projectId,
        slug: input.slug,
        title: input.title,
        page_type: input.page_type ?? "custom",
        content_markdown: input.content_markdown ?? "",
        interactive_widget: input.interactive_widget ?? "none",
        seo_title: input.seo_title ?? "",
        seo_description: input.seo_description ?? "",
        noindex: input.noindex ?? false,
        is_published: input.is_published ?? true,
        updated_at: new Date().toISOString(),
      };
      db.dynamic_pages.push(created);
      return created;
    });
  }

  async deletePage(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const len = db.dynamic_pages.length;
      db.dynamic_pages = db.dynamic_pages.filter((pg) => pg.id !== id);
      return db.dynamic_pages.length < len;
    });
  }

  async recordEvent(
    input: Omit<ActivityEvent, "id" | "created_at"> & { created_at?: string }
  ): Promise<ActivityEvent> {
    return mutateDb((db) => {
      const created: ActivityEvent = {
        ...input,
        id: crypto.randomUUID(),
        created_at: input.created_at ?? new Date().toISOString(),
      };
      db.activity_events.unshift(created);
      if (db.activity_events.length > 5000) {
        db.activity_events = db.activity_events.slice(0, 5000);
      }
      return created;
    });
  }

  async listEvents(options?: {
    projectId?: string;
    eventTypes?: EventType[];
    sessionHash?: string;
    limit?: number;
    onlyErrors?: boolean;
  }): Promise<ActivityEvent[]> {
    const db = await ensureDbFile();
    let list = db.activity_events;
    if (options?.projectId) {
      list = list.filter((e) => e.project_id === options.projectId);
    }
    if (options?.eventTypes && options.eventTypes.length > 0) {
      const set = new Set(options.eventTypes);
      list = list.filter((e) => set.has(e.event_type));
    }
    if (options?.sessionHash) {
      list = list.filter((e) => e.session_hash === options.sessionHash);
    }
    if (options?.onlyErrors) {
      list = list.filter(
        (e) => e.event_type === "app_crash" || e.event_type === "web_error"
      );
    }
    const sorted = [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return sorted.slice(0, options?.limit ?? 150);
  }

  async markErrorResolved(
    eventId: string,
    resolved: boolean
  ): Promise<ActivityEvent | null> {
    return mutateDb((db) => {
      const found = db.activity_events.find((e) => e.id === eventId);
      if (!found) return null;
      found.error_resolved = resolved;
      return found;
    });
  }

  async createSubmission(
    input: Omit<InboxSubmission, "id" | "status" | "created_at">
  ): Promise<InboxSubmission> {
    return mutateDb((db) => {
      const created: InboxSubmission = {
        ...input,
        id: crypto.randomUUID(),
        status: "open",
        created_at: new Date().toISOString(),
      };
      db.inbox_submissions.unshift(created);
      return created;
    });
  }

  async listSubmissions(options?: {
    projectId?: string;
    status?: SubmissionStatus;
  }): Promise<InboxSubmission[]> {
    const db = await ensureDbFile();
    return db.inbox_submissions
      .filter((s) => {
        if (options?.projectId && s.project_id !== options.projectId) return false;
        if (options?.status && s.status !== options.status) return false;
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }

  async updateSubmissionStatus(
    id: string,
    status: SubmissionStatus
  ): Promise<InboxSubmission | null> {
    return mutateDb((db) => {
      const item = db.inbox_submissions.find((s) => s.id === id);
      if (!item) return null;
      item.status = status;
      return item;
    });
  }

  async recordSeoPing(
    input: Omit<SeoPingLog, "id" | "created_at">
  ): Promise<SeoPingLog> {
    return mutateDb((db) => {
      const log: SeoPingLog = {
        ...input,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      db.seo_ping_logs.unshift(log);
      if (db.seo_ping_logs.length > 200) {
        db.seo_ping_logs = db.seo_ping_logs.slice(0, 200);
      }
      return log;
    });
  }

  async listSeoPings(limit = 30): Promise<SeoPingLog[]> {
    const db = await ensureDbFile();
    return db.seo_ping_logs.slice(0, limit);
  }

  async recordProjectLog(
    input: Omit<ProjectLog, "id" | "created_at"> & { created_at?: string }
  ): Promise<ProjectLog> {
    return mutateDb((db) => {
      const created: ProjectLog = {
        ...input,
        id: crypto.randomUUID(),
        created_at: input.created_at ?? new Date().toISOString(),
      };
      db.project_logs.unshift(created);
      if (db.project_logs.length > 3000) {
        db.project_logs = db.project_logs.slice(0, 3000);
      }
      return created;
    });
  }

  async listProjectLogs(options?: {
    projectId?: string;
    level?: ProjectLogLevel;
    limit?: number;
  }): Promise<ProjectLog[]> {
    const db = await ensureDbFile();
    let list = db.project_logs;
    if (options?.projectId) list = list.filter((l) => l.project_id === options.projectId);
    if (options?.level) list = list.filter((l) => l.level === options.level);
    return [...list]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, options?.limit ?? 150);
  }

  async listAiAccounts(): Promise<AiAccount[]> {
    const db = await ensureDbFile();
    return [...db.ai_accounts].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  async getAiAccountById(id: string): Promise<AiAccount | null> {
    const db = await ensureDbFile();
    return db.ai_accounts.find((a) => a.id === id) ?? null;
  }

  async upsertAiAccount(
    input: Partial<AiAccount> & { provider: AiProvider; account_label: string }
  ): Promise<AiAccount> {
    return mutateDb((db) => {
      const now = new Date().toISOString();
      if (input.id) {
        const idx = db.ai_accounts.findIndex((a) => a.id === input.id);
        if (idx >= 0) {
          db.ai_accounts[idx] = {
            ...db.ai_accounts[idx],
            ...input,
            updated_at: now,
          };
          return db.ai_accounts[idx];
        }
      }
      const created: AiAccount = {
        id: input.id ?? crypto.randomUUID(),
        provider: input.provider,
        account_label: input.account_label,
        plan_name: input.plan_name ?? "",
        account_email: input.account_email ?? "",
        billing_cycle: input.billing_cycle ?? "monthly",
        monthly_cost_usd: Number(input.monthly_cost_usd ?? 0),
        renewal_day: input.renewal_day ?? null,
        token_limit_monthly: Number(input.token_limit_monthly ?? 0),
        budget_limit_usd: Number(input.budget_limit_usd ?? 0),
        tokens_used_offset: Number(input.tokens_used_offset ?? 0),
        api_key_preview: input.api_key_preview ?? "",
        api_key_secret: input.api_key_secret ?? "",
        status: input.status ?? "active",
        notes: input.notes ?? "",
        last_synced_at: input.last_synced_at ?? null,
        created_at: now,
        updated_at: now,
      };
      db.ai_accounts.unshift(created);
      return created;
    });
  }

  async deleteAiAccount(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.ai_accounts.length;
      db.ai_accounts = db.ai_accounts.filter((a) => a.id !== id);
      return db.ai_accounts.length < before;
    });
  }

  async recordAiUsage(
    input: Omit<AiUsageLog, "id" | "created_at"> & { created_at?: string }
  ): Promise<AiUsageLog> {
    return mutateDb((db) => {
      const created: AiUsageLog = {
        ...input,
        id: crypto.randomUUID(),
        created_at: input.created_at ?? new Date().toISOString(),
      };
      db.ai_usage_logs.unshift(created);
      if (db.ai_usage_logs.length > 5000) {
        db.ai_usage_logs = db.ai_usage_logs.slice(0, 5000);
      }
      return created;
    });
  }

  async listAiUsage(options?: {
    accountId?: string;
    projectId?: string;
    limit?: number;
  }): Promise<AiUsageLog[]> {
    const db = await ensureDbFile();
    let list = db.ai_usage_logs;
    if (options?.accountId) list = list.filter((u) => u.account_id === options.accountId);
    if (options?.projectId) list = list.filter((u) => u.project_id === options.projectId);
    return [...list]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, options?.limit ?? 300);
  }

  async deleteAiUsage(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.ai_usage_logs.length;
      db.ai_usage_logs = db.ai_usage_logs.filter((u) => u.id !== id);
      return db.ai_usage_logs.length < before;
    });
  }
}
