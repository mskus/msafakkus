-- Add integration_status tracking to existing projects table
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS integration_status JSONB NOT NULL
  DEFAULT '{"connected": false, "last_handshake_at": null, "sdk_platform": "", "sdk_version": "", "last_app_version": "", "capabilities": []}'::jsonb;
