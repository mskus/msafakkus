import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { AiAccount, AiAccountStatus, AiBillingCycle, AiProvider } from "@/lib/db/types";
import { requireAdminApi } from "@/lib/auth/admin";

function sanitizeAccount(acc: AiAccount) {
  const { api_key_secret, ...rest } = acc;
  return {
    ...rest,
    has_api_key: Boolean(api_key_secret && api_key_secret.length > 0),
  };
}

function maskApiKey(raw: string): string {
  const clean = raw.trim();
  if (!clean) return "";
  if (clean.length <= 10) return "••••••";
  return `${clean.slice(0, 6)}...${clean.slice(-4)}`;
}

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const accounts = await getDb().listAiAccounts();
  return NextResponse.json({
    accounts: accounts.map(sanitizeAccount),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      action?: "sync_provider";
      id?: string;
      provider?: AiProvider;
      account_label?: string;
      plan_name?: string;
      account_email?: string;
      billing_cycle?: AiBillingCycle;
      monthly_cost_usd?: number;
      renewal_day?: number | null;
      token_limit_monthly?: number;
      budget_limit_usd?: number;
      tokens_used_offset?: number;
      api_key?: string;
      status?: AiAccountStatus;
      notes?: string;
    };

    const db = getDb();

    // Live provider balance/limit sync (OpenRouter supported out of the box)
    if (body.action === "sync_provider" && body.id) {
      const existing = await db.getAiAccountById(body.id);
      if (!existing) {
        return NextResponse.json({ error: "Hesap bulunamadi." }, { status: 404 });
      }
      if (!existing.api_key_secret) {
        return NextResponse.json(
          { error: "Canli senkronizasyon icin bu hesaba API anahtari eklemelisiniz." },
          { status: 400 }
        );
      }

      if (existing.provider === "openrouter") {
        const res = await fetch("https://openrouter.ai/api/v1/auth/key", {
          headers: { Authorization: `Bearer ${existing.api_key_secret}` },
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) {
          return NextResponse.json(
            { error: `OpenRouter API hatasi (HTTP ${res.status})` },
            { status: 502 }
          );
        }
        const json = (await res.json()) as {
          data?: { usage?: number; limit?: number | null; label?: string };
        };
        const usageUsd = Number(json.data?.usage ?? 0);
        const limitUsd =
          json.data?.limit !== null && json.data?.limit !== undefined
            ? Number(json.data.limit)
            : existing.budget_limit_usd;

        const updated = await db.upsertAiAccount({
          id: existing.id,
          provider: existing.provider,
          account_label: existing.account_label,
          budget_limit_usd: limitUsd,
          last_synced_at: new Date().toISOString(),
          notes: `${existing.notes ? existing.notes + "\n" : ""}[Sync] OpenRouter toplam harcama: $${usageUsd.toFixed(4)}`.slice(0, 1000),
        });

        return NextResponse.json({
          ok: true,
          account: sanitizeAccount(updated),
          syncedUsageUsd: usageUsd,
          syncedLimitUsd: limitUsd,
        });
      }

      return NextResponse.json(
        {
          error:
            "Otomatik bakiye senkronizasyonu su an OpenRouter API anahtarlari icin aktiftir. Diger saglayicilar icin projelerinizden POST /api/v1/projects/[slug]/ai-usage uzerinden otomatik token akisi saglayabilirsiniz.",
        },
        { status: 400 }
      );
    }

    if (!body.provider || !body.account_label?.trim()) {
      return NextResponse.json(
        { error: "Saglayici ve hesap etiketi zorunludur." },
        { status: 400 }
      );
    }

    const patch: Partial<AiAccount> & { provider: AiProvider; account_label: string } = {
      id: body.id || undefined,
      provider: body.provider,
      account_label: body.account_label.trim(),
      plan_name: (body.plan_name ?? "").trim(),
      account_email: (body.account_email ?? "").trim(),
      billing_cycle: body.billing_cycle ?? "monthly",
      monthly_cost_usd: Number(body.monthly_cost_usd ?? 0) || 0,
      renewal_day:
        body.renewal_day !== undefined && body.renewal_day !== null && String(body.renewal_day) !== ""
          ? Math.min(31, Math.max(1, Number(body.renewal_day)))
          : null,
      token_limit_monthly: Math.max(0, Math.round(Number(body.token_limit_monthly ?? 0) || 0)),
      budget_limit_usd: Math.max(0, Number(body.budget_limit_usd ?? 0) || 0),
      tokens_used_offset: Math.max(0, Math.round(Number(body.tokens_used_offset ?? 0) || 0)),
      status: body.status ?? "active",
      notes: (body.notes ?? "").trim(),
    };

    if (body.api_key && body.api_key.trim()) {
      patch.api_key_secret = body.api_key.trim();
      patch.api_key_preview = maskApiKey(body.api_key);
    }

    const saved = await db.upsertAiAccount(patch);
    return NextResponse.json({ ok: true, account: sanitizeAccount(saved) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI hesabi kaydedilemedi." },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Hesap ID gerekli." }, { status: 400 });
  }

  const ok = await getDb().deleteAiAccount(id);
  return NextResponse.json({ ok });
}
