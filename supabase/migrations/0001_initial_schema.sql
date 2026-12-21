-- Dev Studio Hub — Supabase Postgres Initial Schema & RLS Policies
-- Generated following supabase-postgres-best-practices

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Site & SEO Settings (Single Row)
CREATE TABLE IF NOT EXISTS site_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'mskus.dev',
  headline TEXT NOT NULL DEFAULT 'Android, macOS ve Web icin odakli yazilim urunleri.',
  subheadline TEXT NOT NULL DEFAULT 'Acik kaynak kodlu araclar, dogrulanabilir APK/DMG dagitimlari ve tek merkezden yonetilen canli urun ekosistemi.',
  bio TEXT DEFAULT '',
  github_username TEXT NOT NULL DEFAULT 'mskus',
  contact_email TEXT NOT NULL DEFAULT 'msafakkus@gmail.com',
  canonical_url TEXT NOT NULL DEFAULT 'http://localhost:3000',
  app_ads_txt TEXT NOT NULL DEFAULT '',
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  google_site_verification TEXT DEFAULT '',
  yandex_verification TEXT DEFAULT '',
  bing_verification TEXT DEFAULT '',
  indexnow_key TEXT NOT NULL DEFAULT 'studiohub8f3a9d2c4e1b7a605d9c2e4f1a',
  indexnow_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Projects (GitHub Synced + Admin Enriched + Remote Control)
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  github_repo_id BIGINT UNIQUE,
  github_full_name TEXT,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  raw_readme TEXT NOT NULL DEFAULT '',
  platform_type TEXT NOT NULL DEFAULT 'web'
    CHECK (platform_type IN ('android', 'macos', 'web', 'cli', 'library')),
  package_id TEXT DEFAULT '',
  primary_language TEXT DEFAULT '',
  topics TEXT[] NOT NULL DEFAULT '{}',
  github_stars INT NOT NULL DEFAULT 0,
  github_forks INT NOT NULL DEFAULT 0,
  github_open_issues INT NOT NULL DEFAULT 0,
  github_default_branch TEXT NOT NULL DEFAULT 'main',
  github_url TEXT DEFAULT '',
  source_zip_url TEXT DEFAULT '',
  play_store_url TEXT DEFAULT '',
  app_store_url TEXT DEFAULT '',
  external_url TEXT DEFAULT '',
  external_admin_url TEXT DEFAULT '',
  cover_image_url TEXT DEFAULT '',
  screenshots JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  application_category TEXT NOT NULL DEFAULT 'UtilitiesApplication',
  api_key_hash TEXT NOT NULL DEFAULT '',
  api_key_preview TEXT NOT NULL DEFAULT '',
  allowed_origins TEXT[] NOT NULL DEFAULT '{}',
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  maintenance_message TEXT NOT NULL DEFAULT 'Planli bakim calismasi suruyor. Lutfen kisa sure sonra tekrar deneyin.',
  force_update BOOLEAN NOT NULL DEFAULT false,
  min_required_version_code INT NOT NULL DEFAULT 1,
  announcement JSONB NOT NULL DEFAULT '{"active": false, "title": "", "body": "", "url": ""}'::jsonb,
  feature_flags JSONB NOT NULL DEFAULT '{}'::jsonb,
  integration_status JSONB NOT NULL DEFAULT '{"connected": false, "last_handshake_at": null, "sdk_platform": "", "sdk_version": "", "last_app_version": "", "capabilities": []}'::jsonb,
  github_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Releases & Downloadable Assets
CREATE TABLE IF NOT EXISTS project_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  github_release_id BIGINT UNIQUE,
  version_name TEXT NOT NULL,
  version_code INT NOT NULL DEFAULT 1,
  channel TEXT NOT NULL DEFAULT 'stable' CHECK (channel IN ('stable', 'beta', 'alpha')),
  release_notes TEXT NOT NULL DEFAULT '',
  is_latest BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS release_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  release_id UUID NOT NULL REFERENCES project_releases(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  file_name TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'other'
    CHECK (platform IN ('android_apk', 'android_aab', 'macos_dmg', 'windows_exe', 'source_zip', 'other')),
  source_type TEXT NOT NULL CHECK (source_type IN ('github_release', 'r2_custom', 'external_url')),
  download_url TEXT NOT NULL,
  r2_object_key TEXT DEFAULT '',
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  sha256_checksum TEXT DEFAULT '',
  min_android_sdk INT,
  download_count BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. No-Code Dynamic Pages & Legal Compliance Documents
CREATE TABLE IF NOT EXISTS dynamic_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  page_type TEXT NOT NULL DEFAULT 'custom'
    CHECK (page_type IN ('privacy_policy', 'terms', 'kvkk', 'account_deletion', 'download_hub', 'changelog', 'docs', 'custom')),
  content_markdown TEXT NOT NULL DEFAULT '',
  interactive_widget TEXT NOT NULL DEFAULT 'none'
    CHECK (interactive_widget IN ('none', 'account_deletion_form', 'feedback_form', 'release_downloads')),
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  noindex BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (project_id, slug)
);

