export type PlatformType = "android" | "macos" | "web" | "cli" | "library";
export type AssetPlatform =
  | "android_apk"
  | "android_aab"
  | "macos_dmg"
  | "windows_exe"
  | "source_zip"
  | "other";
export type AssetSourceType = "github_release" | "r2_custom" | "external_url";
export type PageType =
  | "privacy_policy"
  | "terms"
  | "kvkk"
  | "account_deletion"
  | "download_hub"
  | "changelog"
  | "docs"
  | "custom";
export type InteractiveWidget =
  | "none"
  | "account_deletion_form"
  | "feedback_form"
  | "release_downloads";
export type EventSource = "web" | "web_sdk" | "android_sdk" | "desktop_sdk" | "admin";
export type EventType =
  | "page_view"
  | "asset_download"
  | "session_start"
  | "session_heartbeat"
  | "session_end"
  | "auth_login"
  | "auth_logout"
  | "custom_event"
  | "app_crash"
  | "web_error"
  | "admin_login"
  | "admin_action";
export type SearchEngine = "google" | "yandex" | "bing" | "duckduckgo" | "other" | "none";
export type SubmissionType = "feedback" | "bug_report" | "account_deletion";
export type SubmissionStatus = "open" | "in_progress" | "resolved";

export type ProjectLinkCategory =
  | "store"
  | "download"
  | "docs"
  | "legal"
  | "admin"
  | "social"
  | "custom";

export interface ProjectCustomLink {
  id: string;
  label: string;
  url: string;
  category: ProjectLinkCategory;
  description?: string;
  badge?: string;
}

export type ProjectLogLevel = "debug" | "info" | "warn" | "error" | "fatal";

export interface ProjectLog {
  id: string;
  project_id: string;
  level: ProjectLogLevel;
  source: string;
  message: string;
  actor_label: string;
  request_path: string;
  context: Record<string, unknown>;
  created_at: string;
}

export type AiProvider =
  | "openai"
  | "anthropic"
  | "google_gemini"
  | "cursor"
  | "github_copilot"
  | "deepseek"
  | "openrouter"
  | "groq"
  | "xai"
  | "perplexity"
  | "vercel_ai"
  | "other";

export type AiBillingCycle = "monthly" | "yearly" | "payg" | "free";
export type AiAccountStatus = "active" | "paused" | "limit_reached";

export interface AiAccount {
  id: string;
  provider: AiProvider;
  account_label: string;
  plan_name: string;
  account_email: string;
  billing_cycle: AiBillingCycle;
  monthly_cost_usd: number;
  renewal_day: number | null;
  token_limit_monthly: number;
  budget_limit_usd: number;
  tokens_used_offset: number;
  api_key_preview: string;
  api_key_secret: string;
  status: AiAccountStatus;
  notes: string;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiUsageLog {
  id: string;
  account_id: string | null;
  project_id: string | null;
  provider: string;
  model_name: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cost_usd: number;
  task_label: string;
  source: "manual" | "api" | "provider_sync";
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name: string;
  headline: string;
  subheadline: string;
  bio: string;
  github_username: string;
  contact_email: string;
  canonical_url: string;
  app_ads_txt: string;
  social_links: {
    github?: string;
    x?: string;
    linkedin?: string;
    play_store?: string;
    website?: string;
  };
  google_site_verification: string;
  yandex_verification: string;
  bing_verification: string;
  indexnow_key: string;
  indexnow_enabled: boolean;
  updated_at: string;
}

export interface ProjectScreenshot {
  url: string;
  caption: string;
  device: "android" | "macos" | "web";
}

export interface ProjectAnnouncement {
  active: boolean;
  title: string;
  body: string;
  url: string;
}

export type FeatureFlagsMap = Record<string, boolean | string | number>;

export interface ProjectIntegrationStatus {
  connected: boolean;
  last_handshake_at: string | null;
  sdk_platform: string;
  sdk_version: string;
  last_app_version: string;
  capabilities: string[];
}

export interface Project {
  id: string;
  slug: string;
  github_repo_id: number | null;
  github_full_name: string | null;
  name: string;
  tagline: string;
  description: string;
  raw_readme: string;
  platform_type: PlatformType;
  package_id: string;
  primary_language: string;
  topics: string[];
  github_stars: number;
  github_forks: number;
  github_open_issues: number;
  github_default_branch: string;
  github_url: string;
  source_zip_url: string;
  play_store_url: string;
  app_store_url: string;
  external_url: string;
  external_admin_url: string;
  health_check_url: string;
  custom_links: ProjectCustomLink[];
  cover_image_url: string;
  screenshots: ProjectScreenshot[];
  is_published: boolean;
  is_featured: boolean;
  sort_order: number;
  seo_title: string;
  seo_description: string;
  application_category: string;
  api_key_hash: string;
  api_key_preview: string;
  allowed_origins: string[];
  maintenance_mode: boolean;
  maintenance_message: string;
  force_update: boolean;
  min_required_version_code: number;
  announcement: ProjectAnnouncement;
  feature_flags: FeatureFlagsMap;
  integration_status: ProjectIntegrationStatus;
  github_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectRelease {
  id: string;
  project_id: string;
  github_release_id: number | null;
  version_name: string;
  version_code: number;
  channel: "stable" | "beta" | "alpha";
  release_notes: string;
  is_latest: boolean;
  published_at: string;
}

export interface ReleaseAsset {
  id: string;
  release_id: string;
  project_id: string;
  label: string;
  file_name: string;
  platform: AssetPlatform;
  source_type: AssetSourceType;
  download_url: string;
  r2_object_key: string;
  file_size_bytes: number;
  sha256_checksum: string;
  min_android_sdk: number | null;
  download_count: number;
  created_at: string;
}

export interface DynamicPage {
  id: string;
  project_id: string | null;
  slug: string;
  title: string;
  page_type: PageType;
  content_markdown: string;
  interactive_widget: InteractiveWidget;
  seo_title: string;
  seo_description: string;
  noindex: boolean;
  is_published: boolean;
  updated_at: string;
}

export interface ActivityEvent {
  id: string;
  project_id: string | null;
  source: EventSource;
  event_type: EventType;
  event_name: string;
  session_hash: string;
  actor_label: string;
  path_or_screen: string;
  app_version: string;
  os_info: string;
  device_model: string;
  country_code: string;
  referrer: string;
  search_engine: SearchEngine;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  error_message: string;
  error_stack: string;
  error_resolved: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface InboxSubmission {
  id: string;
  project_id: string | null;
  submission_type: SubmissionType;
  contact_email: string;
  account_identifier: string;
  message: string;
  app_version: string;
  device_info: string;
  status: SubmissionStatus;
  created_at: string;
}

export interface SeoPingLog {
  id: string;
  engine: string;
  urls: string[];
  status_code: number;
  response_summary: string;
  created_at: string;
}

export interface ProjectWithDetails {
  project: Project;
  releases: Array<{
    release: ProjectRelease;
    assets: ReleaseAsset[];
  }>;
  pages: DynamicPage[];
}

export interface StudioDatabase {
  mode: "supabase" | "local";
  getSiteSettings(): Promise<SiteSettings>;
  updateSiteSettings(patch: Partial<SiteSettings>): Promise<SiteSettings>;

