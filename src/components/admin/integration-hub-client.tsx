"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  KeyRound,
  Loader2,
  Plus,
  Radio,
  Sparkles,
} from "lucide-react";
import type { DynamicPage, PlatformType, Project } from "@/lib/db/types";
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
  initialProjects: Project[];
  initialPages: DynamicPage[];
  baseUrl: string;
}

type MainViewTab = "prompts" | "markdown" | "sdks";
type SdkLang = "kotlin" | "flutter" | "swift" | "web" | "ts" | "cicd" | "curl";

export function IntegrationHubClient({
  initialProjects,
  initialPages,
  baseUrl,
}: Props) {
  const [projects, setProjects] = useState(initialProjects);
  const [pages, setPages] = useState(initialPages);
  const [selectedId, setSelectedId] = useState<string>(initialProjects[0]?.id || "");
  const [rawKeysByProject, setRawKeysByProject] = useState<Record<string, string>>({});

  // Quick setup form state
  const [showQuickSetup, setShowQuickSetup] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newPlatform, setNewPlatform] = useState<PlatformType>("android");
  const [newPackageId, setNewPackageId] = useState("");
  const [newTagline, setNewTagline] = useState("");
  const [createLegalPages, setCreateLegalPages] = useState(true);
  const [creating, setCreating] = useState(false);

  // Viewer tabs
  const [mainTab, setMainTab] = useState<MainViewTab>("prompts");
  const [sdkLang, setSdkLang] = useState<SdkLang>("kotlin");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) ?? projects[0] ?? null,
    [projects, selectedId]
  );

  const projectPages = useMemo(() => {
    if (!selectedProject) return [];
    return pages.filter((pg) => pg.project_id === selectedProject.id);
  }, [pages, selectedProject]);

  const effectiveOrigin =
    typeof window !== "undefined" ? window.location.origin : baseUrl;

  const activeApiKey = selectedProject
    ? rawKeysByProject[selectedProject.id] ||
      `<YENI_KEY_URETIN_${selectedProject.api_key_preview || "KEY"}>`
    : "<X_PROJECT_KEY>";

  const promptCards = useMemo(() => {
    if (!selectedProject) return [];
    return buildAiPromptCards({
      project: selectedProject,
      baseUrl: effectiveOrigin,
      apiKey: activeApiKey,
      pages: projectPages,
    });
  }, [selectedProject, effectiveOrigin, activeApiKey, projectPages]);

  const markdownBlueprint = useMemo(() => {
    if (!selectedProject) return "";
    return buildProjectIntegrationMarkdown({
      project: selectedProject,
      baseUrl: effectiveOrigin,
      apiKey: activeApiKey,
      pages: projectPages,
    });
  }, [selectedProject, effectiveOrigin, activeApiKey, projectPages]);

  const sdkSnippets = useMemo(() => {
    if (!selectedProject) {
      return {
        kotlin: "",
        flutter: "",
        swift: "",
        web: "",
        ts: "",
        cicd: "",
        curl: "",
      };
    }
    const input = {
      baseUrl: effectiveOrigin,
      slug: selectedProject.slug,
      apiKeyPlaceholder: activeApiKey,
    };
    return {
      kotlin: generateAndroidKotlinSdk(input),
      flutter: generateFlutterDartSdk(input),
      swift: generateMacosSwiftSdk(input),
      web: generateWebScriptSnippet(input),
      ts: generateTypeScriptClient(input),
      cicd: generateGithubActionsReleaseYaml({
        baseUrl: effectiveOrigin,
        slug: selectedProject.slug,
      }),
      curl: generateCurlCommands(input),
    };
  }, [selectedProject, effectiveOrigin, activeApiKey]);

  async function onQuickSetup(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/projects/quick-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          slug: newSlug,
          platform_type: newPlatform,
          package_id: newPackageId,
          tagline: newTagline,
          create_legal_pages: createLegalPages,
        }),
      });
      const data = (await res.json()) as {
        project?: Project;
        rawApiKey?: string;
        createdPages?: DynamicPage[];
        error?: string;
      };
      if (!res.ok || !data.project) {
        setStatusMsg(data.error || "Hizli kurulum basarisiz.");
        return;
      }

      setProjects((prev) => [data.project!, ...prev]);
      if (data.createdPages && data.createdPages.length > 0) {
        setPages((prev) => [...data.createdPages!, ...prev]);
      }
      if (data.rawApiKey) {
        setRawKeysByProject((prev) => ({
          ...prev,
          [data.project!.id]: data.rawApiKey!,
        }));
      }
      setSelectedId(data.project.id);
      setShowQuickSetup(false);
      setNewName("");
      setNewSlug("");
      setNewPackageId("");
      setNewTagline("");
      setStatusMsg(
        `${data.project.name} olusturuldu, canli API anahtari tum promptlara ve .md dosyasina yerlestirildi.`
      );
    } finally {
      setCreating(false);
    }
  }

  async function onRotateKey() {
    if (!selectedProject) return;
    setBusyAction("rotate");
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/projects/${selectedProject.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rotate_api_key: true }),
      });
      const data = (await res.json()) as { project?: Project; newRawKey?: string };
      if (data.project) {
        setProjects((prev) =>
          prev.map((p) => (p.id === data.project!.id ? data.project! : p))
        );
      }
      if (data.newRawKey) {
        setRawKeysByProject((prev) => ({
          ...prev,
          [selectedProject.id]: data.newRawKey!,
        }));
        setStatusMsg(
          "Yeni canli X-Project-Key uretildi; asagidaki AI promptlari, SDK kodlari ve .md dosyasi otomatik guncellendi."
        );
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function onTestHandshake() {
    if (!selectedProject) return;
    const rawKey = rawKeysByProject[selectedProject.id];
    if (!rawKey) {
      setStatusMsg(
        "Canli handshake testi icin once 'Yeni Key Uret & Kodlara Gom' butonuna basin (mevcut anahtar hashli saklanir)."
      );
      return;
    }
    setBusyAction("handshake");
    setStatusMsg(null);
    try {
      const res = await fetch(
        `/api/v1/projects/${encodeURIComponent(selectedProject.slug)}/handshake`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Project-Key": rawKey,
          },
          body: JSON.stringify({
            sdk_platform: `${selectedProject.platform_type}-test`,
            sdk_version: "1.1.0",
            app_version: "1.0.0",
            version_code: 1,
            package_id: selectedProject.package_id,
            capabilities: ["telemetry", "crash_reporting", "remote_config"],
          }),
        }
      );
      if (res.ok) {
        const now = new Date().toISOString();
        setProjects((prev) =>
          prev.map((p) =>
            p.id === selectedProject.id
              ? {
                  ...p,
                  integration_status: {
                    connected: true,
                    last_handshake_at: now,
                    sdk_platform: `${selectedProject.platform_type}-test`,
                    sdk_version: "1.1.0",
                    last_app_version: "1.0.0",
                    capabilities: ["telemetry", "crash_reporting", "remote_config"],
                  },
                }
              : p
          )
        );
        setStatusMsg(
          `${selectedProject.name} icin Handshake HTTP 200 alindi; baglanti aktiflestirildi.`
        );
      } else {
        setStatusMsg("Handshake dogrulanamadi.");
      }
    } finally {
      setBusyAction(null);
    }
  }

  function onDownloadMarkdown() {
    if (!selectedProject || !markdownBlueprint) return;
    const blob = new Blob([markdownBlueprint], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `STUDIO_HUB_${selectedProject.slug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            HIZLI ENTEGRASYON &amp; AI AGENT MERKEZI
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Projeleri 60 Saniyede Sisteme Bagla
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Her projeniz icin hazir <code className="font-mono">.md</code> rehberi, kopyalanabilir AI ajani promptlari ve coklu platform SDK&apos;lari.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/v1/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <span>OpenAPI 3.1</span>
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={() => setShowQuickSetup((v) => !v)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>1-Tik Yeni Proje &amp; .md Olustur</span>
          </button>
        </div>
      </div>

      {/* 3-Step Workflow Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            step: "01",
            title: "Proje Sec veya Hizli Olustur",
            desc: "Mevcut GitHub projenizi secin veya 1-Tik Kurulum ile sozlesmeleriyle birlikte olusturun.",
          },
          {
            step: "02",
            title: ".md Indir veya AI Prompt Kopyala",
            desc: "Canli X-Project-Key uretin; STUDIO_HUB_<slug>.md dosyasina ve AI promptlarina otomatik gomulur.",
          },
          {
            step: "03",
            title: "Diger Projende Calistir & Handshake",
            desc: "Promptu Antigravity / Cursor'a verin; uygulama acildiginda burada yesil bagli durumuna gecer.",
          },
        ].map((item) => (
          <div key={item.step} className="craft-card rounded-xl p-4">
            <div className="font-mono text-[11px] text-[var(--status-ok)]">
              ADIM {item.step}
            </div>
            <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
              {item.title}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              {item.desc}
            </p>
          </div>
        ))}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs text-[var(--text-primary)]">
          {statusMsg}
        </div>
      )}

      {/* 1-Click Quick Setup Modal/Card */}
      {showQuickSetup && (
        <form onSubmit={onQuickSetup} className="craft-card space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              1-Tik Proje Baglama &amp; Play Store Paketi Olusturucu
            </h2>
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Proje + Key + Sozlesmeler + .md
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Proje Adi *
              </label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="orn. Hizli Tarayici Android"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                URL Slug (Opsiyonel)
              </label>
              <input
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="otomatik-uretilir"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Platform
              </label>
              <select
                value={newPlatform}
                onChange={(e) => setNewPlatform(e.target.value as PlatformType)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="android">Android (Kotlin / Compose)</option>
                <option value="macos">macOS (Swift / Native)</option>
                <option value="web">Web / Next.js / React</option>
                <option value="cli">CLI Araci</option>
                <option value="library">Kutuphane / SDK</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Paket / Bundle ID (orn. dev.mskus.uygulama)
              </label>
              <input
                value={newPackageId}
                onChange={(e) => setNewPackageId(e.target.value)}
                placeholder="dev.mskus.app"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Kisa Aciklama
            </label>
            <input
              value={newTagline}
              onChange={(e) => setNewTagline(e.target.value)}
              placeholder="Projenin tek cumlelik ozeti"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={createLegalPages}
              onChange={(e) => setCreateLegalPages(e.target.checked)}
            />
            <span>
              Gizlilik Politikasi, Kullanim Sartlari ve Play Store Hesap Silme sayfalarini otomatik olustur
            </span>
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowQuickSetup(false)}
              className="h-9 rounded-lg border border-[var(--border-subtle)] px-4 text-xs cursor-pointer"
            >
              Vazgec
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
            >
              {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Olustur ve Entegrasyon Paketini Hazirla</span>
            </button>
          </div>
        </form>
      )}

      {/* Project Selector & Live Connection Status */}
      {selectedProject && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Project List */}
          <div className="space-y-2.5 lg:col-span-4">
            <div className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
              Entegre Edilecek Proje ({projects.length})
            </div>
            {projects.map((p) => {
              const active = p.id === selectedProject.id;
              const connected = p.integration_status?.connected;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`craft-card w-full rounded-xl p-3.5 text-left transition cursor-pointer ${
                    active
                      ? "border-[var(--border-strong)] bg-[var(--bg-elevated)]"
                      : "hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {p.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          connected ? "bg-[var(--status-ok)]" : "bg-[var(--status-warn)]"
                        }`}
                      />
                      <span
                        className={
                          connected ? "text-[var(--status-ok)]" : "text-[var(--text-muted)]"
                        }
                      >
                        {connected ? "BAGLI" : "BEKLIYOR"}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                    {p.platform_type.toUpperCase()} &bull; /{p.slug}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Workspace */}
          <div className="space-y-6 lg:col-span-8">
            {/* Connection Banner & Key Controls */}
            <div className="craft-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {selectedProject.name}
                    </h2>
                    {selectedProject.integration_status?.connected ? (
                      <span className="inline-flex items-center gap-1 rounded border border-[var(--status-ok)]/40 bg-[var(--status-ok)]/10 px-2 py-0.5 font-mono text-[10px] text-[var(--status-ok)]">
                        <CheckCircle2 className="h-3 w-3" />
                        {selectedProject.integration_status.sdk_platform || "Bagli"}
                      </span>
                    ) : (
                      <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        Handshake Bekleniyor
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 font-mono text-xs text-[var(--text-muted)]">
                    Key: <span className="text-[var(--text-primary)]">{activeApiKey}</span>
                  </div>
                  {selectedProject.integration_status?.last_handshake_at && (
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      Son Handshake:{" "}
                      {new Date(
                        selectedProject.integration_status.last_handshake_at
                      ).toLocaleString("tr-TR")}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onRotateKey}
                    disabled={busyAction !== null}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-medium cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Yeni Key Uret &amp; Kodlara Gom</span>
                  </button>

                  <button
                    type="button"
                    onClick={onTestHandshake}
                    disabled={busyAction !== null}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium cursor-pointer"
                  >
                    <Radio className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                    <span>Handshake Test Et</span>
                  </button>

                  <button
                    type="button"
                    onClick={onDownloadMarkdown}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>STUDIO_HUB_{selectedProject.slug}.md Indir</span>
                  </button>
                </div>
              </div>

              {!rawKeysByProject[selectedProject.id] && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                  Guvenlik geregi mevcut anahtarlar veritabaninda yalnizca SHA-256 ozetiyle tutulur. Promptlara ve <code className="font-mono">.md</code> dosyasina gercek anahtari aninda yerlestirmek icin <strong>&quot;Yeni Key Uret &amp; Kodlara Gom&quot;</strong> butonuna basin.
                </div>
              )}
            </div>

            {/* Mode Switcher */}
            <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
              <button
                type="button"
                onClick={() => setMainTab("prompts")}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-medium cursor-pointer ${
                  mainTab === "prompts"
                    ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Hazir AI Ajan Promptlari (5)</span>
              </button>

              <button
                type="button"
                onClick={() => setMainTab("markdown")}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-medium cursor-pointer ${
                  mainTab === "markdown"
                    ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5" />
                <span>STUDIO_HUB_{selectedProject.slug}.md</span>
              </button>

              <button
                type="button"
                onClick={() => setMainTab("sdks")}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-medium cursor-pointer ${
                  mainTab === "sdks"
                    ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>Platform SDK &amp; CI/CD Dosyalari</span>
              </button>
            </div>

            {/* VIEW 1: AI PROMPTS */}
            {mainTab === "prompts" && (
              <div className="space-y-4">
                {promptCards.map((card) => (
                  <div key={card.id} className="craft-card rounded-2xl p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--status-ok)]">
                            {card.badge}
                          </span>
                          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                            {card.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {card.summary}
                        </p>
                      </div>
                      <CopyButton value={card.prompt} label="Promptu Kopyala" />
                    </div>
                    <pre className="mt-3 max-h-56 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                      {card.prompt}
                    </pre>
                  </div>
                ))}
              </div>
            )}

            {/* VIEW 2: FULL MARKDOWN FILE */}
            {mainTab === "markdown" && (
              <div className="craft-card overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
                  <div className="font-mono text-xs text-[var(--text-primary)]">
                    STUDIO_HUB_{selectedProject.slug}.md
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyButton value={markdownBlueprint} label="Markdown Kopyala" />
                    <button
                      type="button"
                      onClick={onDownloadMarkdown}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent-bg)] px-3 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>.md Indir</span>
                    </button>
                  </div>
                </div>
                <pre className="max-h-[580px] overflow-auto bg-[var(--bg-canvas)] p-5 font-mono text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                  {markdownBlueprint}
                </pre>
              </div>
            )}

            {/* VIEW 3: MULTI-PLATFORM SDKs */}
            {mainTab === "sdks" && (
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
                      { id: "curl", label: "cURL" },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSdkLang(item.id as SdkLang)}
                        className={`h-8 rounded-md px-2.5 font-mono text-[11px] cursor-pointer ${
                          sdkLang === item.id
                            ? "bg-[var(--accent-bg)] font-semibold text-[var(--accent-fg)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <CopyButton value={sdkSnippets[sdkLang]} label="Kodu Kopyala" />
                </div>
                <pre className="max-h-[540px] overflow-auto bg-[var(--bg-canvas)] p-5 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                  <code>{sdkSnippets[sdkLang]}</code>
                </pre>
              </div>
            )}

            <div className="flex justify-end">
              <Link
                href={`/admin/projects/${selectedProject.id}`}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span>{selectedProject.name} Tam Proje Editorune Git &rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
