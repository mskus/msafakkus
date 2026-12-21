import type { DynamicPage, Project } from "@/lib/db/types";
import {
  generateAndroidKotlinSdk,
  generateGithubActionsReleaseYaml,
  generateMacosSwiftSdk,
  generateTypeScriptClient,
  generateWebScriptSnippet,
} from "./generators";

export interface PromptContextInput {
  project: Project;
  baseUrl: string;
  apiKey: string;
  pages?: DynamicPage[];
}

export interface AiPromptCard {
  id: "full_auto" | "auth_sessions" | "remote_control" | "play_store_legal" | "cicd_release";
  title: string;
  badge: string;
  summary: string;
  prompt: string;
}

function resolveProjectLinks(
  project: Project,
  baseUrl: string,
  pages: DynamicPage[] = []
) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const pageBySlug = new Map(pages.map((pg) => [pg.slug, pg]));
  const hasPrivacy = pageBySlug.has("privacy-policy");
  const hasTerms = pageBySlug.has("terms");
  const hasDelete = pageBySlug.has("delete-account");

  return {
    cleanBase,
    projectPage: `${cleanBase}/projects/${project.slug}`,
    downloadHub: `${cleanBase}/projects/${project.slug}/download`,
    privacyPolicy: hasPrivacy
      ? `${cleanBase}/projects/${project.slug}/privacy-policy`
      : `${cleanBase}/projects/${project.slug}/privacy-policy`,
    terms: hasTerms
      ? `${cleanBase}/projects/${project.slug}/terms`
      : `${cleanBase}/projects/${project.slug}/terms`,
    accountDeletion: hasDelete
      ? `${cleanBase}/projects/${project.slug}/delete-account`
      : `${cleanBase}/projects/${project.slug}/delete-account`,
    configApi: `${cleanBase}/api/v1/projects/${project.slug}/config`,
    eventsApi: `${cleanBase}/api/v1/projects/${project.slug}/events`,
    handshakeApi: `${cleanBase}/api/v1/projects/${project.slug}/handshake`,
    feedbackApi: `${cleanBase}/api/v1/projects/${project.slug}/feedback`,
    releasesApi: `${cleanBase}/api/v1/projects/${project.slug}/releases`,
    integrationMdUrl: `${cleanBase}/api/v1/projects/${project.slug}/integration.md`,
  };
}

