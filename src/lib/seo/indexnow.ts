import { getDb } from "@/lib/db";

export async function pingIndexNow(relativePaths: string[]): Promise<{
  ok: boolean;
  status: number;
  summary: string;
}> {
  const db = getDb();
  const settings = await db.getSiteSettings();

  if (!settings.indexnow_enabled || !settings.indexnow_key) {
    return { ok: false, status: 0, summary: "IndexNow kapali veya anahtar eksik." };
  }

  const baseUrl = (settings.canonical_url || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  let parsedBase: URL;
  try {
    parsedBase = new URL(baseUrl);
  } catch {
    return { ok: false, status: 400, summary: "Gecersiz canonical_url." };
  }

  const normalizedUrls = Array.from(
    new Set(
      relativePaths.map((p) =>
        p.startsWith("http") ? p : `${baseUrl}${p.startsWith("/") ? p : `/${p}`}`
      )
    )
  ).slice(0, 50);

  if (normalizedUrls.length === 0) {
    return { ok: false, status: 400, summary: "Bildirilecek URL yok." };
  }

  if (parsedBase.hostname === "localhost" || parsedBase.hostname === "127.0.0.1") {
    const summary = "Localhost ortaminda gercek IndexNow istegi gonderilmedi (production domain tanimlandiginda otomatik aktiflesir).";
    await db.recordSeoPing({
      engine: "indexnow",
      urls: normalizedUrls,
      status_code: 200,
      response_summary: summary,
    });
    return { ok: true, status: 200, summary };
  }

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: parsedBase.host,
        key: settings.indexnow_key,
        keyLocation: `${baseUrl}/${settings.indexnow_key}.txt`,
        urlList: normalizedUrls,
      }),
    });
    const summary = `IndexNow (${parsedBase.host}) -> HTTP ${res.status}`;
    await db.recordSeoPing({
      engine: "indexnow",
      urls: normalizedUrls,
      status_code: res.status,
      response_summary: summary,
    });
    return { ok: res.ok, status: res.status, summary };
  } catch (err) {
    const summary = err instanceof Error ? err.message : "IndexNow baglanti hatasi";
    await db.recordSeoPing({
      engine: "indexnow",
      urls: normalizedUrls,
      status_code: 500,
      response_summary: summary,
    });
    return { ok: false, status: 500, summary };
  }
}
