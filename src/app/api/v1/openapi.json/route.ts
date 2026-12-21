import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const settings = await getDb().getSiteSettings();
  const baseUrl = (
    new URL(request.url).origin ||
    settings.canonical_url ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const spec = {
    openapi: "3.1.0",
    info: {
      title: `${settings.brand_name} — Multi-Project Integration & Telemetry API`,
      version: "1.1.0",
      description:
        "Merkezi proje vitrini, girenler-cikanlar oturum takibi, cokme bildirimi, uzaktan surum kontrolu (Force Update / Feature Flags) ve CI/CD surum yayinlama API'si.",
    },
    servers: [{ url: baseUrl }],
    components: {
      securitySchemes: {
        ProjectKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "X-Project-Key",
        },
      },
    },
    paths: {
      "/api/v1/projects/{slug}/handshake": {
        post: {
          summary: "Proje baglantisini dogrular ve canli durumu aktiflestirir",
          security: [{ ProjectKeyAuth: [] }],
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Baglanti dogrulandi ve endpoint/link haritasi donuldu" },
            "401": { description: "Gecersiz X-Project-Key" },
          },
        },
      },
      "/api/v1/projects/{slug}/config": {
        get: {
          summary: "Bakim modu, Force Update, duyuru, Feature Flags ve yasal linkleri doner",
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
            { name: "version_code", in: "query", required: false, schema: { type: "integer" } },
          ],
          responses: {
            "200": { description: "Konfigurasyon JSON yaniti" },
          },
        },
      },
      "/api/v1/projects/{slug}/events": {
        post: {
          summary: "Tekli veya toplu (batch) oturum, giris-cikis ve cokme olaylari gonderir",
          security: [{ ProjectKeyAuth: [] }],
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "201": { description: "Olay(lar) kaydedildi" },
          },
        },
      },
      "/api/v1/projects/{slug}/feedback": {
        post: {
          summary: "Geri bildirim, hata raporu veya Play Store hesap silme talebi gonderir",
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "201": { description: "Talep gelen kutusuna kaydedildi" },
          },
        },
      },
      "/api/v1/projects/{slug}/releases": {
        post: {
          summary: "CI/CD pipeline'dan otomatik yeni surum ve indirme dosyasi yayinlar",
          security: [{ ProjectKeyAuth: [] }],
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "201": { description: "Surum ve asset yayinlandi" },
          },
        },
      },
      "/api/v1/projects/{slug}/logs": {
        post: {
          summary: "Proje canli loglarini (debug/info/warn/error/fatal) tekli veya toplu gonderir",
          security: [{ ProjectKeyAuth: [] }],
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "201": { description: "Log(lar) kaydedildi" },
          },
        },
      },
      "/api/v1/projects/{slug}/ai-usage": {
        post: {
          summary: "Projenin yapay zeka token ve maliyet tuketimini kaydeder",
          security: [{ ProjectKeyAuth: [] }],
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "201": { description: "AI token kullanimi kaydedildi" },
          },
        },
      },
      "/api/v1/projects/{slug}/integration.md": {
        get: {
          summary: "Projeye ozel hazir Markdown entegrasyon rehberini indirir",
          security: [{ ProjectKeyAuth: [] }],
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
            { name: "download", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "text/markdown entegrasyon dosyasi" },
          },
        },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
    },
  });
}
