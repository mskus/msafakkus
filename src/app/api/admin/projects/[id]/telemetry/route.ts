import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { ProjectLogLevel } from "@/lib/db/types";
import { requireAdminApi } from "@/lib/auth/admin";
import { LEGAL_TEMPLATES, renderLegalTemplate } from "@/lib/templates/legal";
import { pingIndexNow } from "@/lib/seo/indexnow";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { id } = await params;
  const db = getDb();
  const project = await db.getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: "Proje bulunamadi." }, { status: 404 });
  }

  const levelParam = req.nextUrl.searchParams.get("level") as ProjectLogLevel | null;
  const doPing = req.nextUrl.searchParams.get("ping") === "1";

  const [logs, events] = await Promise.all([
    db.listProjectLogs({
      projectId: project.id,
      level: levelParam || undefined,
      limit: 120,
    }),
    db.listEvents({ projectId: project.id, limit: 150 }),
  ]);

  const activeThreshold = Date.now() - 15 * 60_000;
  const activeSessions = new Set(
    events
      .filter((e) => new Date(e.created_at).getTime() >= activeThreshold)
      .map((e) => e.session_hash)
  ).size;

  const summary = {
    activeSessions,
    logins: events.filter((e) => e.event_type === "auth_login").length,
    logouts: events.filter((e) => e.event_type === "auth_logout").length,
    downloads: events.filter((e) => e.event_type === "asset_download").length,
    errors: events.filter(
      (e) =>
        (e.event_type === "app_crash" || e.event_type === "web_error") &&
        !e.error_resolved
    ).length,
    totalLogs: logs.length,
  };

  let health: { ok: boolean; status: number; latencyMs: number; url: string } | null = null;
  if (doPing && project.health_check_url) {
    const started = Date.now();
    try {
      const res = await fetch(project.health_check_url, {
        method: "GET",
        signal: AbortSignal.timeout(5000),
      });
      health = {
        ok: res.ok,
        status: res.status,
        latencyMs: Date.now() - started,
        url: project.health_check_url,
      };
    } catch {
      health = {
        ok: false,
        status: 0,
        latencyMs: Date.now() - started,
        url: project.health_check_url,
      };
    }
  }

  return NextResponse.json({ logs, events, summary, health });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { id } = await params;
  const db = getDb();
  const project = await db.getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: "Proje bulunamadi." }, { status: 404 });
  }

  const body = (await req.json()) as {
    action?: "generate_legal_bundle" | "test_log";
  };

  if (body.action === "test_log") {
    const log = await db.recordProjectLog({
      project_id: project.id,
      level: "info",
      source: "admin_test",
      message: `${project.name} icin admin panelinden canli test logu gonderildi.`,
      actor_label: auth.session.actor,
      request_path: `/admin/projects/${project.id}`,
      context: { test: true, slug: project.slug },
    });
    return NextResponse.json({ ok: true, log });
  }

  if (body.action === "generate_legal_bundle") {
    const settings = await db.getSiteSettings();
    const targetIds = ["android_privacy", "android_account_deletion", "terms_of_use"];
    const createdUrls: string[] = [];

    for (const tplId of targetIds) {
      const tpl = LEGAL_TEMPLATES.find((t) => t.id === tplId);
      if (!tpl) continue;
      const content = renderLegalTemplate(tpl.content, {
        projectName: project.name,
        packageId: project.package_id || `dev.mskus.${project.slug.replace(/-/g, "")}`,
        contactEmail: settings.contact_email || "msafakkus@gmail.com",
      });
      await db.upsertPage({
        project_id: project.id,
        slug: tpl.defaultSlug,
        title: tpl.defaultTitle,
        page_type: tpl.pageType,
        interactive_widget: tpl.interactiveWidget,
        content_markdown: content,
        seo_title: `${project.name} — ${tpl.defaultTitle}`,
        seo_description: `${project.name} resmi ${tpl.defaultTitle.toLowerCase()} sayfasi.`,
        is_published: true,
        noindex: false,
      });
      createdUrls.push(`/projects/${project.slug}/${tpl.defaultSlug}`);
    }

    await pingIndexNow(createdUrls).catch(() => {});
    return NextResponse.json({ ok: true, createdUrls });
  }

  return NextResponse.json({ error: "Gecersiz islem." }, { status: 400 });
}