export function buildProjectIntegrationMarkdown({
  project,
  baseUrl,
  apiKey,
  pages = [],
}: PromptContextInput): string {
  const links = resolveProjectLinks(project, baseUrl, pages);
  const sdkInput = {
    baseUrl: links.cleanBase,
    slug: project.slug,
    apiKeyPlaceholder: apiKey,
  };

  let primarySdkBlock = "";
  if (project.platform_type === "android") {
    primarySdkBlock = `### Android Kotlin Tek Dosya SDK (\`StudioHubTracker.kt\`)\n\`\`\`kotlin\n${generateAndroidKotlinSdk(sdkInput)}\n\`\`\``;
  } else if (project.platform_type === "macos") {
    primarySdkBlock = `### macOS / iOS Swift Istemcisi (\`StudioHubClient.swift\`)\n\`\`\`swift\n${generateMacosSwiftSdk(sdkInput)}\n\`\`\``;
  } else {
    primarySdkBlock = `### 1-Satir Web Betigi\n\`\`\`html\n${generateWebScriptSnippet(sdkInput)}\n\`\`\`\n\n### TypeScript / Next.js Istemcisi (\`studio-hub.ts\`)\n\`\`\`ts\n${generateTypeScriptClient(sdkInput)}\n\`\`\``;
  }

  return `# Dev Studio Hub Entegrasyon Rehberi — ${project.name}

Bu dosya, **${project.name}** (\`${project.slug}\`) projesini merkezi **Dev Studio Hub** yonetim, telemetri, uzaktan surum kontrolu ve sozlesme platformuna baglamak icin hazirlanmis tek kaynak (single source of truth) dokumanidir. AI kodlama ajanlari (Antigravity, Cursor, Claude Code) bu dosyayi dogrudan okuyarak tum entegrasyonu otomatik kurabilir.

---

## 1. Proje Kimlik ve Baglanti Bilgileri

- **Proje Adi:** ${project.name}
- **Proje Slug:** \`${project.slug}\`
- **Platform:** \`${project.platform_type}\`
- **Paket / Bundle ID:** \`${project.package_id || "belirtilmedi"}\`
- **Hub Base URL:** \`${links.cleanBase}\`
- **API Anahtari (\`X-Project-Key\`):** \`${apiKey}\`

### Canli Vitrin, Baglantilar ve Play Store Uyum Adresleri
- **Proje Mikro-Sitesi:** ${links.projectPage}
- **Indirme Merkezi (APK/DMG + QR + SHA-256):** ${links.downloadHub}
- **Resmi Baglantilar Sayfasi (Link Hub):** ${links.cleanBase}/projects/${project.slug}/links
- **Gizlilik Politikasi:** ${links.privacyPolicy}
- **Kullanim Sartlari:** ${links.terms}
- **Hesap ve Veri Silme:** ${links.accountDeletion}

---

## 2. AI Kodlama Ajani Uygulama Talimati (Adim Adim)

Bu depoda calisan AI ajani olarak asagidaki adimlari sirayla uygula:

1. **Anahtari Guvenli Sakla:** \`${apiKey}\` degerini dogrudan git'e acik commit etmek yerine ortam degiskenine (\`.env.local\` -> \`STUDIO_HUB_KEY\`, Android'de \`local.properties\` / \`BuildConfig.STUDIO_HUB_KEY\`) yaz ve ornek anahtari \`.env.example\` icine dokumante et.
2. **SDK Dosyasini Ekle:** Asagidaki Bolum 4'teki hazir SDK kodunu projenin uygun dizinine ekle.
3. **Acilista Handshake & Uzaktan Kontrolu Bagla:**
   - Uygulama acilisinda \`POST ${links.handshakeApi}\` istegini gonder (Admin panelinde proje "Bagli" durumuna gecer).
   - \`GET ${links.configApi}?version_code=<MEVCUT_KOD>\` yanitini oku:
     - \`maintenance.active == true\` ise \`maintenance.message\` goster.
     - \`version.must_update == true\` ise kullaniciyi \`version.download_url\` adresine yonlendiren zorunlu guncelleme ekrani ac.
     - \`announcement.active == true\` ise uygulama ici duyuru banner'i goster.
     - \`feature_flags\` haritasini okuyarak ozellikleri uzaktan ac/kapat.
4. **Girenler-Cikanlar (Oturum & Auth) ve Cokme Takibi:**
   - Uygulama on plana geldiginde \`session_start\`, arka plana/kapandiginda \`session_end\`, kullanici giris yaptiginda \`auth_login\`, cikis yaptiginda \`auth_logout\` gonder.
   - Yakalanmamis hatalari \`app_crash\` (mobil) veya \`web_error\` (web) olarak \`POST ${links.eventsApi}\` ucuna ilet.
5. **Ayarlar / Hakkinda Ekranina Sozlesme ve Indirme Linklerini Ekle:**
   - Gizlilik Politikasi, Kullanim Sartlari ve Hesap Silme linklerini hardcoded yazmak yerine \`GET /config\` icindeki \`links\` nesnesinden veya yukaridaki URL'lerden ac.
6. **Baglantiyi Dogrula:** Kurulum bittiginde Bolum 6'daki \`curl\` handshake komutunu calistir ve HTTP 200 \`"connected": true\` dondugunu onayla.

---

## 3. REST API Sozlesmesi

| Amac | Method & Endpoint | Yetki |
| :--- | :--- | :--- |
| Baglanti Dogrulama (Handshake) | \`POST ${links.handshakeApi}\` | \`X-Project-Key\` |
| Uzaktan Konfigurasyon & Linkler | \`GET ${links.configApi}?version_code=1\` | Public |
| Tekli / Toplu Olay & Giren-Cikan | \`POST ${links.eventsApi}\` | \`X-Project-Key\` |
| Canli Yapilandirilmis Log Akisi | \`POST ${links.cleanBase}/api/v1/projects/${project.slug}/logs\` | \`X-Project-Key\` |
| Yapay Zeka Token & Maliyet Bildirimi | \`POST ${links.cleanBase}/api/v1/projects/${project.slug}/ai-usage\` | \`X-Project-Key\` |
| Geri Bildirim & Hesap Silme | \`POST ${links.feedbackApi}\` | Public / Key |
| CI/CD Otomatik Surum Yayini | \`POST ${links.releasesApi}\` | \`X-Project-Key\` |
| Guncel Entegrasyon Dokumani | \`GET ${links.integrationMdUrl}\` | \`X-Project-Key\` |

### \`POST /events\` Toplu (Batch) veya Tekli Govde Ornegi
\`\`\`json
{
  "events": [
    {
      "source": "${project.platform_type === "android" ? "android_sdk" : project.platform_type === "macos" ? "desktop_sdk" : "web_sdk"}",
      "event_type": "auth_login",
      "event_name": "user_signed_in",
      "session_id": "sess_abc123",
      "actor_label": "usr_4912",
      "path_or_screen": "HomeScreen",
      "app_version": "1.0.0"
    }
  ]
}
\`\`\`

---

## 4. Platforma Ozel Hazir SDK Kodu

${primarySdkBlock}

---

## 5. CI/CD Otomatik Surum Yayinlama (\`.github/workflows/studio-hub-release.yml\`)

\`\`\`yaml
${generateGithubActionsReleaseYaml({ baseUrl: links.cleanBase, slug: project.slug })}
\`\`\`

---

## 6. Baglanti Dogrulama Komutu

\`\`\`bash
curl -fsSL -X POST "${links.handshakeApi}" \\
  -H "Content-Type: application/json" \\
  -H "X-Project-Key: ${apiKey}" \\
  -d '{"sdk_platform":"${project.platform_type}","sdk_version":"1.0.0","app_version":"1.0.0","version_code":1}'
\`\`\`
`;
}

