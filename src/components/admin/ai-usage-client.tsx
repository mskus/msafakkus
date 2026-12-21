"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Coins,
  Download,
  Gauge,
  KeyRound,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type {
  AiAccount,
  AiAccountStatus,
  AiBillingCycle,
  AiProvider,
  AiUsageLog,
} from "@/lib/db/types";
import { CopyButton } from "@/components/showcase/copy-button";

type SafeAiAccount = Omit<AiAccount, "api_key_secret"> & { has_api_key: boolean };

interface SimpleProject {
  id: string;
  name: string;
  slug: string;
  platform_type: string;
}

const PROVIDER_LABELS: Record<AiProvider, string> = {
  openai: "OpenAI / ChatGPT",
  anthropic: "Anthropic / Claude",
  google_gemini: "Google Gemini / AI Studio",
  cursor: "Cursor Pro",
  github_copilot: "GitHub Copilot",
  deepseek: "DeepSeek",
  openrouter: "OpenRouter",
  groq: "Groq",
  xai: "xAI / Grok",
  perplexity: "Perplexity",
  vercel_ai: "Vercel AI Gateway",
  other: "Diger AI Saglayici",
};

function fmtTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function daysUntilRenewal(day: number | null): number | null {
  if (!day || day < 1 || day > 31) return null;
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), day);
  if (target.getTime() < now.getTime()) {
    target.setMonth(target.getMonth() + 1);
  }
  return Math.ceil((target.getTime() - now.getTime()) / 86_400_000);
}

