import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createInitialSeedData, generateProjectApiKey } from "./seed";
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

export class SupabaseStudioDatabase implements StudioDatabase {
  mode = "supabase" as const;
  private client: SupabaseClient;

  constructor(url: string, apiKey: string, serverSecret?: string) {
    this.client = createClient(url, apiKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: serverSecret
        ? { headers: { "x-studio-server-secret": serverSecret } }
        : undefined,
    });
  }

  async getSiteSettings(): Promise<SiteSettings> {
    const { data, error } = await this.client
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      const defaults = createInitialSeedData().site_settings;
      await this.client.from("site_settings").upsert(defaults);
      return defaults;
    }
    return data as SiteSettings;
  }

  async updateSiteSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await this.getSiteSettings();
    const merged: SiteSettings = {
      ...current,
      ...patch,
      id: 1,
      social_links: {
        ...current.social_links,
        ...(patch.social_links ?? {}),
      },
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await this.client
      .from("site_settings")
      .upsert(merged)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as SiteSettings;
  }

  async listProjects(options?: { publishedOnly?: boolean }): Promise<Project[]> {
    let query = this.client
      .from("projects")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("github_stars", { ascending: false });

    if (options?.publishedOnly) {
      query = query.eq("is_published", true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as Project[];
  }

  async getProjectBySlug(
    slug: string,
    options?: { publishedOnly?: boolean }
  ): Promise<Project | null> {
    let query = this.client.from("projects").select("*").eq("slug", slug);
    if (options?.publishedOnly) {
      query = query.eq("is_published", true);
    }
    const { data } = await query.maybeSingle();
    return (data as Project | null) ?? null;
  }

  async getProjectById(id: string): Promise<Project | null> {
    const { data } = await this.client
      .from("projects")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as Project | null) ?? null;
  }

  async getProjectByGithubId(repoId: number): Promise<Project | null> {
    const { data } = await this.client
      .from("projects")
      .select("*")
      .eq("github_repo_id", repoId)
      .maybeSingle();
    return (data as Project | null) ?? null;
  }

  async upsertProject(
    input: Partial<Project> & { slug: string; name: string }
  ): Promise<Project> {
    const existing =
      (input.id ? await this.getProjectById(input.id) : null) ??
      (input.github_repo_id
        ? await this.getProjectByGithubId(input.github_repo_id)
        : null) ??
      (await this.getProjectBySlug(input.slug));

    if (existing) {
      const updated = await this.updateProject(existing.id, input);
      if (!updated) throw new Error("Failed to update project");
      return updated;
    }

    const keyPair = generateProjectApiKey();
    const payload = {
      ...input,
      api_key_hash: input.api_key_hash || keyPair.hash,
      api_key_preview: input.api_key_preview || keyPair.preview,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await this.client
      .from("projects")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Project;
  }

  async updateProject(id: string, patch: Partial<Project>): Promise<Project | null> {
    const { data, error } = await this.client
      .from("projects")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Project | null) ?? null;
  }

  async deleteProject(id: string): Promise<boolean> {
    const { error } = await this.client.from("projects").delete().eq("id", id);
    return !error;
  }

  async listReleasesByProject(projectId: string): Promise<ProjectRelease[]> {
    const { data, error } = await this.client
      .from("project_releases")
      .select("*")
      .eq("project_id", projectId)
      .order("published_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ProjectRelease[];
  }

  async upsertRelease(
    input: Partial<ProjectRelease> & { project_id: string; version_name: string }
  ): Promise<ProjectRelease> {
    if (input.is_latest) {
      await this.client
        .from("project_releases")
        .update({ is_latest: false })
        .eq("project_id", input.project_id);
    }

    if (input.github_release_id) {
      const { data: existing } = await this.client
        .from("project_releases")
        .select("*")
        .eq("github_release_id", input.github_release_id)
        .maybeSingle();
      if (existing) {
        const { data, error } = await this.client
          .from("project_releases")
          .update(input)
          .eq("id", existing.id)
          .select()
          .single();
        if (error) throw new Error(error.message);
        return data as ProjectRelease;
      }
    }

    const { data: byVer } = await this.client
      .from("project_releases")
      .select("*")
      .eq("project_id", input.project_id)
      .eq("version_name", input.version_name)
      .maybeSingle();

    if (byVer) {
      const { data, error } = await this.client
        .from("project_releases")
        .update(input)
        .eq("id", byVer.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as ProjectRelease;
    }

    const { data, error } = await this.client
      .from("project_releases")
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ProjectRelease;
  }

  async listAssetsByProject(projectId: string): Promise<ReleaseAsset[]> {
    const { data, error } = await this.client
      .from("release_assets")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ReleaseAsset[];
  }

  async listAllAssets(): Promise<ReleaseAsset[]> {
    const { data, error } = await this.client
      .from("release_assets")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ReleaseAsset[];
  }

  async getAssetById(assetId: string): Promise<ReleaseAsset | null> {
    const { data } = await this.client
      .from("release_assets")
      .select("*")
      .eq("id", assetId)
      .maybeSingle();
    return (data as ReleaseAsset | null) ?? null;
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
    const { data: existing } = await this.client
      .from("release_assets")
      .select("*")
      .eq("release_id", input.release_id)
      .eq("file_name", input.file_name)
      .maybeSingle();

    if (existing) {
      const { data, error } = await this.client
        .from("release_assets")
        .update({
          label: input.label,
          download_url: input.download_url,
          file_size_bytes: input.file_size_bytes ?? existing.file_size_bytes,
          sha256_checksum: input.sha256_checksum ?? existing.sha256_checksum,
          platform: input.platform ?? existing.platform,
        })
        .eq("id", existing.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as ReleaseAsset;
    }

    const { data, error } = await this.client
      .from("release_assets")
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ReleaseAsset;
  }

  async deleteAsset(assetId: string): Promise<boolean> {
    const { error } = await this.client
      .from("release_assets")
      .delete()
      .eq("id", assetId);
    return !error;
  }

  async incrementAssetDownload(assetId: string): Promise<void> {
    await this.client.rpc("increment_asset_download", { asset_uuid: assetId });
  }

  async listPages(options?: {
    projectId?: string | null;
    publishedOnly?: boolean;
  }): Promise<DynamicPage[]> {
    let query = this.client
      .from("dynamic_pages")
      .select("*")
      .order("updated_at", { ascending: false });

    if (options?.publishedOnly) {
      query = query.eq("is_published", true);
    }
    if (options?.projectId === null) {
      query = query.is("project_id", null);
    } else if (options?.projectId) {
      query = query.eq("project_id", options.projectId);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as DynamicPage[];
  }

  async getPageBySlug(
    projectId: string | null,
    slug: string,
    options?: { publishedOnly?: boolean }
  ): Promise<DynamicPage | null> {
    let query = this.client.from("dynamic_pages").select("*").eq("slug", slug);
    if (projectId === null) {
      query = query.is("project_id", null);
    } else {
      query = query.eq("project_id", projectId);
    }
    if (options?.publishedOnly) {
      query = query.eq("is_published", true);
    }
    const { data } = await query.maybeSingle();
    return (data as DynamicPage | null) ?? null;
  }

  async getPageById(id: string): Promise<DynamicPage | null> {
    const { data } = await this.client
      .from("dynamic_pages")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as DynamicPage | null) ?? null;
  }

  async upsertPage(
    input: Partial<DynamicPage> & { slug: string; title: string }
  ): Promise<DynamicPage> {
    const projectId = input.project_id ?? null;
    const existing = input.id
      ? await this.getPageById(input.id)
      : await this.getPageBySlug(projectId, input.slug);

    if (existing) {
      const { data, error } = await this.client
        .from("dynamic_pages")
        .update({ ...input, project_id: projectId, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as DynamicPage;
    }

    const { data, error } = await this.client
      .from("dynamic_pages")
      .insert({ ...input, project_id: projectId, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as DynamicPage;
  }

  async deletePage(id: string): Promise<boolean> {
    const { error } = await this.client.from("dynamic_pages").delete().eq("id", id);
    return !error;
  }

  async recordEvent(
    input: Omit<ActivityEvent, "id" | "created_at"> & { created_at?: string }
  ): Promise<ActivityEvent> {
    const { data, error } = await this.client
      .from("activity_events")
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ActivityEvent;
  }

  async listEvents(options?: {
    projectId?: string;
    eventTypes?: EventType[];
    sessionHash?: string;
    limit?: number;
    onlyErrors?: boolean;
  }): Promise<ActivityEvent[]> {
    let query = this.client
      .from("activity_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(options?.limit ?? 150);

    if (options?.projectId) query = query.eq("project_id", options.projectId);
    if (options?.sessionHash) query = query.eq("session_hash", options.sessionHash);
    if (options?.eventTypes && options.eventTypes.length > 0) {
      query = query.in("event_type", options.eventTypes);
    }
    if (options?.onlyErrors) {
      query = query.in("event_type", ["app_crash", "web_error"]);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as ActivityEvent[];
  }

  async markErrorResolved(
    eventId: string,
    resolved: boolean
  ): Promise<ActivityEvent | null> {
    const { data, error } = await this.client
      .from("activity_events")
      .update({ error_resolved: resolved })
      .eq("id", eventId)
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as ActivityEvent | null) ?? null;
  }

  async createSubmission(
    input: Omit<InboxSubmission, "id" | "status" | "created_at">
  ): Promise<InboxSubmission> {
    const { data, error } = await this.client
      .from("inbox_submissions")
      .insert({ ...input, status: "open" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as InboxSubmission;
  }

  async listSubmissions(options?: {
    projectId?: string;
    status?: SubmissionStatus;
  }): Promise<InboxSubmission[]> {
    let query = this.client
      .from("inbox_submissions")
      .select("*")
      .order("created_at", { ascending: false });
    if (options?.projectId) query = query.eq("project_id", options.projectId);
    if (options?.status) query = query.eq("status", options.status);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as InboxSubmission[];
  }

  async updateSubmissionStatus(
    id: string,
    status: SubmissionStatus
  ): Promise<InboxSubmission | null> {
    const { data, error } = await this.client
      .from("inbox_submissions")
      .update({ status })
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as InboxSubmission | null) ?? null;
  }

  async recordSeoPing(
    input: Omit<SeoPingLog, "id" | "created_at">
  ): Promise<SeoPingLog> {
    const { data, error } = await this.client
      .from("seo_ping_logs")
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as SeoPingLog;
  }

  async listSeoPings(limit = 30): Promise<SeoPingLog[]> {
    const { data, error } = await this.client
      .from("seo_ping_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as SeoPingLog[];
  }

  async recordProjectLog(
    input: Omit<ProjectLog, "id" | "created_at"> & { created_at?: string }
  ): Promise<ProjectLog> {
    const { data, error } = await this.client
      .from("project_logs")
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ProjectLog;
  }

  async listProjectLogs(options?: {
    projectId?: string;
    level?: ProjectLogLevel;
    limit?: number;
  }): Promise<ProjectLog[]> {
    let query = this.client
      .from("project_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(options?.limit ?? 150);
    if (options?.projectId) query = query.eq("project_id", options.projectId);
    if (options?.level) query = query.eq("level", options.level);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as ProjectLog[];
  }

  async listAiAccounts(): Promise<AiAccount[]> {
    const { data, error } = await this.client
      .from("ai_accounts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ...(row as AiAccount),
      monthly_cost_usd: Number(row.monthly_cost_usd ?? 0),
      token_limit_monthly: Number(row.token_limit_monthly ?? 0),
      budget_limit_usd: Number(row.budget_limit_usd ?? 0),
      tokens_used_offset: Number(row.tokens_used_offset ?? 0),
    }));
  }

  async getAiAccountById(id: string): Promise<AiAccount | null> {
    const { data, error } = await this.client
      .from("ai_accounts")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
      ...(data as AiAccount),
      monthly_cost_usd: Number(data.monthly_cost_usd ?? 0),
      token_limit_monthly: Number(data.token_limit_monthly ?? 0),
      budget_limit_usd: Number(data.budget_limit_usd ?? 0),
      tokens_used_offset: Number(data.tokens_used_offset ?? 0),
    };
  }

  async upsertAiAccount(
    input: Partial<AiAccount> & { provider: AiProvider; account_label: string }
  ): Promise<AiAccount> {
    const now = new Date().toISOString();
    if (input.id) {
      const { data, error } = await this.client
        .from("ai_accounts")
        .update({ ...input, updated_at: now })
        .eq("id", input.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return {
        ...(data as AiAccount),
        monthly_cost_usd: Number(data.monthly_cost_usd ?? 0),
        token_limit_monthly: Number(data.token_limit_monthly ?? 0),
        budget_limit_usd: Number(data.budget_limit_usd ?? 0),
        tokens_used_offset: Number(data.tokens_used_offset ?? 0),
      };
    }

    const { data, error } = await this.client
      .from("ai_accounts")
      .insert({ ...input, updated_at: now })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      ...(data as AiAccount),
      monthly_cost_usd: Number(data.monthly_cost_usd ?? 0),
      token_limit_monthly: Number(data.token_limit_monthly ?? 0),
      budget_limit_usd: Number(data.budget_limit_usd ?? 0),
      tokens_used_offset: Number(data.tokens_used_offset ?? 0),
    };
  }

  async deleteAiAccount(id: string): Promise<boolean> {
    const { error } = await this.client.from("ai_accounts").delete().eq("id", id);
    return !error;
  }

  async recordAiUsage(
    input: Omit<AiUsageLog, "id" | "created_at"> & { created_at?: string }
  ): Promise<AiUsageLog> {
    const { data, error } = await this.client
      .from("ai_usage_logs")
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      ...(data as AiUsageLog),
      input_tokens: Number(data.input_tokens ?? 0),
      output_tokens: Number(data.output_tokens ?? 0),
      total_tokens: Number(data.total_tokens ?? 0),
      cost_usd: Number(data.cost_usd ?? 0),
    };
  }

  async listAiUsage(options?: {
    accountId?: string;
    projectId?: string;
    limit?: number;
  }): Promise<AiUsageLog[]> {
    let query = this.client
      .from("ai_usage_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(options?.limit ?? 300);
    if (options?.accountId) query = query.eq("account_id", options.accountId);
    if (options?.projectId) query = query.eq("project_id", options.projectId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ...(row as AiUsageLog),
      input_tokens: Number(row.input_tokens ?? 0),
      output_tokens: Number(row.output_tokens ?? 0),
      total_tokens: Number(row.total_tokens ?? 0),
      cost_usd: Number(row.cost_usd ?? 0),
    }));
  }

  async deleteAiUsage(id: string): Promise<boolean> {
    const { error } = await this.client.from("ai_usage_logs").delete().eq("id", id);
    return !error;
  }
}
