import { describe, expect, it } from "vitest";
import { verifyProjectApiKey } from "@/lib/auth/project-key";
import { hashApiKey } from "@/lib/db/seed";
import type { Project } from "@/lib/db/types";
import {
  generateFlutterDartSdk,
  generateGithubActionsReleaseYaml,
  generateMacosSwiftSdk,
} from "@/lib/sdk/generators";
import {
  buildAiPromptCards,
  buildProjectIntegrationMarkdown,
} from "@/lib/sdk/prompts";

const mockAndroidProject: Project = {
  id: "proj-test-1",
  slug: "finans-asistani",
  github_repo_id: null,
  github_full_name: "mskus/finans-asistani",
  name: "Finans Asistani",
  tagline: "Kisisel butce takip uygulamasi",
  description: "Android ve Web senkronlu finans uygulamasi.",
  raw_readme: "",
  platform_type: "android",
  package_id: "dev.mskus.finans",
  primary_language: "Kotlin",
  topics: [],
  github_stars: 12,
  github_forks: 2,
  github_open_issues: 0,
  github_default_branch: "main",
  github_url: "https://github.com/mskus/finans-asistani",
  source_zip_url: "",
  play_store_url: "",
  app_store_url: "",
  external_url: "",
  external_admin_url: "",
  health_check_url: "",
  custom_links: [],
  cover_image_url: "",
  screenshots: [],
  is_published: true,
  is_featured: false,
  sort_order: 1,
  seo_title: "",
  seo_description: "",
  application_category: "FinanceApplication",
  api_key_hash: hashApiKey("pk_live_test_secret_abc"),
  api_key_preview: "pk_live_test..._abc",
  allowed_origins: ["*"],
  maintenance_mode: false,
  maintenance_message: "Bakim",
  force_update: false,
  min_required_version_code: 1,
  announcement: { active: false, title: "", body: "", url: "" },
  feature_flags: {},
  integration_status: {
    connected: false,
    last_handshake_at: null,
    sdk_platform: "",
    sdk_version: "",
    last_app_version: "",
    capabilities: [],
  },
  github_synced_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("Fast Integration Backbone & AI Prompts", () => {
  it("validates X-Project-Key using constant-time SHA-256 verification", () => {
    expect(
      verifyProjectApiKey(mockAndroidProject, "pk_live_test_secret_abc")
    ).toBe(true);
    expect(verifyProjectApiKey(mockAndroidProject, "pk_live_wrong_key")).toBe(
      false
    );
    expect(verifyProjectApiKey(mockAndroidProject, "")).toBe(false);
  });

  it("generates complete project-specific STUDIO_HUB Markdown blueprint and 5 AI prompts", () => {
    const apiKey = "pk_live_test_secret_abc";
    const baseUrl = "https://mskus.dev";

    const md = buildProjectIntegrationMarkdown({
      project: mockAndroidProject,
      baseUrl,
      apiKey,
    });

    expect(md).toContain("Finans Asistani");
    expect(md).toContain("finans-asistani");
    expect(md).toContain("dev.mskus.finans");
    expect(md).toContain(apiKey);
    expect(md).toContain(`${baseUrl}/api/v1/projects/finans-asistani/handshake`);
    expect(md).toContain(`${baseUrl}/api/v1/projects/finans-asistani/releases`);
    expect(md).toContain(`${baseUrl}/projects/finans-asistani/privacy-policy`);
    expect(md).toContain(`${baseUrl}/projects/finans-asistani/delete-account`);
    expect(md).toContain("StudioHubTracker");

    const prompts = buildAiPromptCards({
      project: mockAndroidProject,
      baseUrl,
      apiKey,
    });
    expect(prompts).toHaveLength(5);
    expect(prompts[0].prompt).toContain(apiKey);
    expect(prompts[0].prompt).toContain("integration.md");
  });

  it("generates Swift, Flutter, and GitHub Actions CI/CD integration code cleanly", () => {
    const swift = generateMacosSwiftSdk({
      baseUrl: "https://mskus.dev",
      slug: "keep-widget-mac",
      apiKeyPlaceholder: "pk_live_swift_123",
    });
    expect(swift).toContain("final class StudioHubClient");
    expect(swift).toContain("handshake");

    const dart = generateFlutterDartSdk({
      baseUrl: "https://mskus.dev",
      slug: "mobile-app",
      apiKeyPlaceholder: "pk_live_dart_123",
    });
    expect(dart).toContain("class StudioHubClient");
    expect(dart).toContain("X-Project-Key");

    const yaml = generateGithubActionsReleaseYaml({
      baseUrl: "https://mskus.dev",
      slug: "finans-asistani",
    });
    expect(yaml).toContain("https://mskus.dev/api/v1/projects/finans-asistani/releases");
    expect(yaml).toContain("STUDIO_HUB_KEY");
  });
});