-- 5. Unified Telemetry, Web Analytics, Session Journey & Crash Events
CREATE TABLE IF NOT EXISTS activity_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('web', 'web_sdk', 'android_sdk', 'desktop_sdk', 'admin')),
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'page_view', 'asset_download',
      'session_start', 'session_heartbeat', 'session_end',
      'auth_login', 'auth_logout',
      'custom_event', 'app_crash', 'web_error',
      'admin_login', 'admin_action'
    )
  ),
  event_name TEXT DEFAULT '',
  session_hash TEXT NOT NULL,
  actor_label TEXT DEFAULT '',
  path_or_screen TEXT DEFAULT '',
  app_version TEXT DEFAULT '',
  os_info TEXT DEFAULT '',
  device_model TEXT DEFAULT '',
  country_code TEXT DEFAULT '',
  referrer TEXT DEFAULT '',
  search_engine TEXT NOT NULL DEFAULT 'none'
    CHECK (search_engine IN ('google', 'yandex', 'bing', 'duckduckgo', 'other', 'none')),
  utm_source TEXT DEFAULT '',
  utm_medium TEXT DEFAULT '',
  utm_campaign TEXT DEFAULT '',
  error_message TEXT DEFAULT '',
  error_stack TEXT DEFAULT '',
  error_resolved BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Inbox Submissions (Feedback, Bug Reports, Play Store Account Deletion)
CREATE TABLE IF NOT EXISTS inbox_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  submission_type TEXT NOT NULL CHECK (submission_type IN ('feedback', 'bug_report', 'account_deletion')),
  contact_email TEXT DEFAULT '',
  account_identifier TEXT DEFAULT '',
  message TEXT NOT NULL,
  app_version TEXT DEFAULT '',
  device_info TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. SEO IndexNow & Ping Logs
CREATE TABLE IF NOT EXISTS seo_ping_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  engine TEXT NOT NULL DEFAULT 'indexnow',
  urls TEXT[] NOT NULL DEFAULT '{}',
  status_code INT NOT NULL DEFAULT 200,
  response_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Performance Indexes (Partial & Composite)
CREATE INDEX IF NOT EXISTS idx_projects_published ON projects (sort_order, github_stars DESC) WHERE is_published = true;
CREATE INDEX IF NOT EXISTS idx_releases_project ON project_releases (project_id, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_assets_release ON release_assets (release_id);
CREATE INDEX IF NOT EXISTS idx_pages_lookup ON dynamic_pages (project_id, slug) WHERE is_published = true;
CREATE INDEX IF NOT EXISTS idx_events_created ON activity_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_session ON activity_events (session_hash, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_events_project_type ON activity_events (project_id, event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_errors_open ON activity_events (created_at DESC)
  WHERE event_type IN ('app_crash', 'web_error') AND error_resolved = false;
CREATE INDEX IF NOT EXISTS idx_inbox_open ON inbox_submissions (created_at DESC) WHERE status = 'open';

-- Atomic download increment helper
CREATE OR REPLACE FUNCTION increment_asset_download(asset_uuid UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE release_assets SET download_count = download_count + 1 WHERE id = asset_uuid;
$$;

-- Row Level Security (RLS)
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE release_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE dynamic_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbox_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_ping_logs ENABLE ROW LEVEL SECURITY;

-- Public read access (Published content only; sensitive api_key_hash excluded in app queries)
CREATE POLICY "Public read site_settings" ON site_settings FOR SELECT USING (true);
CREATE POLICY "Public read published projects" ON projects FOR SELECT USING (is_published = true);
CREATE POLICY "Public read published releases" ON project_releases FOR SELECT
  USING (EXISTS (SELECT 1 FROM projects p WHERE p.id = project_releases.project_id AND p.is_published = true));
CREATE POLICY "Public read published assets" ON release_assets FOR SELECT
  USING (EXISTS (SELECT 1 FROM projects p WHERE p.id = release_assets.project_id AND p.is_published = true));
CREATE POLICY "Public read published pages" ON dynamic_pages FOR SELECT
  USING (is_published = true AND (project_id IS NULL OR EXISTS (SELECT 1 FROM projects p WHERE p.id = dynamic_pages.project_id AND p.is_published = true)));

-- Public insert for inbox submissions
CREATE POLICY "Public insert inbox_submissions" ON inbox_submissions FOR INSERT WITH CHECK (true);

-- Note: Admin operations & telemetry API routes use SUPABASE_SERVICE_ROLE_KEY on the Next.js server
-- after verifying single-owner GitHub OAuth / signed Admin session or X-Project-Key.
