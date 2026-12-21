"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Code2,
  Download,
  ExternalLink,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  Radio,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  AssetPlatform,
  DynamicPage,
  PlatformType,
  Project,
  ProjectCustomLink,
  ProjectLinkCategory,
  ProjectRelease,
  ReleaseAsset,
} from "@/lib/db/types";
import { ProjectLiveLogsPanel } from "@/components/admin/project-live-logs-panel";
import {
  generateAndroidKotlinSdk,
  generateCurlCommands,
  generateFlutterDartSdk,
  generateGithubActionsReleaseYaml,
  generateMacosSwiftSdk,
  generateTypeScriptClient,
  generateWebScriptSnippet,
} from "@/lib/sdk/generators";
import {
  buildAiPromptCards,
  buildProjectIntegrationMarkdown,
} from "@/lib/sdk/prompts";
import { CopyButton } from "@/components/showcase/copy-button";

interface Props {
  initialProject: Project;
  initialReleases: ProjectRelease[];
  initialAssets: ReleaseAsset[];
  initialPages: DynamicPage[];
  baseUrl: string;
}

type TabKey = "general" | "logs" | "releases" | "remote" | "sdk";

async function sha256HexFromFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function ProjectEditorClient({
  initialProject,
  initialReleases,
  initialAssets,
  initialPages,
  baseUrl,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("general");
  const [project, setProject] = useState(initialProject);
  const [releases, setReleases] = useState(initialReleases);
  const [assets, setAssets] = useState(initialAssets);

  // General form state
  const [name, setName] = useState(project.name);
  const [slug, setSlug] = useState(project.slug);
  const [tagline, setTagline] = useState(project.tagline);
  const [description, setDescription] = useState(project.description);
  const [platformType, setPlatformType] = useState<PlatformType>(project.platform_type);
  const [packageId, setPackageId] = useState(project.package_id);
  const [githubUrl, setGithubUrl] = useState(project.github_url);
  const [playStoreUrl, setPlayStoreUrl] = useState(project.play_store_url);
  const [externalUrl, setExternalUrl] = useState(project.external_url);
  const [externalAdminUrl, setExternalAdminUrl] = useState(project.external_admin_url);
  const [healthCheckUrl, setHealthCheckUrl] = useState(project.health_check_url || "");
  const [customLinks, setCustomLinks] = useState<ProjectCustomLink[]>(
    Array.isArray(project.custom_links) ? project.custom_links : []
  );
  const [generatingLegal, setGeneratingLegal] = useState(false);
  const [seoTitle, setSeoTitle] = useState(project.seo_title);
  const [seoDescription, setSeoDescription] = useState(project.seo_description);
  const [isPublished, setIsPublished] = useState(project.is_published);
  const [isFeatured, setIsFeatured] = useState(project.is_featured);
  const [rawReadme, setRawReadme] = useState(project.raw_readme);

  // Remote control & feature flags
  const [maintenanceMode, setMaintenanceMode] = useState(project.maintenance_mode);
  const [maintenanceMessage, setMaintenanceMessage] = useState(project.maintenance_message);
  const [forceUpdate, setForceUpdate] = useState(project.force_update);
  const [minVersionCode, setMinVersionCode] = useState(project.min_required_version_code);
  const [annActive, setAnnActive] = useState(project.announcement?.active ?? false);
  const [annTitle, setAnnTitle] = useState(project.announcement?.title ?? "");
  const [annBody, setAnnBody] = useState(project.announcement?.body ?? "");
  const [annUrl, setAnnUrl] = useState(project.announcement?.url ?? "");
  const [flags, setFlags] = useState<Array<{ key: string; value: string }>>(() =>
    Object.entries(project.feature_flags || {}).map(([key, value]) => ({
      key,
      value: String(value),
    }))
  );

  // Releases & Upload state
  const [versionName, setVersionName] = useState("v1.5.0");
  const [versionCode, setVersionCode] = useState(15);
  const [channel, setChannel] = useState<"stable" | "beta" | "alpha">("stable");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [assetLabel, setAssetLabel] = useState("Android Universal APK");
  const [assetPlatform, setAssetPlatform] = useState<AssetPlatform>("android_apk");
  const [assetFileName, setAssetFileName] = useState("");
  const [assetUrl, setAssetUrl] = useState("");
  const [assetSize, setAssetSize] = useState(0);
  const [assetSha, setAssetSha] = useState("");
  const [minSdk, setMinSdk] = useState(26);
  const [uploading, setUploading] = useState(false);

  // SDK Wizard state
  const [sdkTab, setSdkTab] = useState<
    "kotlin" | "flutter" | "swift" | "web" | "ts" | "cicd" | "curl"
  >("kotlin");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const apiKeyForSnippets =
    revealedKey || `<YENI_ANAHTAR_URETIN_VEYA_MEVCUT_${project.api_key_preview}>`;

  const effectiveOrigin =
    typeof window !== "undefined" ? window.location.origin : baseUrl;

  const generatedSnippets = useMemo(() => {
    const input = {
      baseUrl: effectiveOrigin,
      slug: project.slug,
      apiKeyPlaceholder: apiKeyForSnippets,
    };
    return {
      kotlin: generateAndroidKotlinSdk(input),
      flutter: generateFlutterDartSdk(input),
      swift: generateMacosSwiftSdk(input),
      web: generateWebScriptSnippet(input),
      ts: generateTypeScriptClient(input),
      cicd: generateGithubActionsReleaseYaml({
        baseUrl: effectiveOrigin,
        slug: project.slug,
      }),
      curl: generateCurlCommands(input),
    };
  }, [effectiveOrigin, project.slug, apiKeyForSnippets]);

  const aiPrompts = useMemo(
    () =>
      buildAiPromptCards({
        project,
        baseUrl: effectiveOrigin,
        apiKey: apiKeyForSnippets,
        pages: initialPages,
      }),
    [project, effectiveOrigin, apiKeyForSnippets, initialPages]
  );

  function downloadMarkdownBlueprint() {
    const md = buildProjectIntegrationMarkdown({
      project,
      baseUrl: effectiveOrigin,
      apiKey: apiKeyForSnippets,
      pages: initialPages,
    });
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `STUDIO_HUB_${project.slug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function saveGeneralOrRemote() {
    setSaving(true);
    setStatusMsg(null);
    const feature_flags: Record<string, boolean | string | number> = {};
    for (const row of flags) {
      const k = row.key.trim();
      if (!k) continue;
      if (row.value === "true") feature_flags[k] = true;
      else if (row.value === "false") feature_flags[k] = false;
      else if (row.value !== "" && !Number.isNaN(Number(row.value))) {
        feature_flags[k] = Number(row.value);
      } else {
        feature_flags[k] = row.value;
      }
    }

    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          tagline,
          description,
          platform_type: platformType,
          package_id: packageId,
          github_url: githubUrl,
          play_store_url: playStoreUrl,
          external_url: externalUrl,
          external_admin_url: externalAdminUrl,
          health_check_url: healthCheckUrl,
          custom_links: customLinks.filter((l) => l.label.trim() && l.url.trim()),
          seo_title: seoTitle,
          seo_description: seoDescription,
          is_published: isPublished,
          is_featured: isFeatured,
          raw_readme: rawReadme,
          maintenance_mode: maintenanceMode,
          maintenance_message: maintenanceMessage,
          force_update: forceUpdate,
          min_required_version_code: Number(minVersionCode) || 1,
          announcement: {
            active: annActive,
            title: annTitle,
            body: annBody,
            url: annUrl,
          },
          feature_flags,
        }),
      });
      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        setStatusMsg(data.error || "Kaydedilemedi.");
      } else {
        setProject(data.project);
        setStatusMsg("Degisiklikler kaydedildi ve canli yayina alindi.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatusMsg(null);
    try {
      const checksum = await sha256HexFromFile(file);
      setAssetFileName(file.name);
      setAssetSize(file.size);
      setAssetSha(checksum);

      const presignRes = await fetch("/api/admin/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectSlug: project.slug,
          fileName: file.name,
          contentType: file.type || "application/octet-stream",
        }),
      });
      const presign = (await presignRes.json()) as {
        mode: string;
        uploadUrl: string;
        publicUrl: string;
        error?: string;
      };
      if (!presignRes.ok) {
        setStatusMsg(presign.error || "Yukleme adresi alinamadi.");
        return;
      }

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });

      if (!putRes.ok) {
        setStatusMsg("Dosya yuklemesi basarisiz.");
        return;
      }

      setAssetUrl(presign.publicUrl);
      setStatusMsg(
        `Dosya (${presign.mode.toUpperCase()}) yuklendi ve SHA-256 hesaplandi.`
      );
    } finally {
      setUploading(false);
    }
  }

  async function onCreateRelease(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}/releases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version_name: versionName,
          version_code: Number(versionCode) || 1,
          channel,
          release_notes: releaseNotes,
          is_latest: true,
          asset: assetUrl
            ? {
                label: assetLabel || assetFileName || versionName,
                file_name: assetFileName || `${project.slug}-${versionName}`,
                platform: assetPlatform,
                source_type: assetUrl.startsWith("/uploads/")
                  ? "r2_custom"
                  : "external_url",
                download_url: assetUrl,
                file_size_bytes: assetSize,
                sha256_checksum: assetSha,
                min_android_sdk:
                  assetPlatform === "android_apk" ? Number(minSdk) : null,
              }
            : undefined,
        }),
      });
      const data = (await res.json()) as {
        release?: ProjectRelease;
        asset?: ReleaseAsset;
        error?: string;
      };
      if (!res.ok || !data.release) {
        setStatusMsg(data.error || "Surum olusturulamadi.");
      } else {
        setReleases((prev) => [
          data.release!,
          ...prev.filter((r) => r.id !== data.release!.id),
        ]);
        if (data.asset) {
          setAssets((prev) => [data.asset!, ...prev]);
        }
        setReleaseNotes("");
        setStatusMsg(`${data.release.version_name} surumu yayinlandi.`);
      }
    } finally {
      setSaving(false);
    }
  }

  async function onDeleteAsset(assetId: string) {
    const res = await fetch(
      `/api/admin/projects/${project.id}/releases?assetId=${encodeURIComponent(assetId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
    }
  }

  async function onRotateKey() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rotate_api_key: true }),
      });
      const data = (await res.json()) as {
        project?: Project;
        newRawKey?: string;
      };
      if (data.project) setProject(data.project);
      if (data.newRawKey) {
        setRevealedKey(data.newRawKey);
        setStatusMsg("Yeni X-Project-Key uretildi ve asagidaki kodlara yerlestirildi.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function onTestSignal(type: "auth_login" | "app_crash") {
    const res = await fetch("/api/admin/test-signal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, eventType: type }),
    });
    if (res.ok) {
      setStatusMsg(
        type === "app_crash"
          ? "Simule edilmis cokme raporu Hata Izleyici'ye gonderildi."
          : "Test giris sinyali Canli Akis'a gonderildi."
      );
    }
  }

  async function onDeleteProject() {
    if (!confirm(`${project.name} projesini silmek istediginize emin misiniz?`)) return;
    const res = await fetch(`/api/admin/projects/${project.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.push("/admin/projects");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/admin/projects"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Tum Projeler</span>
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {project.name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--text-muted)]">
            <span>/{project.slug}</span>
            <span>{initialPages.length} bagli sayfa</span>
            <Link
              href={`/projects/${project.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <span>Mikro-Site</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <Link
              href={`/projects/${project.slug}/links`}
              target="_blank"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <span>Baglantilar Sayfasi</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            {externalAdminUrl && (
              <a
                href={externalAdminUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[var(--status-ok)]/40 bg-[var(--status-ok)]/10 px-2 py-0.5 text-[var(--status-ok)] hover:opacity-80"
              >
                <span>Proje Adminini Ac</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDeleteProject}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs text-[var(--status-danger)] hover:border-[var(--status-danger)]/50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Sil</span>
          </button>
          <button
            type="button"
            onClick={saveGeneralOrRemote}
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-90 cursor-pointer"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs text-[var(--text-primary)]">
          {statusMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {[
          { id: "general", label: "Genel, Mikro-Site & Baglantilar" },
          { id: "logs", label: "Canli Loglar & Girenler/Cikanlar" },
          { id: "releases", label: "Surumler & APK / Dosya" },
          { id: "remote", label: "Uzaktan Kontrol & Flags" },
          { id: "sdk", label: "60sn Takip SDK & AI Prompt" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as TabKey)}
            className={`h-9 rounded-lg border px-3.5 text-xs font-medium transition cursor-pointer ${
              tab === t.id
                ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GENERAL */}
      {tab === "general" && (
        <div className="craft-card space-y-5 rounded-2xl p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Proje Adi</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">URL Slug</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Platform</label>
              <select
                value={platformType}
                onChange={(e) => setPlatformType(e.target.value as PlatformType)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="android">Android</option>
                <option value="macos">macOS</option>
                <option value="web">Web</option>
                <option value="cli">CLI</option>
                <option value="library">Library</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Paket ID (Android)</label>
              <input
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                placeholder="dev.mskus.app"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Kisa Baslik (Tagline)</label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Aciklama</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">GitHub URL</label>
              <input
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Google Play Store URL</label>
              <input
                value={playStoreUrl}
                onChange={(e) => setPlayStoreUrl(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Canli Web URL</label>
              <input
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Harici Admin Panel URL</label>
              <input
                value={externalAdminUrl}
                onChange={(e) => setExternalAdminUrl(e.target.value)}
                placeholder="https://admin.projeniz.com (Admin'den 1-tikla acilir)"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Saglik Kontrolu (Health Ping URL)</label>
              <input
                value={healthCheckUrl}
                onChange={(e) => setHealthCheckUrl(e.target.value)}
                placeholder="https://api.projeniz.com/health"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
              />
            </div>
          </div>

          {/* 1-Click Google Play Legal Bundle + Custom Links */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--status-ok)]" />
                  <span>Google Play Sozlesme Paketi &amp; Mikro-Site Sayfalari</span>
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  Tek tikla bu proje icin Gizlilik Politikasi, Kullanim Sartlari ve Hesap Silme Formu sayfalarini olusturup yayinlayin.
                </p>
              </div>
              <button
                type="button"
                disabled={generatingLegal}
                onClick={async () => {
                  setGeneratingLegal(true);
                  setStatusMsg(null);
                  try {
                    const res = await fetch(`/api/admin/projects/${project.id}/telemetry`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "generate_legal_bundle" }),
                    });
                    const data = (await res.json()) as { createdUrls?: string[]; error?: string };
                    if (res.ok && data.createdUrls) {
                      setStatusMsg(`3 yasal sayfa yayinlandi: ${data.createdUrls.join(", ")}`);
                      router.refresh();
                    } else {
                      setStatusMsg(data.error || "Yasal paket olusturulamadi.");
                    }
                  } finally {
                    setGeneratingLegal(false);
                  }
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] px-3 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
              >
                {generatingLegal ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                <span>1-Tik Google Play 3&apos;lu Sozlesme Olustur</span>
              </button>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Link2 className="h-4 w-4" />
                  <span>Proje Ozel Baglantilari (/projects/{project.slug}/links)</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCustomLinks((prev) => [
                      ...prev,
                      {
                        id: crypto.randomUUID(),
                        label: "",
                        url: "",
                        category: "custom",
                        description: "",
                        badge: "",
                      },
                    ])
                  }
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>Baglanti Ekle</span>
                </button>
              </div>
              {customLinks.map((lnk, idx) => (
                <div key={lnk.id} className="grid gap-2 sm:grid-cols-12">
                  <input
                    value={lnk.label}
                    onChange={(e) =>
                      setCustomLinks((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    placeholder="Baslik (orn. Destek / Dokuman)"
                    className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs sm:col-span-3"
                  />
                  <input
                    value={lnk.url}
                    onChange={(e) =>
                      setCustomLinks((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, url: e.target.value } : item))
                      )
                    }
                    placeholder="https://..."
                    className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 font-mono text-xs sm:col-span-4"
                  />
                  <select
                    value={lnk.category}
                    onChange={(e) =>
                      setCustomLinks((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, category: e.target.value as ProjectLinkCategory } : item
                        )
                      )
                    }
                    className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs sm:col-span-2"
                  >
                    <option value="store">Magaza</option>
                    <option value="download">Indirme</option>
                    <option value="docs">Dokuman</option>
                    <option value="legal">Yasal</option>
                    <option value="social">Sosyal</option>
                    <option value="admin">Admin</option>
                    <option value="custom">Ozel</option>
                  </select>
                  <input
                    value={lnk.badge || ""}
                    onChange={(e) =>
                      setCustomLinks((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, badge: e.target.value } : item))
                      )
                    }
                    placeholder="Rozet"
                    className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomLinks((prev) => prev.filter((_, i) => i !== idx))}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--status-danger)] hover:border-[var(--status-danger)]/50 cursor-pointer sm:col-span-1"
                    aria-label="Baglantiyi sil"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">SEO Basligi (Google/Yandex/Bing)</label>
              <input
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">SEO Aciklamasi</label>
              <input
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <span>Vitrinde Yayinda (is_published)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>Ana Sayfada Cihaz Cercevesiyle One Cikar</span>
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">README / Dokumantasyon (Markdown)</label>
            <textarea
              rows={8}
              value={rawReadme}
              onChange={(e) => setRawReadme(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs"
            />
          </div>
        </div>
      )}

      {/* TAB 1.5: LIVE LOGS & TRAFFIC */}
      {tab === "logs" && (
        <ProjectLiveLogsPanel
          projectId={project.id}
          projectSlug={project.slug}
          healthCheckUrl={healthCheckUrl}
        />
      )}

      {/* TAB 2: RELEASES & ASSETS */}
      {tab === "releases" && (
        <div className="space-y-6">
          <form onSubmit={onCreateRelease} className="craft-card space-y-4 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Yeni Surum ve Indirme Dosyasi Ekle (APK / DMG / ZIP)
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Surum Adi *</label>
                <input
                  required
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                  placeholder="v1.5.0"
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Version Code *</label>
                <input
                  type="number"
                  required
                  value={versionCode}
                  onChange={(e) => setVersionCode(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Kanal</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as "stable" | "beta" | "alpha")}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                >
                  <option value="stable">Stable</option>
                  <option value="beta">Beta</option>
                  <option value="alpha">Alpha</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">
                    Dosya Yukle (Cloudflare R2 veya Yerel Dev Depolama + Otomatik SHA-256)
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    APK, DMG veya ZIP secin; tarayicida SHA-256 hesaplanip yuklenir.
                  </div>
                </div>
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-3.5 text-xs font-semibold text-[var(--accent-fg)]">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  <span>{uploading ? "Yukleniyor..." : "Dosya Sec"}</span>
                  <input type="file" onChange={onFileSelected} className="hidden" />
                </label>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Dosya Etiketi</label>
                <input
                  value={assetLabel}
                  onChange={(e) => setAssetLabel(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Dosya Turu</label>
                <select
                  value={assetPlatform}
                  onChange={(e) => setAssetPlatform(e.target.value as AssetPlatform)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                >
                  <option value="android_apk">Android APK</option>
                  <option value="android_aab">Android AAB</option>
                  <option value="macos_dmg">macOS DMG</option>
                  <option value="windows_exe">Windows EXE</option>
                  <option value="source_zip">Kaynak Kodu ZIP</option>
                  <option value="other">Diger</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Indirme Baglantisi (URL)</label>
                <input
                  value={assetUrl}
                  onChange={(e) => setAssetUrl(e.target.value)}
                  placeholder="Yuklenen dosya URL'si veya GitHub/R2 linki"
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">SHA-256 Checksum</label>
                <input
                  value={assetSha}
                  onChange={(e) => setAssetSha(e.target.value)}
                  placeholder="Otomatik hesaplanir"
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Min Android SDK (Opsiyonel)</label>
                <input
                  type="number"
                  value={minSdk}
                  onChange={(e) => setMinSdk(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Dosya Adi</label>
                <input
                  value={assetFileName}
                  onChange={(e) => setAssetFileName(e.target.value)}
                  placeholder="orn. app-v1.5.0.apk"
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Surum Notlari (Markdown)</label>
              <textarea
                rows={3}
                value={releaseNotes}
                onChange={(e) => setReleaseNotes(e.target.value)}
                placeholder="- Performans iyilestirmeleri..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Surumu Yayinla</span>
            </button>
          </form>

          <div className="craft-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Mevcut Surumler ve Dosyalar ({assets.length})
            </h3>
            <div className="mt-4 space-y-3">
              {assets.map((a) => {
                const rel = releases.find((r) => r.id === a.release_id);
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs"
                  >
                    <div>
                      <div className="font-medium text-[var(--text-primary)]">
                        {a.label} ({rel?.version_name || "-"})
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {a.file_name} &bull; {a.download_count} indirme &bull; Kisa link: /d/{a.id}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/d/${a.id}`}
                        target="_blank"
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 text-xs hover:border-[var(--border-strong)]"
                      >
                        <Download className="h-3 w-3" />
                        <span>Test</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => onDeleteAsset(a.id)}
                        className="inline-flex h-8 items-center rounded-md border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--status-danger)] cursor-pointer"
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: REMOTE CONTROL & FEATURE FLAGS */}
      {tab === "remote" && (
        <div className="craft-card space-y-6 rounded-2xl p-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    Bakim Modu (Maintenance Mode)
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Uygulama acilisinda /config uzerinden bakim ekrani tetikler.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                />
              </label>
              <textarea
                rows={2}
                value={maintenanceMessage}
                onChange={(e) => setMaintenanceMessage(e.target.value)}
                className="mt-3 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs"
              />
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    Zorunlu Surum Guncelleme (Force Update)
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Asagidaki versionCode altindaki kullanicilara guncelleme zorlar.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={forceUpdate}
                  onChange={(e) => setForceUpdate(e.target.checked)}
                />
              </label>
              <div className="mt-3">
                <label className="mb-1 block font-mono text-[11px] text-[var(--text-muted)]">
                  Minimum Gerekli Version Code
                </label>
                <input
                  type="number"
                  value={minVersionCode}
                  onChange={(e) => setMinVersionCode(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          {/* Announcement */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                Uygulama Ici Uzaktan Duyuru
              </span>
              <input
                type="checkbox"
                checked={annActive}
                onChange={(e) => setAnnActive(e.target.checked)}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Duyuru basligi"
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs"
              />
              <input
                value={annUrl}
                onChange={(e) => setAnnUrl(e.target.value)}
                placeholder="Yonlendirme URL (opsiyonel)"
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
              />
            </div>
            <input
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Duyuru metni"
              className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs"
            />
          </div>

          {/* Feature Flags */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Uzaktan Feature Flags
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Uygulamalarinizi yeniden derlemeden ozellik acip kapatin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFlags((prev) => [...prev, { key: "", value: "true" }])}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-3 text-xs cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Flag Ekle</span>
              </button>
            </div>

            {flags.map((row, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  value={row.key}
                  onChange={(e) => {
                    const copy = [...flags];
                    copy[idx] = { ...copy[idx], key: e.target.value };
                    setFlags(copy);
                  }}
                  placeholder="ozellik_adi"
                  className="h-9 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
                />
                <input
                  value={row.value}
                  onChange={(e) => {
                    const copy = [...flags];
                    copy[idx] = { ...copy[idx], value: e.target.value };
                    setFlags(copy);
                  }}
                  placeholder="true / false / deger"
                  className="h-9 w-40 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setFlags((prev) => prev.filter((_, i) => i !== idx))}
                  className="h-9 rounded-lg border border-[var(--border-subtle)] px-3 text-xs text-[var(--status-danger)] cursor-pointer"
                >
                  Sil
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={saveGeneralOrRemote}
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Uzaktan Ayarlari Kaydet</span>
          </button>
        </div>
      )}

      {/* TAB 4: 30-SECOND TRACKING SDK WIZARD */}
      {tab === "sdk" && (
        <div className="space-y-6">
          <div className="craft-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                <KeyRound className="h-3.5 w-3.5" />
                <span>X-PROJECT-KEY</span>
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] ${
                    project.integration_status?.connected
                      ? "border-[var(--status-ok)]/40 bg-[var(--status-ok)]/10 text-[var(--status-ok)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                  }`}
                >
                  {project.integration_status?.connected
                    ? `BAGLI • ${project.integration_status.sdk_platform || "SDK"}`
                    : "HANDSHAKE BEKLENIYOR"}
                </span>
              </div>
              <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                {revealedKey || project.api_key_preview || "Anahtar uretilmedi"}
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Baska bir projenize takip eklemek icin yeni anahtar uretip .md rehberini veya AI promptunu yapistirin.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onRotateKey}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Yeni Key Uret (Rotate)</span>
              </button>
              <button
                type="button"
                onClick={downloadMarkdownBlueprint}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>STUDIO_HUB_{project.slug}.md</span>
              </button>
              <button
                type="button"
                onClick={() => onTestSignal("auth_login")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
              >
                <Radio className="h-3.5 w-3.5" />
                <span>Test Giris Sinyali</span>
              </button>
              <button
                type="button"
                onClick={() => onTestSignal("app_crash")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3.5 text-xs font-medium text-[var(--status-danger)] cursor-pointer"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Test Cokme Simule Et</span>
              </button>
            </div>
          </div>

          <div className="craft-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "kotlin", label: "Android Kotlin" },
                  { id: "flutter", label: "Flutter Dart" },
                  { id: "swift", label: "macOS Swift" },
                  { id: "web", label: "1-Satir Web" },
                  { id: "ts", label: "Next.js / TS" },
                  { id: "cicd", label: "GitHub Actions CI" },
                  { id: "curl", label: "cURL Test" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSdkTab(s.id as typeof sdkTab)}
                    className={`h-8 rounded-md px-3 font-mono text-[11px] transition cursor-pointer ${
                      sdkTab === s.id
                        ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] font-semibold"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <CopyButton value={generatedSnippets[sdkTab]} label="Kodu Kopyala" />
            </div>

            <div className="bg-[var(--bg-canvas)] p-5">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                <Code2 className="h-3.5 w-3.5" />
                <span>Otomatik olarak handshake, giren-cikan oturumlari, cokmeleri ve Feature Flags&apos;i baglar</span>
              </div>
              <pre className="max-h-[460px] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                <code>{generatedSnippets[sdkTab]}</code>
              </pre>
            </div>
          </div>

          {/* Ready-to-Paste AI Prompts for this Project */}
          <div className="craft-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Bu Proje Icin Hazir AI Kodlama Ajani Promptlari
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Antigravity, Cursor veya Claude Code&apos;a yapistirip entegrasyonu otomatik tamamlatin.
                </p>
              </div>
              <Link
                href="/admin/integrate"
                className="font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Tam Entegrasyon Merkezi &rarr;
              </Link>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {aiPrompts.slice(0, 4).map((card) => (
                <div
                  key={card.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-[var(--status-ok)]">
                        {card.badge}
                      </span>
                      <div className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">
                        {card.title}
                      </div>
                    </div>
                    <CopyButton value={card.prompt} label="Kopyala" />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                    {card.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
