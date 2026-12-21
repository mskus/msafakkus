import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getDb } from "@/lib/db";
import { MarkdownView } from "@/components/showcase/markdown-view";
import { InteractiveWidgetBlock } from "@/components/showcase/interactive-widget";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pageSlug: string }>;
}): Promise<Metadata> {
  const { pageSlug } = await params;
  const page = await getDb().getPageBySlug(null, pageSlug, { publishedOnly: true });
  if (!page) return { title: "Sayfa Bulunamadi" };

  return {
    title: page.seo_title || page.title,
    description: page.seo_description || undefined,
    robots: page.noindex ? { index: false, follow: true } : undefined,
  };
}

export default async function GlobalDynamicPage({
  params,
}: {
  params: Promise<{ pageSlug: string }>;
}) {
  const { pageSlug } = await params;
  const page = await getDb().getPageBySlug(null, pageSlug, { publishedOnly: true });
  if (!page) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        <span>Ana Sayfaya Don</span>
      </Link>

      <article className="craft-card mt-6 rounded-2xl p-6 sm:p-10">
        <div className="mb-6 flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 font-mono text-[11px] uppercase text-[var(--text-muted)]">
          <span>{page.title}</span>
          <span>Guncelleme: {new Date(page.updated_at).toLocaleDateString("tr-TR")}</span>
        </div>
        <MarkdownView content={page.content_markdown} />
      </article>

      <InteractiveWidgetBlock
        widget={page.interactive_widget}
        projectSlug="_studio"
        projectName="mskus.dev"
      />
    </div>
  );
}