  listProjects(options?: { publishedOnly?: boolean }): Promise<Project[]>;
  getProjectBySlug(slug: string, options?: { publishedOnly?: boolean }): Promise<Project | null>;
  getProjectById(id: string): Promise<Project | null>;
  getProjectByGithubId(repoId: number): Promise<Project | null>;
  upsertProject(input: Partial<Project> & { slug: string; name: string }): Promise<Project>;
  updateProject(id: string, patch: Partial<Project>): Promise<Project | null>;
  deleteProject(id: string): Promise<boolean>;

  listReleasesByProject(projectId: string): Promise<ProjectRelease[]>;
  upsertRelease(input: Partial<ProjectRelease> & { project_id: string; version_name: string }): Promise<ProjectRelease>;

  listAssetsByProject(projectId: string): Promise<ReleaseAsset[]>;
  listAllAssets(): Promise<ReleaseAsset[]>;
  getAssetById(assetId: string): Promise<ReleaseAsset | null>;
  upsertAsset(
    input: Partial<ReleaseAsset> & {
      release_id: string;
      project_id: string;
      label: string;
      file_name: string;
      download_url: string;
    }
  ): Promise<ReleaseAsset>;
  deleteAsset(assetId: string): Promise<boolean>;
  incrementAssetDownload(assetId: string): Promise<void>;

  listPages(options?: { projectId?: string | null; publishedOnly?: boolean }): Promise<DynamicPage[]>;
  getPageBySlug(projectId: string | null, slug: string, options?: { publishedOnly?: boolean }): Promise<DynamicPage | null>;
  getPageById(id: string): Promise<DynamicPage | null>;
  upsertPage(input: Partial<DynamicPage> & { slug: string; title: string }): Promise<DynamicPage>;
  deletePage(id: string): Promise<boolean>;

  recordEvent(input: Omit<ActivityEvent, "id" | "created_at"> & { created_at?: string }): Promise<ActivityEvent>;
  listEvents(options?: {
    projectId?: string;
    eventTypes?: EventType[];
    sessionHash?: string;
    limit?: number;
    onlyErrors?: boolean;
  }): Promise<ActivityEvent[]>;
  markErrorResolved(eventId: string, resolved: boolean): Promise<ActivityEvent | null>;

  createSubmission(input: Omit<InboxSubmission, "id" | "status" | "created_at">): Promise<InboxSubmission>;
  listSubmissions(options?: { projectId?: string; status?: SubmissionStatus }): Promise<InboxSubmission[]>;
  updateSubmissionStatus(id: string, status: SubmissionStatus): Promise<InboxSubmission | null>;

  recordSeoPing(input: Omit<SeoPingLog, "id" | "created_at">): Promise<SeoPingLog>;
  listSeoPings(limit?: number): Promise<SeoPingLog[]>;

  recordProjectLog(input: Omit<ProjectLog, "id" | "created_at"> & { created_at?: string }): Promise<ProjectLog>;
  listProjectLogs(options?: {
    projectId?: string;
    level?: ProjectLogLevel;
    limit?: number;
  }): Promise<ProjectLog[]>;

  listAiAccounts(): Promise<AiAccount[]>;
  getAiAccountById(id: string): Promise<AiAccount | null>;
  upsertAiAccount(input: Partial<AiAccount> & { provider: AiProvider; account_label: string }): Promise<AiAccount>;
  deleteAiAccount(id: string): Promise<boolean>;

  recordAiUsage(input: Omit<AiUsageLog, "id" | "created_at"> & { created_at?: string }): Promise<AiUsageLog>;
  listAiUsage(options?: {
    accountId?: string;
    projectId?: string;
    limit?: number;
  }): Promise<AiUsageLog[]>;
  deleteAiUsage(id: string): Promise<boolean>;
}
