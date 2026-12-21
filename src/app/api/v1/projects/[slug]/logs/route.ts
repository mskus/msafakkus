import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { ProjectLogLevel } from "@/lib/db/types";
import { verifyProjectApiKey } from "@/lib/auth/project-key";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Project-Key",
};

const VALID_LEVELS = new Set<ProjectLogLevel>([
  "debug",
  "info",
  "warn",
  "error",
  "fatal",
]);

interface RawLogPayload {
  level?: string;
  source?: string;
  message?: string;
  actor_label?: string;
  request_path?: string;
  context?: Record<string, unknown>;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const db = getDb();
    const project = await db.getProjectBySlug(slug);
    if (!project) {
      return NextResponse.json(
        { error: "Proje bulunamadi." },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    const rawKey = req.headers.get("x-project-key") ?? "";
    if (!verifyProjectApiKey(project, rawKey)) {
      return NextResponse.json(
        { error: "Gecersiz veya eksik X-Project-Key." },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const body = (await req.json()) as RawLogPayload & { logs?: RawLogPayload[] };
    const items: RawLogPayload[] = Array.isArray(body.logs)
      ? body.logs.slice(0, 50)
      : [body];

    const recorded = [];
    for (const item of items) {
      const msg = String(item.message ?? "").trim();
      if (!msg) continue;
      const lvl = (
        VALID_LEVELS.has(item.level as ProjectLogLevel) ? item.level : "info"
      ) as ProjectLogLevel;

      const created = await db.recordProjectLog({
        project_id: project.id,
        level: lvl,
        source: String(item.source ?? "app").slice(0, 64),
        message: msg.slice(0, 4000),
        actor_label: String(item.actor_label ?? "").slice(0, 120),
        request_path: String(item.request_path ?? "").slice(0, 300),
        context:
          item.context && typeof item.context === "object" && !Array.isArray(item.context)
            ? item.context
            : {},
      });
      recorded.push(created.id);
    }

    return NextResponse.json(
      { ok: true, count: recorded.length, ids: recorded },
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Log kaydedilemedi." },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}
