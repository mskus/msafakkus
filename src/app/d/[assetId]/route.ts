import { after, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  classifySearchEngine,
  computeAnonymousSessionHash,
  parseOsFromUserAgent,
} from "@/lib/analytics/classify";

export async function GET(
  request: Request,
  context: { params: Promise<{ assetId: string }> }
) {
  const { assetId } = await context.params;
  const db = getDb();
  const asset = await db.getAssetById(assetId);

  if (!asset) {
    return NextResponse.json({ error: "Dosya bulunamadi." }, { status: 404 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "";
  const ua = request.headers.get("user-agent") || "";
  const referrer = request.headers.get("referer") || "";
  const country = request.headers.get("x-vercel-ip-country") || "";

  after(async () => {
    await db.incrementAssetDownload(asset.id);
    await db.recordEvent({
      project_id: asset.project_id,
      source: "web",
      event_type: "asset_download",
      event_name: `download_${asset.platform}`,
      session_hash: computeAnonymousSessionHash(ip, ua),
      actor_label: "",
      path_or_screen: `/d/${asset.id}`,
      app_version: "",
      os_info: parseOsFromUserAgent(ua),
      device_model: "",
      country_code: country,
      referrer,
      search_engine: classifySearchEngine(referrer),
      utm_source: "",
      utm_medium: "",
      utm_campaign: "",
      error_message: "",
      error_stack: "",
      error_resolved: false,
      metadata: {
        asset_id: asset.id,
        file_name: asset.file_name,
        platform: asset.platform,
      },
    });
  });

  const target = asset.download_url.startsWith("/")
    ? new URL(asset.download_url, request.url).toString()
    : asset.download_url;

  return NextResponse.redirect(target, { status: 302 });
}
