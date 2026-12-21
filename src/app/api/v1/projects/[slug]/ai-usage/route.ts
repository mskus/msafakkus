import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyProjectApiKey } from "@/lib/auth/project-key";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Project-Key",
};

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

    const body = (await req.json()) as {
      account_id?: string;
      provider?: string;
      model_name?: string;
      model?: string;
      input_tokens?: number;
      output_tokens?: number;
      total_tokens?: number;
      cost_usd?: number;
      task_label?: string;
      metadata?: Record<string, unknown>;
    };

    const inputTokens = Math.max(0, Math.round(Number(body.input_tokens ?? 0) || 0));
    const outputTokens = Math.max(0, Math.round(Number(body.output_tokens ?? 0) || 0));
    const totalTokens =
      body.total_tokens && Number(body.total_tokens) > 0
        ? Math.round(Number(body.total_tokens))
        : inputTokens + outputTokens;

    let accountId: string | null = body.account_id ?? null;
    const provider = String(body.provider ?? "other").toLowerCase().slice(0, 64);

    // Auto-match first active AI account by provider if account_id not passed
    if (!accountId && provider !== "other") {
      const accounts = await db.listAiAccounts();
      const matched = accounts.find(
        (a) => a.provider === provider && a.status === "active"
      );
      if (matched) accountId = matched.id;
    }

    const created = await db.recordAiUsage({
      account_id: accountId,
      project_id: project.id,
      provider,
      model_name: String(body.model_name || body.model || "unspecified").slice(0, 120),
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      total_tokens: totalTokens,
      cost_usd: Math.max(0, Number(body.cost_usd ?? 0) || 0),
      task_label: String(body.task_label ?? "").slice(0, 200),
      source: "api",
      metadata:
        body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)
          ? body.metadata
          : {},
    });

    return NextResponse.json(
      { ok: true, id: created.id, total_tokens: created.total_tokens },
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI token kullanimi kaydedilemedi." },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}
