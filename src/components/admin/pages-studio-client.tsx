"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, FilePlus2, Loader2, Save, Trash2 } from "lucide-react";
import type {
  DynamicPage,
  InteractiveWidget,
  PageType,
  Project,
} from "@/lib/db/types";
import { LEGAL_TEMPLATES, renderLegalTemplate } from "@/lib/templates/legal";
import { MarkdownView } from "@/components/showcase/markdown-view";

export function PagesStudioClient({
  initialPages,
  projects,
  contactEmail,
  baseUrl,
}: {
  initialPages: DynamicPage[];
  projects: Project[];
  contactEmail: string;
  baseUrl: string;
}) {
  const [pages, setPages] = useState(initialPages);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [projectId, setProjectId] = useState<string>(projects[0]?.id || "");
  const [title, setTitle] = useState("Gizlilik Politikasi");
  const [slug, setSlug] = useState("privacy-policy");
  const [pageType, setPageType] = useState<PageType>("privacy_policy");
  const [widget, setWidget] = useState<InteractiveWidget>("none");
  const [content, setContent] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDesc, setSeoDesc] = useState("");
  const [noindex, setNoindex] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const selectedProject = projectId ? projectMap.get(projectId) : null;

  const previewUrl = useMemo(() => {
    const cleanBase = baseUrl.replace(/\/+$/, "");
    return selectedProject
      ? `${cleanBase}/projects/${selectedProject.slug}/${slug || "sayfa"}`
      : `${cleanBase}/${slug || "sayfa"}`;
  }, [baseUrl, selectedProject, slug]);

  function loadPageIntoEditor(pg: DynamicPage) {
    setEditingId(pg.id);
    setProjectId(pg.project_id || "");
    setTitle(pg.title);
    setSlug(pg.slug);
    setPageType(pg.page_type);
    setWidget(pg.interactive_widget);
    setContent(pg.content_markdown);
    setSeoTitle(pg.seo_title);
    setSeoDesc(pg.seo_description);
    setNoindex(pg.noindex);
    setIsPublished(pg.is_published);
    setMsg(null);
  }

  function startNewPage() {
    setEditingId(undefined);
    setTitle("Yeni Sayfa");
    setSlug("yeni-sayfa");
    setPageType("custom");
    setWidget("none");
    setContent("# Yeni Sayfa\n\nIceriginizi buraya yazin.");
    setSeoTitle("");
    setSeoDesc("");
    setNoindex(false);
    setIsPublished(true);
    setMsg(null);
  }

  function applyTemplate(templateId: string) {
    const tpl = LEGAL_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;

    const rendered = renderLegalTemplate(tpl.content, {
      projectName: selectedProject?.name || "Studyo Uygulamasi",
      packageId: selectedProject?.package_id || "dev.mskus.app",
      contactEmail,
    });

    setTitle(tpl.defaultTitle);
    setSlug(tpl.defaultSlug);
    setPageType(tpl.pageType);
    setWidget(tpl.interactiveWidget);
    setContent(rendered);
    setSeoTitle(`${selectedProject ? `${selectedProject.name} — ` : ""}${tpl.defaultTitle}`);
    setSeoDesc(
      `${selectedProject?.name || "Studyo"} resmi ${tpl.defaultTitle.toLowerCase()} sayfasi.`
    );
    setMsg(`"${tpl.label}" sablonu proje bilgileriyle dolduruldu.`);
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          project_id: projectId || null,
          slug,
          title,
          page_type: pageType,
          interactive_widget: widget,
          content_markdown: content,
          seo_title: seoTitle,
          seo_description: seoDesc,
          noindex,
          is_published: isPublished,
        }),
      });
      const data = (await res.json()) as {
        page?: DynamicPage;
        publicUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.page) {
        setMsg(data.error || "Sayfa kaydedilemedi.");
      } else {
        setPages((prev) => {
          const exists = prev.some((p) => p.id === data.page!.id);
          return exists
            ? prev.map((p) => (p.id === data.page!.id ? data.page! : p))
            : [data.page!, ...prev];
        });
        setEditingId(data.page.id);
        setMsg(`Sayfa yayinlandi (${data.publicUrl}) ve IndexNow kuyruguna eklendi.`);
      }
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: string) {
    const res = await fetch(`/api/admin/pages/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPages((prev) => prev.filter((p) => p.id !== id));
      if (editingId === id) startNewPage();
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            KODSUZ SAYFA &amp; PLAY STORE SOZLESME STUDYOSU
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Dinamik Sayfalar ({pages.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={startNewPage}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          <span>Yeni Sayfa Olustur</span>
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs text-[var(--text-primary)]">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Existing pages sidebar */}
        <div className="space-y-2.5 lg:col-span-4">
          <div className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
            Yayinlanan &amp; Taslak Sayfalar
          </div>
          {pages.map((pg) => {
            const parent = pg.project_id ? projectMap.get(pg.project_id) : null;
            const href = parent ? `/projects/${parent.slug}/${pg.slug}` : `/${pg.slug}`;
            return (
              <div
                key={pg.id}
                className={`craft-card rounded-xl p-3.5 ${
                  editingId === pg.id ? "border-[var(--border-strong)] bg-[var(--bg-elevated)]" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => loadPageIntoEditor(pg)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {pg.title}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-muted)]">
                      {parent ? parent.name : "Genel"} &bull; {href}
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    <Link
                      href={href}
                      target="_blank"
                      className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(pg.id)}
                      className="rounded p-1.5 text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Editor + Preview */}
        <div className="space-y-6 lg:col-span-8">
          <form onSubmit={onSave} className="craft-card space-y-5 rounded-2xl p-6">
            <div>
              <div className="mb-2 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                1-TIK HAZIR ANDROID &amp; HUKUK SABLONLARI
              </div>
              <div className="flex flex-wrap gap-2">
                {LEGAL_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.id)}
                    className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Bagli Proje</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                >
                  <option value="">Genel Site Sayfasi (kok dizin)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (/projects/{p.slug}/...)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Sayfa Turu</label>
                <select
                  value={pageType}
                  onChange={(e) => setPageType(e.target.value as PageType)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                >
                  <option value="privacy_policy">Gizlilik Politikasi</option>
                  <option value="account_deletion">Hesap ve Veri Silme</option>
                  <option value="terms">Kullanim Sartlari (EULA)</option>
                  <option value="kvkk">KVKK Aydinlatma</option>
                  <option value="docs">Dokumantasyon</option>
                  <option value="custom">Ozel Sayfa</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Sayfa Basligi *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">URL Slug *</label>
                <input
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Etkilesimli Bilesen (Widget)</label>
                <select
                  value={widget}
                  onChange={(e) => setWidget(e.target.value as InteractiveWidget)}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                >
                  <option value="none">Yok (Sadece Metin)</option>
                  <option value="account_deletion_form">Play Store Hesap Silme Formu</option>
                  <option value="feedback_form">Geri Bildirim &amp; Hata Formu</option>
                  <option value="release_downloads">Surum Indirme Listesi</option>
                </select>
              </div>
              <div className="flex items-end gap-5 pb-2">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                  />
                  <span>Yayinda</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noindex}
                    onChange={(e) => setNoindex(e.target.checked)}
                  />
                  <span>Arama Motoruna Gizle (noindex)</span>
                </label>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">SEO Basligi</label>
                <input
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">SEO Aciklamasi</label>
                <input
                  value={seoDesc}
                  onChange={(e) => setSeoDesc(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs"
                />
              </div>
            </div>

            {/* Live Google / Yandex SERP Preview */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                GOOGLE / YANDEX / BING ARAMA ONIZLEMESI
              </div>
              <div className="mt-2 truncate font-mono text-[11px] text-[var(--status-ok)]">
                {previewUrl}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                {seoTitle || title}
              </div>
              <div className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                {seoDesc || "Arama motoru aciklamasi otomatik olarak sayfa ozetinden alinir."}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Sayfa Icerigi (Markdown)</label>
              <textarea
                rows={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>Sayfayi Yayinla ve IndexNow&apos;a Bildir</span>
            </button>
          </form>

          {/* Live Markdown Preview */}
          <div className="craft-card rounded-2xl p-6">
            <div className="mb-4 border-b border-[var(--border-subtle)] pb-2 font-mono text-[11px] uppercase text-[var(--text-muted)]">
              Canli Sayfa Onizleme
            </div>
            <MarkdownView content={content || "*Onizleme icin icerik yazin veya sablon secin.*"} />
          </div>
        </div>
      </div>
    </div>
  );
}
