-- Dev Studio Hub — Migration 0003: Project Microsite Links, Live Project Logs & AI Subscription/Token Analytics

-- 1. Project microsite custom links & health check URL
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS custom_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS health_check_url TEXT NOT NULL DEFAULT '';

-- 2. Structured Project Live Logs (streamed via POST /api/v1/projects/[slug]/logs)
CREATE TABLE IF NOT EXISTS project_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  level TEXT NOT NULL DEFAULT 'info' CHECK (level IN ('debug', 'info', 'warn', 'error', 'fatal')),
  source TEXT NOT NULL DEFAULT 'app',
  message TEXT NOT NULL,
  actor_label TEXT NOT NULL DEFAULT '',
  request_path TEXT NOT NULL DEFAULT '',
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_logs_project_created
  ON project_logs (project_id, created_at DESC);

-- 3. AI Subscriptions & API Accounts
CREATE TABLE IF NOT EXISTS ai_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  account_label TEXT NOT NULL,
  plan_name TEXT NOT NULL DEFAULT '',
  account_email TEXT NOT NULL DEFAULT '',
  billing_cycle TEXT NOT NULL DEFAULT 'monthly'
    CHECK (billing_cycle IN ('monthly', 'yearly', 'payg', 'free')),
  monthly_cost_usd NUMERIC(10, 2) NOT NULL DEFAULT 0,
  renewal_day INT,
  token_limit_monthly BIGINT NOT NULL DEFAULT 0,
  budget_limit_usd NUMERIC(10, 2) NOT NULL DEFAULT 0,
  tokens_used_offset BIGINT NOT NULL DEFAULT 0,
  api_key_preview TEXT NOT NULL DEFAULT '',
  api_key_secret TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'limit_reached')),
  notes TEXT NOT NULL DEFAULT '',
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. AI Token & Cost Usage Logs (linked to AI accounts and Dev Studio Hub projects)
CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES ai_accounts(id) ON DELETE SET NULL,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  provider TEXT NOT NULL DEFAULT 'other',
  model_name TEXT NOT NULL DEFAULT '',
  input_tokens BIGINT NOT NULL DEFAULT 0,
  output_tokens BIGINT NOT NULL DEFAULT 0,
  total_tokens BIGINT NOT NULL DEFAULT 0,
  cost_usd NUMERIC(12, 6) NOT NULL DEFAULT 0,
  task_label TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual', 'api', 'provider_sync')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_created ON ai_usage_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_account ON ai_usage_logs (account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_project ON ai_usage_logs (project_id, created_at DESC);

-- 5. Zero-Trust RLS Policies (trusted server only)
ALTER TABLE project_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Trusted server full access project_logs" ON project_logs;
CREATE POLICY "Trusted server full access project_logs" ON project_logs
  FOR ALL USING (public.is_trusted_studio_server()) WITH CHECK (public.is_trusted_studio_server());

DROP POLICY IF EXISTS "Trusted server full access ai_accounts" ON ai_accounts;
CREATE POLICY "Trusted server full access ai_accounts" ON ai_accounts
  FOR ALL USING (public.is_trusted_studio_server()) WITH CHECK (public.is_trusted_studio_server());

DROP POLICY IF EXISTS "Trusted server full access ai_usage_logs" ON ai_usage_logs;
CREATE POLICY "Trusted server full access ai_usage_logs" ON ai_usage_logs
  FOR ALL USING (public.is_trusted_studio_server()) WITH CHECK (public.is_trusted_studio_server());
