import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth/admin";

export async function GET(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const accountId = req.nextUrl.searchParams.get("accountId") || undefined;
  const projectId = req.nextUrl.searchParams.get("projectId") || undefined;
  const db = getDb();

  const [logs, accounts, projects] = await Promise.all([
    db.listAiUsage({ accountId, projectId, limit: 300 }),
    db.listAiAccounts(),
    db.listProjects(),
  ]);

  return NextResponse.json({
    logs,
    accounts: accounts.map(({ api_key_secret, ...rest }) => ({
      ...rest,
      has_api_key: Boolean(api_key_secret),
    })),
    projects: projects.map((p) => ({ id: p.id, name: p.name, slug: p.slug })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      account_id?: string | null;
      project_id?: string | null;
      provider?: string;
      model_name?: string;
      input_tokens?: number;
      output_tokens?: number;
      total_tokens?: number;
      cost_usd?: number;
      task_label?: string;
    };

    const inputTokens = Math.max(0, Math.round(Number(body.input_tokens ?? 0) || 0));
    const outputTokens = Math.max(0, Math.round(Number(body.output_tokens ?? 0) || 0));
    const totalTokens =
      body.total_tokens && Number(body.total_tokens) > 0
        ? Math.round(Number(body.total_tokens))
        : inputTokens + outputTokens;

    if (totalTokens <= 0 && (!body.cost_usd || Number(body.cost_usd) <= 0)) {
      return NextResponse.json(
        { error: "En az token sayisi veya maliyet tutari girmelisiniz." },
        { status: 400 }
      );
    }

    const db = getDb();
    let provider = (body.provider ?? "other").trim();
    if (body.account_id) {
      const acc = await db.getAiAccountById(body.account_id);
      if (acc) provider = acc.provider;
    }

    const created = await db.recordAiUsage({
      account_id: body.account_id || null,
      project_id: body.project_id || null,
      provider,
      model_name: (body.model_name ?? "").trim() || "unspecified",
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      total_tokens: totalTokens,
      cost_usd: Math.max(0, Number(body.cost_usd ?? 0) || 0),
      task_label: (body.task_label ?? "").trim(),
      source: "manual",
      metadata: {},
    });

    return NextResponse.json({ ok: true, usage: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kullanim kaydedilemedi." },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Kayit ID gerekli." }, { status: 400 });
  }
  const ok = await getDb().deleteAiUsage(id);
  return NextResponse.json({ ok });
}