export function buildAiPromptCards({
  project,
  baseUrl,
  apiKey,
  pages = [],
}: PromptContextInput): AiPromptCard[] {
  const links = resolveProjectLinks(project, baseUrl, pages);

  return [
    {
      id: "full_auto",
      title: "1. Tam Otomatik Kurulum Promptu (Tek Hamlede Her Seye Bagla)",
      badge: "ONERILEN",
      summary:
        "Antigravity, Cursor veya Claude Code'a tek seferde yapistirin; API, SDK, girenler-cikanlar, Force Update ve Play Store linklerini tamamen kurar.",
      prompt: `Bu projeyi merkezi Dev Studio Hub platformuma tam entegre etmeni istiyorum.

Baglanti Bilgileri:
- Hub Base URL: ${links.cleanBase}
- Project Slug: ${project.slug}
- Platform: ${project.platform_type}
- Package/Bundle ID: ${project.package_id || "projeden oku"}
- X-Project-Key: ${apiKey}

Canli Entegrasyon Dokumani:
- Asagidaki adresten tam teknik rehberi okuyabilirsin (veya proje kokune STUDIO_HUB_${project.slug}.md olarak indirebilirsin):
  curl -H "X-Project-Key: ${apiKey}" "${links.integrationMdUrl}"

Yapılacaklar:
1. Projeyi ve mevcut klasor yapisini incele.
2. API anahtarini guvenli env / BuildConfig yapisina al (dogrudan acik metin birakma).
3. Platforma uygun StudioHub istemcisini projeye ekle (${project.platform_type === "android" ? "StudioHubTracker.kt" : project.platform_type === "macos" ? "StudioHubClient.swift" : "/sdk/tracker.js + studio-hub.ts"}).
4. Uygulama acilisinda POST ${links.handshakeApi} istegiyle baglantiyi kaydet.
5. GET ${links.configApi}?version_code=<MEVCUT> sorgusuyla Bakim Modu, Zorunlu Guncelleme (Force Update), Duyuru ve Feature Flags kontrollerini bagla.
6. Kullanici giris/cikislarinda auth_login/auth_logout, oturum acilis/kapanisinda session_start/session_end ve yakalanmamis hatalarda app_crash/web_error gonder.
7. Ayarlar/Hakkinda ekranina Privacy Policy (${links.privacyPolicy}), Terms (${links.terms}), Hesap Silme (${links.accountDeletion}) ve Indirme Merkezi (${links.downloadHub}) baglantilarini ekle.
8. Son adimda POST ${links.handshakeApi} testini calistirip basarili dondugunu dogrula.`,
    },
    {
      id: "auth_sessions",
      title: "2. Girenler-Cikanlar (Login, Logout & Aktif Oturum) Promptu",
      badge: "TELEMETRI",
      summary:
        "Projendeki mevcut giris-cikis ve ekran gecislerini Dev Studio Hub Canli Akisina baglar.",
      prompt: `Bu projedeki kullanici giris/cikis ve ekran gecislerini Dev Studio Hub Canli Akisina bagla:
- Endpoint: POST ${links.eventsApi}
- Header: X-Project-Key: ${apiKey}
- Mevcut auth servisini bul: kullanici giris yaptiginda event_type="auth_login", cikis yaptiginda event_type="auth_logout" ve actor_label alanina maskelenmis/anonim kullanici ID gonder.
- Uygulama acildiginda "session_start", kapandiginda/arka plana gectiginde "session_end" ve ekran degisimlerinde "page_view" (path_or_screen) gonder.
- Global hata yakalayici ekleyerek beklenmeyen hatalari "app_crash" veya "web_error" olarak ilet.`,
    },
    {
      id: "remote_control",
      title: "3. Force Update, Bakim Modu & Feature Flags Promptu",
      badge: "UZAKTAN KONTROL",
      summary:
        "Uygulamayi yeniden yayinlamadan bakima alma, zorunlu guncelleme ve uzaktan ozellik acip kapatma ekler.",
      prompt: `Bu projeye Dev Studio Hub uzerinden uzaktan yonetim ekle:
- Acilista GET ${links.configApi}?version_code=<UYGULAMA_SURUM_KODU> cagrisini yap (ag hatasi olursa uygulamayi bloklama, guvenli fallback kullan).
- maintenance.active == true ise maintenance.message metnini tam ekran bakim uyarisi olarak goster.
- version.must_update == true ise kullaniciyi version.download_url (${links.downloadHub}) adresine yonlendiren zorunlu guncelleme diyalogu goster.
- announcement.active == true ise banner goster; feature_flags JSON objesini uygulama genelinde FeatureFlag helper'i uzerinden okunabilir yap.`,
    },
    {
      id: "play_store_legal",
      title: "4. Play Store Sozlesme, Hesap Silme & Geri Bildirim Promptu",
      badge: "PLAY STORE",
      summary:
        "Gizlilik Politikasi, Kullanim Sartlari, Hesap Silme ve uygulama ici geri bildirim formunu baglar.",
      prompt: `Bu uygulamanin Ayarlar / Hakkinda ekranina resmi yasal linkleri ve geri bildirim formunu entegre et:
- Gizlilik Politikasi URL: ${links.privacyPolicy}
- Kullanim Sartlari URL: ${links.terms}
- Hesap ve Veri Silme URL: ${links.accountDeletion}
- Resmi Indirme & Surum Notlari: ${links.downloadHub}
- Uygulama ici "Hata Bildir / Geri Bildirim Gonder" formu icin POST ${links.feedbackApi} ucuna {"submission_type":"feedback"|"bug_report","contact_email","message","app_version","device_info"} gonderen sade bir arayuz ekle.`,
    },
    {
      id: "cicd_release",
      title: "5. GitHub Actions Otomatik APK / Surum Yayinlama Promptu",
      badge: "CI/CD",
      summary:
        "Yeni tag (v*) olusturuldugunda derlenen dosyayi ve SHA-256 ozetini otomatik Studio Hub Indirme Merkezine yayinlar.",
      prompt: `Bu repoya .github/workflows/studio-hub-release.yml dosyasini ekle:
- v* tag'i pushlandiginda projeyi derle, cikan APK/DMG/ZIP dosyasinin sha256sum degerini hesapla.
- Ardindan POST ${links.releasesApi} ucuna X-Project-Key (\${{ secrets.STUDIO_HUB_KEY }}) basligiyla version_name, version_code, release_notes ve asset (download_url, sha256_checksum, file_size_bytes) bilgilerini gondererek Studio Hub Indirme Merkezini otomatik guncelle.`,
    },
  ];
}
