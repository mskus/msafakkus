import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { verifyGitHubWebhookSignature } from "@/lib/github/sync";
import { classifySearchEngine } from "@/lib/analytics/classify";
import { buildRemoteConfig } from "@/lib/projects/remote-config";
import { LEGAL_TEMPLATES, renderLegalTemplate } from "@/lib/templates/legal";
import type { Project, ProjectRelease, ReleaseAsset } from "@/lib/db/types";

describe("Dev Studio Hub Core Verification", () => {
  it("verifies valid GitHub HMAC-SHA256 webhook signatures and rejects tampered payloads", () => {
    const secret = "whsec_test_secret_123";
    const body = JSON.stringify({ repository: { name: "odak-not" } });
    const sig = `sha256=${crypto
      .createHmac("sha256", secret)
      .update(body, "utf8")
      .digest("hex")}`;

    expect(verifyGitHubWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyGitHubWebhookSignature(`${body} `, sig, secret)).toBe(false);
    expect(verifyGitHubWebhookSignature(body, "sha256=deadbeef", secret)).toBe(
      false
    );
  });

  it("classifies Google, Yandex, and Bing referrers and UTM sources", () => {
    expect(classifySearchEngine("https://www.google.com.tr/search?q=apk")).toBe(
      "google"
    );
    expect(classifySearchEngine("https://yandex.com.tr/search/?text=app")).toBe(
      "yandex"
    );
    expect(classifySearchEngine("https://ya.ru/")).toBe("yandex");
    expect(classifySearchEngine("https://www.bing.com/search?q=studio")).toBe(
      "bing"
    );
    expect(classifySearchEngine("", "yandex")).toBe("yandex");
    expect(classifySearchEngine("")).toBe("none");
  });

  it("computes Remote Config force_update and must_update flags accurately", () => {
    const mockProject: Project = {
      id: "p1",
      slug: "odak-not",
      github_repo_id: null,
      github_full_name: null,
      name: "Odak Not",
      tagline: "",
      description: "",
      raw_readme: "",
      platform_type: "android",
      package_id: "dev.mskus.odaknot",
      primary_language: "Kotlin",
      topics: [],
      github_stars: 10,
      github_forks: 1,
      github_open_issues: 0,
      github_default_branch: "main",
      github_url: "",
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
      is_featured: true,
      sort_order: 1,
      seo_title: "",
      seo_description: "",
      application_category: "UtilitiesApplication",
      api_key_hash: "h",
      api_key_preview: "p",
      allowed_origins: ["*"],
      maintenance_mode: false,
      maintenance_message: "Maintenance",
      force_update: true,
      min_required_version_code: 10,
      announcement: { active: false, title: "", body: "", url: "" },
      feature_flags: { new_editor: true, max_notes: 500 },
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

    const releases: ProjectRelease[] = [
      {
        id: "r1",
        project_id: "p1",
        github_release_id: null,
        version_name: "v1.4.0",
        version_code: 14,
        channel: "stable",
        release_notes: "Fixes",
        is_latest: true,
        published_at: new Date().toISOString(),
      },
    ];

    const assets: ReleaseAsset[] = [
      {
        id: "a1",
        release_id: "r1",
        project_id: "p1",
        label: "APK",
        file_name: "app.apk",
        platform: "android_apk",
        source_type: "r2_custom",
        download_url: "https://cdn.example.com/app.apk",
        r2_object_key: "",
        file_size_bytes: 1024,
        sha256_checksum: "abc123",
        min_android_sdk: 26,
        download_count: 0,
        created_at: new Date().toISOString(),
      },
    ];

    const outdated = buildRemoteConfig({
      project: mockProject,
      releases,
      assets,
      clientVersionCode: 8,
      baseUrl: "https://mskus.dev",
    });

    expect(outdated.version.update_available).toBe(true);
    expect(outdated.version.must_update).toBe(true);
    expect(outdated.version.download_url).toBe("https://mskus.dev/d/a1");
    expect(outdated.feature_flags.new_editor).toBe(true);

    const compliant = buildRemoteConfig({
      project: mockProject,
      releases,
      assets,
      clientVersionCode: 12,
      baseUrl: "https://mskus.dev",
    });

    expect(compliant.version.update_available).toBe(true);
    expect(compliant.version.must_update).toBe(false);
  });

  it("interpolates Play Store legal templates without leftover placeholders", () => {
    const privacyTpl = LEGAL_TEMPLATES.find((t) => t.id === "play_privacy")!;
    const out = renderLegalTemplate(privacyTpl.content, {
      projectName: "Odak Not",
      packageId: "dev.mskus.odaknot",
      contactEmail: "msafakkus@gmail.com",
      today: "14 Aralik 2026",
    });

    expect(out).toContain("Odak Not");
    expect(out).toContain("dev.mskus.odaknot");
    expect(out).toContain("msafakkus@gmail.com");
    expect(out).not.toContain("{{");
  });
});
