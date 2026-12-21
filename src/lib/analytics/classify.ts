import crypto from "crypto";
import type { SearchEngine } from "@/lib/db/types";

export function classifySearchEngine(
  referrer: string | null | undefined,
  utmSource?: string | null
): SearchEngine {
  const combined = `${referrer || ""} ${utmSource || ""}`.toLowerCase();
  if (!combined.trim()) return "none";
  if (combined.includes("google.") || combined.includes("utm_source=google") || utmSource?.toLowerCase() === "google") {
    return "google";
  }
  if (
    combined.includes("yandex.") ||
    combined.includes("ya.ru") ||
    utmSource?.toLowerCase() === "yandex"
  ) {
    return "yandex";
  }
  if (
    combined.includes("bing.com") ||
    combined.includes("msn.com") ||
    utmSource?.toLowerCase() === "bing"
  ) {
    return "bing";
  }
  if (combined.includes("duckduckgo.com")) {
    return "duckduckgo";
  }
  if (referrer && referrer.trim().length > 0) {
    return "other";
  }
  return "none";
}

export function computeAnonymousSessionHash(
  ip: string | null | undefined,
  userAgent: string | null | undefined,
  providedSessionId?: string | null
): string {
  if (providedSessionId && providedSessionId.trim().length >= 8) {
    return providedSessionId.trim().slice(0, 64);
  }
  const dayBucket = new Date().toISOString().slice(0, 10);
  const salt = process.env.ANALYTICS_SALT || "dev-studio-hub-salt";
  const digest = crypto
    .createHash("sha256")
    .update(`${dayBucket}:${salt}:${ip || "0.0.0.0"}:${userAgent || "unknown"}`)
    .digest("hex");
  return `web_${digest.slice(0, 16)}`;
}

export function parseOsFromUserAgent(ua: string | null | undefined): string {
  const s = (ua || "").toLowerCase();
  if (!s) return "Unknown";
  if (s.includes("android")) return "Android";
  if (s.includes("iphone") || s.includes("ipad")) return "iOS";
  if (s.includes("mac os") || s.includes("macintosh")) return "macOS";
  if (s.includes("windows")) return "Windows";
  if (s.includes("linux")) return "Linux";
  if (s.includes("googlebot")) return "Googlebot";
  if (s.includes("yandexbot")) return "YandexBot";
  if (s.includes("bingbot")) return "Bingbot";
  return "Other";
}
