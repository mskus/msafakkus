import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { generateProjectApiKey, getDb, type DynamicPage } from "@/lib/db";
import { LEGAL_TEMPLATES, renderLegalTemplate } from "@/lib/templates/legal";
import { pingIndexNow } from "@/lib/seo/indexnow";
import {
  buildAiPromptCards,
  buildProjectIntegrationMarkdown,
} from "@/lib/sdk/prompts";

const quickSetupSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().max(100).optional().default(""),
  platform_type: z
    .enum(["android", "macos", "web", "cli", "library"])
    .default("android"),
  package_id: z.string().max(160).optional().default(""),
  tagline: z.string().max(260).optional().default(""),
  create_legal_pages: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const rawBody = await request.json().catch(() => null);
  const parsed = quickSetupSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Proje bilgileri gecersiz.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const cleanSlug = (
    data.slug.trim() ||
    data.name
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "")
  )
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

  if (!cleanSlug) {
    return NextResponse.json({ error: "Gecerli bir slug olusturulamadi." }, { status: 400 });
  }

  const db = getDb();
  const settings = await db.getSiteSettings();
  const keyPair = generateProjectApiKey();

  const project = await db.upsertProject({
    slug: cleanSlug,
    name: data.name.trim(),
    tagline:
      data.tagline.trim() ||
      `${data.name.trim()} — merkezi takip ve dagitim ucu`,
    description:
      data.tagline.trim() ||
      `${data.name.trim()} icin dogrulanmis indirme, uzaktan surum kontrolu ve telemetri merkezi.`,
    platform_type: data.platform_type,
    package_id: data.package_id.trim(),
    is_published: true,
    api_key_hash: keyPair.hash,
    api_key_preview: keyPair.preview,
  });

  const createdPages: DynamicPage[] = [];
  if (data.create_legal_pages) {
    const templateIds = ["play_privacy", "terms_eula", "play_account_deletion"];
    for (const tplId of templateIds) {
      const tpl = LEGAL_TEMPLATES.find((t) => t.id === tplId);
      if (!tpl) continue;
      const content = renderLegalTemplate(tpl.content, {
        projectName: project.name,
        packageId: project.package_id || `dev.mskus.${cleanSlug.replace(/-/g, "")}`,
        contactEmail: settings.contact_email,
      });
      const savedPage = await db.upsertPage({
        project_id: project.id,
        slug: tpl.defaultSlug,
        title: tpl.defaultTitle,
        page_type: tpl.pageType,
        interactive_widget: tpl.interactiveWidget,
        content_markdown: content,
        seo_title: `${project.name} — ${tpl.defaultTitle}`,
        seo_description: `${project.name} resmi ${tpl.defaultTitle.toLowerCase()} sayfasi.`,
        is_published: true,
      });
      createdPages.push(savedPage);
    }
  }

  const baseUrl = new URL(request.url).origin || settings.canonical_url;
  const integrationMarkdown = buildProjectIntegrationMarkdown({
    project,
    baseUrl,
    apiKey: keyPair.rawKey,
    pages: createdPages,
  });
  const prompts = buildAiPromptCards({
    project,
    baseUrl,
    apiKey: keyPair.rawKey,
    pages: createdPages,
  });

  const pathsToRevalidate = [
    "/",
    `/projects/${project.slug}`,
    `/projects/${project.slug}/download`,
    "/sitemap.xml",
    ...createdPages.map((pg) => `/projects/${project.slug}/${pg.slug}`),
  ];

  for (const p of pathsToRevalidate) {
    revalidatePath(p);
  }

  after(async () => {
    await pingIndexNow(pathsToRevalidate.filter((p) => p !== "/sitemap.xml"));
  });

  return NextResponse.json(
    {
      ok: true,
      project,
      rawApiKey: keyPair.rawKey,
      createdPages,
      integrationMarkdown,
      prompts,
    },
    { status: 201 }
  );
}