export function AiUsageClient({
  initialAccounts,
  initialLogs,
  projects,
  baseUrl,
}: {
  initialAccounts: SafeAiAccount[];
  initialLogs: AiUsageLog[];
  projects: SimpleProject[];
  baseUrl: string;
}) {
  const [accounts, setAccounts] = useState<SafeAiAccount[]>(initialAccounts);
  const [logs, setLogs] = useState<AiUsageLog[]>(initialLogs);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Account form modal/toggle
  const [showAccForm, setShowAccForm] = useState(false);
  const [editingAccId, setEditingAccId] = useState<string | undefined>(undefined);
  const [provider, setProvider] = useState<AiProvider>("anthropic");
  const [accountLabel, setAccountLabel] = useState("");
  const [planName, setPlanName] = useState("Pro");
  const [accountEmail, setAccountEmail] = useState("");
  const [billingCycle, setBillingCycle] = useState<AiBillingCycle>("monthly");
  const [monthlyCostUsd, setMonthlyCostUsd] = useState("20");
  const [renewalDay, setRenewalDay] = useState("1");
  const [tokenLimitMonthly, setTokenLimitMonthly] = useState("5000000");
  const [budgetLimitUsd, setBudgetLimitUsd] = useState("50");
  const [tokensUsedOffset, setTokensUsedOffset] = useState("0");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [accStatus, setAccStatus] = useState<AiAccountStatus>("active");
  const [notes, setNotes] = useState("");

  // Manual usage log form
  const [showUsageForm, setShowUsageForm] = useState(false);
  const [usageAccountId, setUsageAccountId] = useState<string>(accounts[0]?.id ?? "");
  const [usageProjectId, setUsageProjectId] = useState<string>(projects[0]?.id ?? "");
  const [usageModel, setUsageModel] = useState("claude-3.7-sonnet");
  const [usageInputTokens, setUsageInputTokens] = useState("12000");
  const [usageOutputTokens, setUsageOutputTokens] = useState("4500");
  const [usageCostUsd, setUsageCostUsd] = useState("0.12");
  const [usageTask, setUsageTask] = useState("");

  // Filters
  const [filterProjectId, setFilterProjectId] = useState("");
  const [filterAccountId, setFilterAccountId] = useState("");
  const [snippetProjectSlug, setSnippetProjectSlug] = useState(
    projects[0]?.slug || "odak-not-android"
  );

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );
  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  // Compute current month window
  const monthStartMs = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }, []);

  const monthlyLogs = useMemo(
    () => logs.filter((l) => new Date(l.created_at).getTime() >= monthStartMs),
    [logs, monthStartMs]
  );

  const accountStats = useMemo(() => {
    const map = new Map<string, { tokens: number; spentUsd: number; calls: number }>();
    for (const acc of accounts) {
      map.set(acc.id, {
        tokens: acc.tokens_used_offset || 0,
        spentUsd: 0,
        calls: 0,
      });
    }
    for (const l of monthlyLogs) {
      if (!l.account_id) continue;
      const cur = map.get(l.account_id) ?? { tokens: 0, spentUsd: 0, calls: 0 };
      cur.tokens += l.total_tokens || 0;
      cur.spentUsd += l.cost_usd || 0;
      cur.calls += 1;
      map.set(l.account_id, cur);
    }
    return map;
  }, [accounts, monthlyLogs]);

  // Overall KPIs
  const totalMonthlyFixedUsd = useMemo(
    () =>
      accounts
        .filter((a) => a.status === "active")
        .reduce(
          (sum, a) =>
            sum +
            (a.billing_cycle === "yearly"
              ? a.monthly_cost_usd / 12
              : a.billing_cycle === "monthly"
              ? a.monthly_cost_usd
              : 0),
          0
        ),
    [accounts]
  );

  const totalApiSpendUsd = useMemo(
    () => monthlyLogs.reduce((sum, l) => sum + (l.cost_usd || 0), 0),
    [monthlyLogs]
  );

  const totalTokensMonth = useMemo(() => {
    const fromLogs = monthlyLogs.reduce((sum, l) => sum + (l.total_tokens || 0), 0);
    const fromOffsets = accounts.reduce((sum, a) => sum + (a.tokens_used_offset || 0), 0);
    return fromLogs + fromOffsets;
  }, [monthlyLogs, accounts]);

  const totalTokenLimit = useMemo(
    () => accounts.reduce((sum, a) => sum + (a.token_limit_monthly || 0), 0),
    [accounts]
  );

  const remainingTokens = Math.max(0, totalTokenLimit - totalTokensMonth);
  const remainingPct =
    totalTokenLimit > 0 ? Math.max(0, Math.round((remainingTokens / totalTokenLimit) * 100)) : null;

  // Per-project breakdown ("Hangi proje ne kadar harciyor?")
  const byProject = useMemo(() => {
    const map = new Map<
      string,
      { key: string; name: string; slug: string; tokens: number; costUsd: number; calls: number; models: Set<string> }
    >();
    for (const l of logs) {
      const proj = l.project_id ? projectMap.get(l.project_id) : null;
      const key = proj ? proj.id : "__unassigned__";
      const cur = map.get(key) ?? {
        key,
        name: proj ? proj.name : "Genel / Proje Bagimsiz",
        slug: proj ? proj.slug : "-",
        tokens: 0,
        costUsd: 0,
        calls: 0,
        models: new Set<string>(),
      };
      cur.tokens += l.total_tokens || 0;
      cur.costUsd += l.cost_usd || 0;
      cur.calls += 1;
      if (l.model_name) cur.models.add(l.model_name);
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.tokens - a.tokens);
  }, [logs, projectMap]);

  // 14-day daily chart data
  const dailySeries = useMemo(() => {
    const days: Array<{ key: string; label: string; tokens: number; costUsd: number }> = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({
        key,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        tokens: 0,
        costUsd: 0,
      });
    }
    const map = new Map(days.map((d) => [d.key, d]));
    for (const l of logs) {
      const k = l.created_at.slice(0, 10);
      const bucket = map.get(k);
      if (bucket) {
        bucket.tokens += l.total_tokens || 0;
        bucket.costUsd += l.cost_usd || 0;
      }
    }
    return days;
  }, [logs]);

  const maxDailyTokens = Math.max(1, ...dailySeries.map((d) => d.tokens));

  // Alerts (>=80% token/budget or renewal <=5 days)
  const alerts = useMemo(() => {
    const list: string[] = [];
    for (const acc of accounts) {
      if (acc.status !== "active") continue;
      const st = accountStats.get(acc.id);
      if (acc.token_limit_monthly > 0 && st) {
        const pct = Math.round((st.tokens / acc.token_limit_monthly) * 100);
        if (pct >= 80) {
          list.push(`${acc.account_label}: Aylik token kotasinin %${pct}'i doldu.`);
        }
      }
      const dLeft = daysUntilRenewal(acc.renewal_day);
      if (dLeft !== null && dLeft <= 5) {
        list.push(`${acc.account_label}: Yenilemeye ${dLeft} gun kaldi ($${acc.monthly_cost_usd.toFixed(2)}).`);
      }
    }
    return list;
  }, [accounts, accountStats]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (filterProjectId && l.project_id !== filterProjectId) return false;
      if (filterAccountId && l.account_id !== filterAccountId) return false;
      return true;
    });
  }, [logs, filterProjectId, filterAccountId]);

  function openNewAccount() {
    setEditingAccId(undefined);
    setProvider("anthropic");
    setAccountLabel("");
    setPlanName("Pro");
    setAccountEmail("");
    setBillingCycle("monthly");
    setMonthlyCostUsd("20");
    setRenewalDay("1");
    setTokenLimitMonthly("5000000");
    setBudgetLimitUsd("50");
    setTokensUsedOffset("0");
    setApiKeyInput("");
    setAccStatus("active");
    setNotes("");
    setShowAccForm(true);
  }

  function openEditAccount(acc: SafeAiAccount) {
    setEditingAccId(acc.id);
    setProvider(acc.provider);
    setAccountLabel(acc.account_label);
    setPlanName(acc.plan_name);
    setAccountEmail(acc.account_email);
    setBillingCycle(acc.billing_cycle);
    setMonthlyCostUsd(String(acc.monthly_cost_usd));
    setRenewalDay(acc.renewal_day ? String(acc.renewal_day) : "");
    setTokenLimitMonthly(String(acc.token_limit_monthly));
    setBudgetLimitUsd(String(acc.budget_limit_usd));
    setTokensUsedOffset(String(acc.tokens_used_offset));
    setApiKeyInput("");
    setAccStatus(acc.status);
    setNotes(acc.notes);
    setShowAccForm(true);
  }

  async function onSaveAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/ai-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingAccId,
          provider,
          account_label: accountLabel,
          plan_name: planName,
          account_email: accountEmail,
          billing_cycle: billingCycle,
          monthly_cost_usd: Number(monthlyCostUsd) || 0,
          renewal_day: renewalDay ? Number(renewalDay) : null,
          token_limit_monthly: Number(tokenLimitMonthly) || 0,
          budget_limit_usd: Number(budgetLimitUsd) || 0,
          tokens_used_offset: Number(tokensUsedOffset) || 0,
          api_key: apiKeyInput.trim() || undefined,
          status: accStatus,
          notes,
        }),
      });
      const data = (await res.json()) as { account?: SafeAiAccount; error?: string };
      if (!res.ok || !data.account) {
        setMsg(data.error || "Hesap kaydedilemedi.");
      } else {
        setAccounts((prev) => {
          const exists = prev.some((a) => a.id === data.account!.id);
          return exists
            ? prev.map((a) => (a.id === data.account!.id ? data.account! : a))
            : [data.account!, ...prev];
        });
        setShowAccForm(false);
        setMsg(`"${data.account.account_label}" kaydedildi.`);
      }
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteAccount(id: string) {
    if (!confirm("Bu AI uyeligini silmek istiyor musunuz?")) return;
    const res = await fetch(`/api/admin/ai-accounts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAccounts((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function onSyncProvider(id: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/ai-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_provider", id }),
      });
      const data = (await res.json()) as {
        account?: SafeAiAccount;
        syncedUsageUsd?: number;
        error?: string;
      };
      if (!res.ok) {
        setMsg(data.error || "Senkronizasyon basarisiz.");
      } else if (data.account) {
        setAccounts((prev) =>
          prev.map((a) => (a.id === data.account!.id ? data.account! : a))
        );
        setMsg(
          `Canli bakiye cekildi: Toplam kullanim $${(data.syncedUsageUsd ?? 0).toFixed(4)}`
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function onAddUsage(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/ai-usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account_id: usageAccountId || null,
          project_id: usageProjectId || null,
          model_name: usageModel,
          input_tokens: Number(usageInputTokens) || 0,
          output_tokens: Number(usageOutputTokens) || 0,
          cost_usd: Number(usageCostUsd) || 0,
          task_label: usageTask,
        }),
      });
      const data = (await res.json()) as { usage?: AiUsageLog; error?: string };
      if (!res.ok || !data.usage) {
        setMsg(data.error || "Kullanim kaydedilemedi.");
      } else {
        setLogs((prev) => [data.usage!, ...prev]);
        setShowUsageForm(false);
        setUsageTask("");
        setMsg(`${fmtTokens(data.usage.total_tokens)} token kullanim kaydi eklendi.`);
      }
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteUsage(id: string) {
    const res = await fetch(`/api/admin/ai-usage?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLogs((prev) => prev.filter((l) => l.id !== id));
    }
  }

  function exportCsv() {
    const header = "Tarih,Proje,Hesap,Saglayici,Model,Input,Output,Toplam,MaliyetUSD,Gorev\n";
    const rows = filteredLogs
      .map((l) => {
        const p = l.project_id ? projectMap.get(l.project_id)?.name ?? "" : "Genel";
        const a = l.account_id ? accountMap.get(l.account_id)?.account_label ?? "" : "-";
        return [
          l.created_at,
          `"${p.replace(/"/g, '""')}"`,
          `"${a.replace(/"/g, '""')}"`,
          l.provider,
          l.model_name,
          l.input_tokens,
          l.output_tokens,
          l.total_tokens,
          l.cost_usd.toFixed(6),
          `"${(l.task_label || "").replace(/"/g, '""')}"`,
        ].join(",");
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-token-raporu-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const jsSnippet = `// Herhangi bir LLM cagrisindan sonra token tuketimini Dev Studio Hub'a bildir
await fetch("${baseUrl}/api/v1/projects/${snippetProjectSlug}/ai-usage", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Project-Key": process.env.STUDIO_HUB_PROJECT_KEY
  },
  body: JSON.stringify({
    provider: "anthropic", // openai | google_gemini | openrouter | deepseek | cursor
    model_name: "claude-3.7-sonnet",
    input_tokens: 1850,
    output_tokens: 640,
    cost_usd: 0.015,
    task_label: "Ozetleme API"
  })
});`;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            YAPAY ZEKA UYELIK &amp; TOKEN KOMUTA MERKEZI
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            AI Hesaplari, Kota ve Proje Tuketimi
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Tum yapay zeka aboneliklerinizi, kalan token limitlerinizi, yenileme gunlerini ve hangi projenin ne kadar tukettigini tek ekrandan izleyin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUsageForm((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Kullanim Kaydet</span>
          </button>
          <button
            type="button"
            onClick={openNewAccount}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>AI Hesabi / Uyelik Ekle</span>
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs text-[var(--text-primary)]">
          {msg}
        </div>
      )}

      {alerts.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase text-amber-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Kota &amp; Yenileme Uyarilari</span>
          </div>
          {alerts.map((al, i) => (
            <div key={i} className="text-xs text-[var(--text-primary)]">
              &bull; {al}
            </div>
          ))}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="craft-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">Aylik Sabit + API Maliyet</span>
            <Coins className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            ${(totalMonthlyFixedUsd + totalApiSpendUsd).toFixed(2)}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
            Abonelik ${totalMonthlyFixedUsd.toFixed(2)} + API ${totalApiSpendUsd.toFixed(2)}
          </div>
        </div>

        <div className="craft-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">Bu Ay Harcanan Token</span>
            <Gauge className="h-4 w-4 text-[var(--status-ok)]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {fmtTokens(totalTokensMonth)}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
            {monthlyLogs.length} kayitli istek
          </div>
        </div>

        <div className="craft-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">Kalan Toplam Kota</span>
            <Layers className="h-4 w-4" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {remainingPct !== null ? `%${remainingPct}` : "Sinirsiz"}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
            {totalTokenLimit > 0
              ? `${fmtTokens(remainingTokens)} / ${fmtTokens(totalTokenLimit)} token`
              : "Limit tanimlanmadi"}
          </div>
        </div>

        <div className="craft-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="font-mono text-[10px] uppercase">En Cok Tuketen Proje</span>
            <BarChart3 className="h-4 w-4" />
          </div>
          <div className="mt-2 truncate text-lg font-bold text-[var(--text-primary)]">
            {byProject[0]?.name ?? "Veri yok"}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
            {byProject[0]
              ? `${fmtTokens(byProject[0].tokens)} token · $${byProject[0].costUsd.toFixed(2)}`
              : "Ilk kullanim kaydini ekleyin"}
          </div>
        </div>
      </div>

      {/* Add/Edit AI Account Form */}
      {showAccForm && (
        <form onSubmit={onSaveAccount} className="craft-card space-y-4 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {editingAccId ? "AI Hesabini Duzenle" : "Yeni Yapay Zeka Uyeligi / API Hesabi Ekle"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Saglayici *</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AiProvider)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                {Object.entries(PROVIDER_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Hesap Etiketi *</label>
              <input
                required
                value={accountLabel}
                onChange={(e) => setAccountLabel(e.target.value)}
                placeholder="orn. Claude Pro — Kisisel"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Plan / Paket</label>
              <input
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder="Pro / Plus / API PAYG"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Hesap E-posta</label>
              <input
                value={accountEmail}
                onChange={(e) => setAccountEmail(e.target.value)}
                placeholder="msafakkus@gmail.com"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Faturalandirma</label>
              <select
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as AiBillingCycle)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="monthly">Aylik Sabit</option>
                <option value="yearly">Yillik</option>
                <option value="payg">Kullandikca Ode (API)</option>
                <option value="free">Ucretsiz / Free Tier</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Sabit Ucret (USD)</label>
              <input
                type="number"
                step="0.01"
                value={monthlyCostUsd}
                onChange={(e) => setMonthlyCostUsd(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Aylik Token Limiti</label>
              <input
                type="number"
                value={tokenLimitMonthly}
                onChange={(e) => setTokenLimitMonthly(e.target.value)}
                placeholder="5000000"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">API Butce Limiti (USD)</label>
              <input
                type="number"
                step="0.01"
                value={budgetLimitUsd}
                onChange={(e) => setBudgetLimitUsd(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Yenileme Gunu (1-31)</label>
              <input
                type="number"
                min={1}
                max={31}
                value={renewalDay}
                onChange={(e) => setRenewalDay(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Baslangic Harcanan Token (Opsiyonel)</label>
              <input
                type="number"
                value={tokensUsedOffset}
                onChange={(e) => setTokensUsedOffset(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">API Anahtari (Sunucuda Gizli Saklanir)</label>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={editingAccId ? "Degistirmek icin yeni anahtar girin" : "sk-... (opsiyonel)"}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Durum</label>
              <select
                value={accStatus}
                onChange={(e) => setAccStatus(e.target.value as AiAccountStatus)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="active">Aktif</option>
                <option value="paused">Duraklatildi</option>
                <option value="limit_reached">Limit Doldu</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Notlar</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Hangi projelerde kullaniliyor, ek limit notlari..."
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAccForm(false)}
              className="h-9 rounded-lg border border-[var(--border-subtle)] px-4 text-xs cursor-pointer"
            >
              Vazgec
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Hesabi Kaydet</span>
            </button>
          </div>
        </form>
      )}

      {/* Add Manual Usage Log Form */}
      {showUsageForm && (
        <form onSubmit={onAddUsage} className="craft-card space-y-4 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Token / Maliyet Kullanimi Ekle
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">AI Hesabi</label>
              <select
                value={usageAccountId}
                onChange={(e) => setUsageAccountId(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="">Hesap Sec (Opsiyonel)</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.account_label} ({PROVIDER_LABELS[a.provider]})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Calisan Proje</label>
              <select
                value={usageProjectId}
                onChange={(e) => setUsageProjectId(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="">Genel / Proje Bagimsiz</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Model</label>
              <input
                value={usageModel}
                onChange={(e) => setUsageModel(e.target.value)}
                placeholder="gpt-4o / claude-3.7-sonnet / gemini-2.5-pro"
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Input Token</label>
              <input
                type="number"
                value={usageInputTokens}
                onChange={(e) => setUsageInputTokens(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Output Token</label>
              <input
                type="number"
                value={usageOutputTokens}
                onChange={(e) => setUsageOutputTokens(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Tahmini Maliyet (USD)</label>
              <input
                type="number"
                step="0.0001"
                value={usageCostUsd}
                onChange={(e) => setUsageCostUsd(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Gorev / Islem Aciklamasi</label>
            <input
              value={usageTask}
              onChange={(e) => setUsageTask(e.target.value)}
              placeholder="orn. Android UI refactor, Chatbot API yaniti..."
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUsageForm(false)}
              className="h-9 rounded-lg border border-[var(--border-subtle)] px-4 text-xs cursor-pointer"
            >
              Vazgec
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Kaydet</span>
            </button>
          </div>
        </form>
      )}

      {/* AI Accounts & Subscriptions Grid */}
      <section className="space-y-3">
        <div className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
          Kayitli Yapay Zeka Uyelikleri &amp; Hesaplar ({accounts.length})
        </div>
        {accounts.length === 0 ? (
          <div className="craft-card rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
            Henuz kayitli yapay zeka uyeligi yok. &ldquo;AI Hesabi / Uyelik Ekle&rdquo; butonundan ChatGPT, Claude, Gemini, Cursor veya OpenRouter hesaplarinizi ekleyebilirsiniz.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {accounts.map((acc) => {
              const st = accountStats.get(acc.id) ?? { tokens: 0, spentUsd: 0, calls: 0 };
              const pct =
                acc.token_limit_monthly > 0
                  ? Math.min(100, Math.round((st.tokens / acc.token_limit_monthly) * 100))
                  : 0;
              const leftTokens = Math.max(0, acc.token_limit_monthly - st.tokens);
              const dLeft = daysUntilRenewal(acc.renewal_day);

              return (
                <div key={acc.id} className="craft-card rounded-2xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                          {PROVIDER_LABELS[acc.provider]}
                        </span>
                        {acc.plan_name && (
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {acc.plan_name}
                          </span>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                            acc.status === "active"
                              ? "bg-[var(--status-ok)]/10 text-[var(--status-ok)]"
                              : acc.status === "limit_reached"
                              ? "bg-red-500/10 text-red-400"
                              : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                          }`}
                        >
                          {acc.status}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-[var(--text-primary)]">
                        {acc.account_label}
                      </h3>
                      {acc.account_email && (
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">
                          {acc.account_email}
                        </div>
                      )}
                    </div>

                    <div className="text-right font-mono">
                      <div className="text-sm font-bold text-[var(--text-primary)]">
                        ${acc.monthly_cost_usd.toFixed(2)}
                        <span className="text-[10px] font-normal text-[var(--text-muted)]">
                          /{acc.billing_cycle === "yearly" ? "yil" : acc.billing_cycle === "payg" ? "payg" : "ay"}
                        </span>
                      </div>
                      {dLeft !== null && (
                        <div className="text-[10px] text-[var(--text-muted)]">
                          Yenileme: {dLeft} gun
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quota Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[var(--text-secondary)]">
                        Harcanan: <strong className="text-[var(--text-primary)]">{fmtTokens(st.tokens)}</strong>
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {acc.token_limit_monthly > 0
                          ? `Kalan: ${fmtTokens(leftTokens)} (%${100 - pct})`
                          : `API Harcama: $${st.spentUsd.toFixed(2)}`}
                      </span>
                    </div>
                    {acc.token_limit_monthly > 0 && (
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                        <div
                          className={`h-full rounded-full transition-all ${
                            pct >= 90
                              ? "bg-red-500"
                              : pct >= 75
                              ? "bg-amber-400"
                              : "bg-[var(--status-ok)]"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                      {acc.has_api_key && (
                        <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-1.5 py-0.5">
                          <KeyRound className="h-3 w-3" />
                          {acc.api_key_preview || "API Key"}
                        </span>
                      )}
                      <span>{st.calls} API kaydi</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {acc.has_api_key && acc.provider === "openrouter" && (
                        <button
                          type="button"
                          onClick={() => void onSyncProvider(acc.id)}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Bakiye Cek</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditAccount(acc)}
                        className="h-7 rounded-md border border-[var(--border-subtle)] px-2.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        Duzenle
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteAccount(acc.id)}
                        className="inline-flex h-7 items-center rounded-md border border-[var(--border-subtle)] px-2 text-[var(--status-danger)] hover:border-[var(--status-danger)]/50 cursor-pointer"
                        aria-label="Hesabi sil"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Charts Row: 14-Day SVG Bar Chart + Per-Project Consumption */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 14-day Token Spend Chart */}
        <div className="craft-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                SON 14 GUNLUK TOKEN GRAFIGI
              </div>
              <h2 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                Gunluk Token Tuketimi
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              Pik: {fmtTokens(maxDailyTokens)}
            </span>
          </div>

          <div className="mt-6">
            <svg viewBox="0 0 560 170" className="w-full h-44 overflow-visible">
              {dailySeries.map((d, i) => {
                const barH = Math.max(4, Math.round((d.tokens / maxDailyTokens) * 125));
                const x = i * 40 + 6;
                const y = 135 - barH;
                return (
                  <g key={d.key}>
                    <rect
                      x={x}
                      y={y}
                      width={26}
                      height={barH}
                      rx={4}
                      className="fill-[var(--accent-bg)] opacity-85 hover:opacity-100 transition"
                    >
                      <title>
                        {d.key}: {fmtTokens(d.tokens)} token (${d.costUsd.toFixed(3)})
                      </title>
                    </rect>
                    <text
                      x={x + 13}
                      y={156}
                      textAnchor="middle"
                      className="fill-[var(--text-muted)] text-[9px] font-mono"
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Per-Project Consumption Breakdown */}
        <div className="craft-card rounded-2xl p-6 lg:col-span-5 space-y-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              PROJE BAZLI DAGILIM
            </div>
            <h2 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
              Hangi Proje Ne Kadar Harciyor?
            </h2>
          </div>

          {byProject.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              Henuz proje bazli token kaydi yok.
            </div>
          ) : (
            <div className="space-y-3.5">
              {byProject.map((row) => {
                const maxProj = Math.max(1, byProject[0].tokens);
                const wPct = Math.max(6, Math.round((row.tokens / maxProj) * 100));
                return (
                  <div key={row.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {row.name}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {fmtTokens(row.tokens)} · ${row.costUsd.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--status-ok)]"
                        style={{ width: `${wPct}%` }}
                      />
                    </div>
                    <div className="font-mono text-[10px] text-[var(--text-muted)]">
                      {row.calls} istek · {Array.from(row.models).slice(0, 3).join(", ")}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detailed Usage Table */}
      <section className="craft-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] p-4">
          <div className="font-mono text-xs font-semibold text-[var(--text-primary)]">
            Token &amp; Maliyet Log Tablosu ({filteredLogs.length})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterProjectId}
              onChange={(e) => setFilterProjectId(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs"
            >
              <option value="">Tum Projeler</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={filterAccountId}
              onChange={(e) => setFilterAccountId(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs"
            >
              <option value="">Tum Hesaplar</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.account_label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV Indir</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              Secili filtrede kullanim kaydi bulunmuyor.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Tarih</th>
                  <th className="px-4 py-3">Proje</th>
                  <th className="px-4 py-3">Hesap / Model</th>
                  <th className="px-4 py-3">Gorev</th>
                  <th className="px-4 py-3 text-right">Token</th>
                  <th className="px-4 py-3 text-right">Maliyet</th>
                  <th className="px-4 py-3 text-right">Sil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredLogs.slice(0, 100).map((l) => {
                  const p = l.project_id ? projectMap.get(l.project_id) : null;
                  const a = l.account_id ? accountMap.get(l.account_id) : null;
                  return (
                    <tr key={l.id} className="hover:bg-[var(--bg-elevated)]/40">
                      <td className="px-4 py-2.5 font-mono text-[10px] text-[var(--text-muted)]">
                        {new Date(l.created_at).toLocaleString("tr-TR")}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                        {p ? p.name : "Genel"}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="text-[var(--text-primary)]">{a?.account_label || l.provider}</div>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          {l.model_name} &bull; {l.source}
                        </div>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-2.5 text-[var(--text-secondary)]">
                        {l.task_label || "-"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-[11px]">
                        {fmtTokens(l.total_tokens)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-[11px] text-[var(--status-ok)]">
                        ${l.cost_usd.toFixed(4)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteUsage(l.id)}
                          className="rounded p-1 text-[var(--status-danger)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                          aria-label="Kaydi sil"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Auto-Tracking API Snippet for External Projects */}
      <section className="craft-card rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              OTOMATIK PROJE TOKEN TAKIBI API
            </div>
            <h2 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
              Projelerinizden Canli Token Harcamasi Gonderin
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={snippetProjectSlug}
              onChange={(e) => setSnippetProjectSlug(e.target.value)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.slug}
                </option>
              ))}
            </select>
            <CopyButton value={jsSnippet} label="Kodu Kopyala" />
          </div>
        </div>
        <pre className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {jsSnippet}
        </pre>
      </section>
    </div>
  );
}
