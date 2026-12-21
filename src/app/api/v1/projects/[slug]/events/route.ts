import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { verifyProjectApiKey } from "@/lib/auth/project-key";
import {
  classifySearchEngine,
  computeAnonymousSessionHash,
  parseOsFromUserAgent,
} from "@/lib/analytics/classify";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Project-Key",
};

const eventSchema = z.object({
  source: z
    .enum(["web", "web_sdk", "android_sdk", "desktop_sdk"])
    .default("web_sdk"),
  event_type: z
    .enum([
      "page_view",
      "asset_download",
      "session_start",
      "session_heartbeat",
      "session_end",
      "auth_login",
      "auth_logout",
      "custom_event",
      "app_crash",
      "web_error",
    ])
    .default("custom_event"),
  event_name: z.string().max(120).optional().default(""),
  session_id: z.string().max(128).optional().default(""),
  actor_label: z.string().max(120).optional().default(""),
  path_or_screen: z.string().max(260).optional().default(""),
  app_version: z.string().max(64).optional().default(""),
  os_info: z.string().max(120).optional().default(""),
  device_model: z.string().max(120).optional().default(""),
  referrer: z.string().max(500).optional().default(""),
  utm_source: z.string().max(120).optional().default(""),
  utm_medium: z.string().max(120).optional().default(""),
  utm_campaign: z.string().max(120).optional().default(""),
  error_message: z.string().max(1000).optional().default(""),
  error_stack: z.string().max(8000).optional().default(""),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

const batchSchema = z.object({
  events: z.array(eventSchema).min(1).max(50),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();

  const isGlobalPortfolioBeacon = slug === "_studio";
  const project = isGlobalPortfolioBeacon ? null : await db.getProjectBySlug(slug);

  if (!isGlobalPortfolioBeacon && !project) {
    return NextResponse.json(
      { error: "Proje bulunamadi." },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  let rawJson: unknown;
  try {
    const text = await request.text();
    rawJson = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { error: "Gecersiz JSON govdesi." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const isBatch =
    typeof rawJson === "object" &&
    rawJson !== null &&
    "events" in rawJson &&
    Array.isArray((rawJson as { events: unknown }).events);

  let items: Array<z.infer<typeof eventSchema>> = [];
  if (isBatch) {
    const parsedBatch = batchSchema.safeParse(rawJson);
    if (!parsedBatch.success) {
      return NextResponse.json(
        { error: "Toplu olay dogrulama hatasi.", details: parsedBatch.error.flatten() },
        { status: 400, headers: CORS_HEADERS }
      );
    }
    items = parsedBatch.data.events;
  } else {
    const parsedSingle = eventSchema.safeParse(rawJson);
    if (!parsedSingle.success) {
      return NextResponse.json(
        { error: "Dogrulama hatasi.", details: parsedSingle.error.flatten() },
        { status: 400, headers: CORS_HEADERS }
      );
    }
    items = [parsedSingle.data];
  }

  const providedKey = request.headers.get("x-project-key")?.trim() || "";

  if (!isGlobalPortfolioBeacon && project) {
    const allFirstPartyViews = items.every(
      (item) =>
        item.source === "web" &&
        (item.event_type === "page_view" || item.event_type === "session_end")
    );

    if (!allFirstPartyViews && !verifyProjectApiKey(project, providedKey)) {
      return NextResponse.json(
        { error: "Gecersiz veya eksik X-Project-Key basligi." },
        { status: 401, headers: CORS_HEADERS }
      );
    }
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "";
  const ua = request.headers.get("user-agent") || "";
  const headerRef = request.headers.get("referer") || "";
  const country = request.headers.get("x-vercel-ip-country") || "";

  const ids: string[] = [];
  let lastSessionHash = "";

  for (const data of items) {
    const ref = data.referrer || headerRef;
    const sessionHash = computeAnonymousSessionHash(ip, ua, data.session_id);
    lastSessionHash = sessionHash;

    const recorded = await db.recordEvent({
      project_id: project?.id ?? null,
      source: data.source,
      event_type: data.event_type,
      event_name: data.event_name || data.event_type,
      session_hash: sessionHash,
      actor_label: data.actor_label,
      path_or_screen: data.path_or_screen,
      app_version: data.app_version,
      os_info: data.os_info || parseOsFromUserAgent(ua),
      device_model: data.device_model,
      country_code: country,
      referrer: ref,
      search_engine: classifySearchEngine(ref, data.utm_source),
      utm_source: data.utm_source,
      utm_medium: data.utm_medium,
      utm_campaign: data.utm_campaign,
      error_message: data.error_message,
      error_stack: data.error_stack,
      error_resolved: false,
      metadata: data.metadata,
    });
    ids.push(recorded.id);
  }

  return NextResponse.json(
    {
      ok: true,
      count: ids.length,
      id: ids[0],
      ids,
      session_hash: lastSessionHash,
    },
    { status: 201, headers: CORS_HEADERS }
  );
}
