import crypto from "crypto";
import type {
  ActivityEvent,
  AiAccount,
  AiUsageLog,
  DynamicPage,
  InboxSubmission,
  Project,
  ProjectLog,
  ProjectRelease,
  ReleaseAsset,
  SeoPingLog,
  SiteSettings,
} from "./types";

export interface LocalDbSchema {
  site_settings: SiteSettings;
  projects: Project[];
  project_releases: ProjectRelease[];
  release_assets: ReleaseAsset[];
  dynamic_pages: DynamicPage[];
  activity_events: ActivityEvent[];
  inbox_submissions: InboxSubmission[];
  seo_ping_logs: SeoPingLog[];
  project_logs: ProjectLog[];
  ai_accounts: AiAccount[];
  ai_usage_logs: AiUsageLog[];
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export function generateProjectApiKey(): {
  rawKey: string;
  hash: string;
  preview: string;
} {
  const random = crypto.randomBytes(18).toString("hex");
  const rawKey = `pk_live_${random}`;
  return {
    rawKey,
    hash: hashApiKey(rawKey),
    preview: `pk_live_${random.slice(0, 6)}...${random.slice(-4)}`,
  };
}

export function createInitialSeedData(): LocalDbSchema {
  const now = new Date();
  const iso = (minutesAgo: number) =>
    new Date(now.getTime() - minutesAgo * 60_000).toISOString();

  const androidProjectId = "11111111-1111-4111-8111-111111111101";
  const macProjectId = "11111111-1111-4111-8111-111111111102";
  const releaseAndroidId = "22222222-2222-4222-8222-222222222201";
  const releaseMacId = "22222222-2222-4222-8222-222222222202";

  // Deterministic demo key hashes (can be rotated anytime in Admin)
  const demoAndroidKey = "pk_live_android_demo_key_9f8e7d6c5b4a";
  const demoMacKey = "pk_live_macos_demo_key_1a2b3c4d5e6f";

  const site_settings: SiteSettings = {
    id: 1,
    brand_name: "mskus.dev",
    headline: "Android, macOS ve Web icin odakli yazilim urunleri.",
    subheadline:
      "GitHub ile tam senkronize acik kaynak projeler, SHA-256 dogrulanmis APK/DMG dagitimlari ve tek merkezden yonetilen canli urun ekosistemi.",
    bio: "Mobil ve masaustu platformlar icin dusuk gecikmeli, gizlilik odakli ve sade arayuzlu yazilim urunleri gelistiriyorum.",
    github_username: "mskus",
    contact_email: "msafakkus@gmail.com",
    canonical_url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    app_ads_txt: "# Google AdMob / Play Store app-ads.txt\n# Admin > SEO & Ayarlar bolumunden duzenleyebilirsiniz.\n",
    social_links: {
      github: "https://github.com/mskus",
      website: "https://mskus.dev",
    },
    google_site_verification: "",
    yandex_verification: "",
    bing_verification: "",
    indexnow_key: "studiohub8f3a9d2c4e1b7a605d9c2e4f1a",
    indexnow_enabled: true,
    updated_at: iso(5),
  };

  const projects: Project[] = [
    {
      id: androidProjectId,
      slug: "odak-not-android",
      github_repo_id: null,
      github_full_name: "mskus/odak-not-android",
      name: "Odak Not",
      tagline: "Cevrimdisi oncelikli, sifreli ve hizli Android not defteri.",
      description:
        "Jetpack Compose ile gelistirilmis, yerel Room veritabani kullanan, reklam ve gereksiz izinler icermeyen minimalist Android not ve gorev uygulamasi.",
      raw_readme: `# Odak Not (Android)\n\nJetpack Compose ve Material 3 temelleri uzerine kurulu, tamamen cihaz ici calisan hizli not uygulamasi.\n\n## Ozellikler\n- Anlik baslatma (<180ms cold start)\n- Yerel AES-256 not kilitleme\n- Markdown disa aktarma (.md / .zip)\n- Uzaktan surum kontrolu ve sessiz telemetry entegrasyonu\n\n## Kurulum\nIndirme merkezinden \`arm64-v8a\` veya evrensel APK paketini indirip SHA-256 ozetini dogrulayabilirsiniz.`,
      platform_type: "android",
      package_id: "dev.mskus.odaknot",
      primary_language: "Kotlin",
      topics: ["android", "kotlin", "jetpack-compose", "offline-first"],
      github_stars: 42,
      github_forks: 6,
      github_open_issues: 1,
      github_default_branch: "main",
      github_url: "https://github.com/mskus",
      source_zip_url: "https://github.com/mskus",
      play_store_url: "https://play.google.com/store",
      app_store_url: "",
      external_url: "",
      external_admin_url: "",
      health_check_url: "",
      custom_links: [],
      cover_image_url: "",
      screenshots: [
        {
          url: "",
          caption: "Ana calisma alani ve gunluk not akisi",
          device: "android",
        },
      ],
      is_published: true,
      is_featured: true,
      sort_order: 1,
      seo_title: "Odak Not Android APK Indir — Hizli ve Gizlilik Odakli Not Uygulamasi",
      seo_description:
        "Odak Not son surum APK indirme, SHA-256 dogrulama, gizlilik politikasi ve hesap silme merkezi.",
      application_category: "ProductivityApplication",
      api_key_hash: hashApiKey(demoAndroidKey),
      api_key_preview: "pk_live_androi...5b4a",
      allowed_origins: ["*"],
      maintenance_mode: false,
      maintenance_message:
        "Sunucu bakimi devam ediyor. Cevrimdisi notlariniz etkilenmez.",
      force_update: false,
      min_required_version_code: 12,
      announcement: {
        active: true,
        title: "v1.4.2 Yayinlandi",
        body: "Hizli Markdown disa aktarma ve Android 15 uyumlulugu eklendi.",
        url: "/projects/odak-not-android/download",
      },
      feature_flags: {
        markdown_export: true,
        biometric_lock: true,
        experimental_sync: false,
      },
      integration_status: {
        connected: true,
        last_handshake_at: iso(3),
        sdk_platform: "android-kotlin",
        sdk_version: "1.0.0",
        last_app_version: "1.4.2",
        capabilities: ["telemetry", "crash_reporting", "remote_config", "auth_sessions"],
      },
      github_synced_at: iso(15),
      created_at: iso(12000),
      updated_at: iso(15),
    },
    {
      id: macProjectId,
      slug: "keep-widget-mac",
      github_repo_id: null,
      github_full_name: "mskus/keep-widget-mac",
      name: "Keep Widget Mac",
      tagline: "macOS menu cubugu ve masaustu icin hafif sabit not araci.",
      description:
        "Sistem kaynaklarini yormadan macOS masaustunuzde ve menu cubugunda notlarinizi, kod parcaciklarinizi ve gunluk kontrol listelerinizi tutan native arac.",
      raw_readme: `# Keep Widget Mac\n\nmacOS icin hafif, klavye kisayolu odakli masaustu not ve snippet araci.\n\n## Teknik Mimari\n- Native pencere yonetimi ve dusuk RAM tuketimi\n- Global kisayol ile hizli erisim\n- Yerel JSON yedekleme`,
      platform_type: "macos",
      package_id: "dev.mskus.keepwidget",
      primary_language: "Swift",
      topics: ["macos", "swift", "desktop-widget", "productivity"],
      github_stars: 28,
      github_forks: 4,
      github_open_issues: 0,
      github_default_branch: "main",
      github_url: "https://github.com/mskus",
      source_zip_url: "https://github.com/mskus",
      play_store_url: "",
      app_store_url: "",
      external_url: "",
      external_admin_url: "",
      health_check_url: "",
      custom_links: [],
      cover_image_url: "",
      screenshots: [
        {
          url: "",
          caption: "macOS menu cubugu ve masaustu gorunumu",
          device: "macos",
        },
      ],
      is_published: true,
      is_featured: true,
      sort_order: 2,
      seo_title: "Keep Widget Mac — macOS Masaustu Not ve Arac Kutusu",
      seo_description:
        "Keep Widget Mac DMG ve kaynak kodu indirme sayfasi, surum notlari ve dokumantasyon.",
      application_category: "UtilitiesApplication",
      api_key_hash: hashApiKey(demoMacKey),
      api_key_preview: "pk_live_maco...5e6f",
      allowed_origins: ["*"],
      maintenance_mode: false,
      maintenance_message: "Bakim calismasi suruyor.",
      force_update: false,
      min_required_version_code: 4,
      announcement: {
        active: false,
        title: "",
        body: "",
        url: "",
      },
      feature_flags: {
        global_hotkey: true,
        auto_check_updates: true,
      },
      integration_status: {
        connected: true,
        last_handshake_at: iso(25),
        sdk_platform: "macos-swift",
        sdk_version: "1.0.0",
        last_app_version: "1.1.0",
        capabilities: ["telemetry", "remote_config"],
      },
      github_synced_at: iso(30),
      created_at: iso(20000),
      updated_at: iso(30),
    },
  ];

  const project_releases: ProjectRelease[] = [
    {
      id: releaseAndroidId,
      project_id: androidProjectId,
      github_release_id: null,
      version_name: "v1.4.2",
      version_code: 14,
      channel: "stable",
      release_notes:
        "- Android 15 edge-to-edge gorunum iyilestirmeleri\n- SHA-256 dogrulamali yedekleme disa aktarimi\n- Soguk baslatma suresi %22 kisaltildi",
      is_latest: true,
      published_at: iso(1440),
    },
    {
      id: releaseMacId,
      project_id: macProjectId,
      github_release_id: null,
      version_name: "v1.1.0",
      version_code: 5,
      channel: "stable",
      release_notes:
        "- Apple Silicon (arm64) ve Intel Universal derleme\n- Koyu mod kontrast ayarlari",
      is_latest: true,
      published_at: iso(2880),
    },
  ];

  const release_assets: ReleaseAsset[] = [
    {
      id: "33333333-3333-4333-8333-333333333301",
      release_id: releaseAndroidId,
      project_id: androidProjectId,
      label: "Android Universal APK (v1.4.2)",
      file_name: "odak-not-v1.4.2-universal.apk",
      platform: "android_apk",
      source_type: "external_url",
      download_url: "https://github.com/mskus",
      r2_object_key: "",
      file_size_bytes: 14_820_352,
      sha256_checksum:
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      min_android_sdk: 26,
      download_count: 184,
      created_at: iso(1440),
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      release_id: releaseAndroidId,
      project_id: androidProjectId,
      label: "Kaynak Kodu Arsivi (.zip)",
      file_name: "odak-not-v1.4.2-source.zip",
      platform: "source_zip",
      source_type: "github_release",
      download_url: "https://github.com/mskus",
      r2_object_key: "",
      file_size_bytes: 3_412_000,
      sha256_checksum: "",
      min_android_sdk: null,
      download_count: 47,
      created_at: iso(1440),
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      release_id: releaseMacId,
      project_id: macProjectId,
      label: "macOS Universal (.dmg)",
      file_name: "keep-widget-mac-v1.1.0.dmg",
      platform: "macos_dmg",
      source_type: "external_url",
      download_url: "https://github.com/mskus",
      r2_object_key: "",
      file_size_bytes: 9_650_110,
      sha256_checksum:
        "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
      min_android_sdk: null,
      download_count: 93,
      created_at: iso(2880),
    },
  ];

  const dynamic_pages: DynamicPage[] = [
    {
      id: "44444444-4444-4444-8444-444444444401",
      project_id: androidProjectId,
      slug: "privacy-policy",
      title: "Gizlilik Politikasi",
      page_type: "privacy_policy",
      content_markdown: `# Odak Not Gizlilik Politikasi\n\n**Son Guncelleme:** 14 Aralik 2026  \n**Paket Kimligi:** \`dev.mskus.odaknot\`  \n**Gelistirici Iletisim:** msafakkus@gmail.com\n\n## 1. Toplanan Veriler ve Amaci\nOdak Not, notlarinizi varsayilan olarak yalnizca kendi cihazinizda saklar. Uzaktan surum kontrolu ve anonim oturum/cokme tespiti icin yalnizca teknik cihaz modeli, uygulama surumu ve anonimlestirilmis oturum anahtari islenebilir.\n\n## 2. Ucuncu Taraf Paylasimi\nKisisel verileriniz ucuncu taraflara satilmaz veya reklam aglariyla paylasilmaz.\n\n## 3. Veri Silme Hakki\nVerilerinizin silinmesini talep etmek icin [Hesap ve Veri Silme](/projects/odak-not-android/delete-account) sayfasini kullanabilirsiniz.`,
      interactive_widget: "none",
      seo_title: "Odak Not Gizlilik Politikasi | Google Play Store",
      seo_description:
        "Odak Not Android uygulamasi resmi gizlilik politikasi ve veri isleme beyani.",
      noindex: false,
      is_published: true,
      updated_at: iso(60),
    },
    {
      id: "44444444-4444-4444-8444-444444444402",
      project_id: androidProjectId,
      slug: "terms",
      title: "Kullanim Sartlari",
      page_type: "terms",
      content_markdown: `# Odak Not Kullanim Sartlari (EULA)\n\nBu uygulamayi indirerek veya kullanarak asagidaki sartlari kabul etmis sayilirsiniz.\n\n## 1. Lisans Kapsami\nUygulama kisisel ve ticari olmayan kullanim icin saglanmaktadir. Acik kaynak kodlu bilesenler ilgili GitHub lisansina tabidir.\n\n## 2. Sorumluluk Siniri\nKullanici cihazdaki yerel yedeklerin saklanmasindan sorumludur.`,
      interactive_widget: "none",
      seo_title: "Odak Not Kullanim Sartlari",
      seo_description: "Odak Not kullanim sartlari ve son kullanici lisans sozlesmesi.",
      noindex: false,
      is_published: true,
      updated_at: iso(60),
    },
    {
      id: "44444444-4444-4444-8444-444444444403",
      project_id: androidProjectId,
      slug: "delete-account",
      title: "Hesap ve Veri Silme",
      page_type: "account_deletion",
      content_markdown: `# Hesap ve Veri Silme Talebi\n\nGoogle Play Store veri guvenligi politikasi geregi, **Odak Not** (\`dev.mskus.odaknot\`) uygulamasina ait tum uzak oturum ve telemetri kayitlarinizin kalici olarak silinmesini asagidaki form uzerinden talep edebilirsiniz.\n\n- Yerel cihaz verileri uygulamayi kaldirdiginizda aninda silinir.\n- Sunucu kayitlari talebinizden sonraki en gec **7 is gunu** icinde kalici olarak kaldirilir.`,
      interactive_widget: "account_deletion_form",
      seo_title: "Odak Not Hesap ve Veri Silme Talebi",
      seo_description: "Odak Not icin resmi Play Store hesap ve veri silme talep sayfasi.",
      noindex: false,
      is_published: true,
      updated_at: iso(60),
    },
    {
      id: "44444444-4444-4444-8444-444444444404",
      project_id: null,
      slug: "hakkimda",
      title: "Studyo Hakkinda",
      page_type: "custom",
      content_markdown: `# Studyo Hakkinda\n\nBu platform, gelistirdigim tum acik kaynak ve ticari yazilim projelerini tek bir merkezde toplamak, kullanicilara dogrulanabilir indirme baglantilari sunmak ve tum uygulamalarin canli sagligini izlemek icin tasarlandi.\n\n- **GitHub:** [@mskus](https://github.com/mskus)\n- **Iletisim:** msafakkus@gmail.com`,
      interactive_widget: "feedback_form",
      seo_title: "Hakkinda — mskus.dev",
      seo_description: "mskus.dev yazilim studyosu, mimari yaklasim ve iletisim kanallari.",
      noindex: false,
      is_published: true,
      updated_at: iso(120),
    },
  ];

  const activity_events: ActivityEvent[] = [
    {
      id: "55555555-5555-4555-8555-555555555501",
      project_id: androidProjectId,
      source: "android_sdk",
      event_type: "session_start",
      event_name: "app_foreground",
      session_hash: "sess_pixel8_a101",
      actor_label: "usr_4912",
      path_or_screen: "NotesHomeActivity",
      app_version: "1.4.2",
      os_info: "Android 15",
      device_model: "Pixel 8",
      country_code: "TR",
      referrer: "",
      search_engine: "none",
      utm_source: "",
      utm_medium: "",
      utm_campaign: "",
      error_message: "",
      error_stack: "",
      error_resolved: false,
      metadata: { network: "wifi" },
      created_at: iso(3),
    },
    {
      id: "55555555-5555-4555-8555-555555555502",
      project_id: androidProjectId,
      source: "android_sdk",
      event_type: "auth_login",
      event_name: "pin_unlock",
      session_hash: "sess_pixel8_a101",
      actor_label: "usr_4912",
      path_or_screen: "VaultUnlockScreen",
      app_version: "1.4.2",
      os_info: "Android 15",
      device_model: "Pixel 8",
      country_code: "TR",
      referrer: "",
      search_engine: "none",
      utm_source: "",
      utm_medium: "",
      utm_campaign: "",
      error_message: "",
      error_stack: "",
      error_resolved: false,
      metadata: { method: "biometric" },
      created_at: iso(2),
    },
    {
      id: "55555555-5555-4555-8555-555555555503",
      project_id: androidProjectId,
      source: "web",
      event_type: "page_view",
      event_name: "page_view",
      session_hash: "sess_web_yandex_91",
      actor_label: "",
      path_or_screen: "/projects/odak-not-android/download",
      app_version: "web",
      os_info: "Android",
      device_model: "Mobile Browser",
      country_code: "TR",
      referrer: "https://yandex.com.tr/search/?text=odak+not+apk",
      search_engine: "yandex",
      utm_source: "yandex",
      utm_medium: "organic",
      utm_campaign: "",
      error_message: "",
      error_stack: "",
      error_resolved: false,
      metadata: {},
      created_at: iso(8),
    },
    {
      id: "55555555-5555-4555-8555-555555555504",
      project_id: androidProjectId,
      source: "web",
      event_type: "asset_download",
      event_name: "download_apk",
      session_hash: "sess_web_yandex_91",
      actor_label: "",
      path_or_screen: "/d/33333333-3333-4333-8333-333333333301",
      app_version: "v1.4.2",
      os_info: "Android",
      device_model: "Mobile Browser",
      country_code: "TR",
      referrer: "https://yandex.com.tr/",
      search_engine: "yandex",
      utm_source: "yandex",
      utm_medium: "organic",
      utm_campaign: "",
      error_message: "",
      error_stack: "",
      error_resolved: false,
      metadata: { file: "odak-not-v1.4.2-universal.apk" },
      created_at: iso(7),
    },
    {
      id: "55555555-5555-4555-8555-555555555505",
      project_id: macProjectId,
      source: "web",
      event_type: "page_view",
      event_name: "page_view",
      session_hash: "sess_web_google_44",
      actor_label: "",
      path_or_screen: "/projects/keep-widget-mac",
      app_version: "web",
      os_info: "macOS",
      device_model: "Desktop",
      country_code: "TR",
      referrer: "https://www.google.com/",
      search_engine: "google",
      utm_source: "google",
      utm_medium: "organic",
      utm_campaign: "",
      error_message: "",
      error_stack: "",
      error_resolved: false,
      metadata: {},
      created_at: iso(18),
    },
    {
      id: "55555555-5555-4555-8555-555555555506",
      project_id: macProjectId,
      source: "desktop_sdk",
      event_type: "session_end",
      event_name: "app_quit",
      session_hash: "sess_mbp_m3_07",
      actor_label: "mac_studio_01",
      path_or_screen: "MenuBarPopover",
      app_version: "1.1.0",
      os_info: "macOS 15.2",
      device_model: "MacBook Pro",
      country_code: "DE",
      referrer: "",
      search_engine: "none",
      utm_source: "",
      utm_medium: "",
      utm_campaign: "",
      error_message: "",
      error_stack: "",
      error_resolved: false,
      metadata: { duration_sec: 420 },
      created_at: iso(25),
    },
    {
      id: "55555555-5555-4555-8555-555555555507",
      project_id: androidProjectId,
      source: "web",
      event_type: "page_view",
      event_name: "page_view",
      session_hash: "sess_web_bing_19",
      actor_label: "",
      path_or_screen: "/",
      app_version: "web",
      os_info: "Windows",
      device_model: "Desktop",
      country_code: "US",
      referrer: "https://www.bing.com/",
      search_engine: "bing",
      utm_source: "bing",
      utm_medium: "organic",
      utm_campaign: "",
      error_message: "",
      error_stack: "",
      error_resolved: false,
      metadata: {},
      created_at: iso(42),
    },
  ];

  const inbox_submissions: InboxSubmission[] = [
    {
      id: "66666666-6666-4666-8666-666666666601",
      project_id: androidProjectId,
      submission_type: "feedback",
      contact_email: "kullanici@example.com",
      account_identifier: "",
      message: "v1.4.2 guncellemesindeki Markdown disa aktarma cok hizli calisiyor.",
      app_version: "1.4.2",
      device_info: "Pixel 8 / Android 15",
      status: "open",
      created_at: iso(90),
    },
  ];

  const seo_ping_logs: SeoPingLog[] = [
    {
      id: "77777777-7777-4777-8777-777777777701",
      engine: "indexnow",
      urls: ["/", "/projects/odak-not-android", "/projects/keep-widget-mac"],
      status_code: 200,
      response_summary: "Baslangic indeksleme haritasi hazir (canli ortamda otomatik ping).",
      created_at: iso(120),
    },
  ];

  const project_logs: ProjectLog[] = [
    {
      id: "88888888-8888-4888-8888-888888888801",
      project_id: androidProjectId,
      level: "info",
      source: "android",
      message: "Uygulama baslatildi ve uzaktan konfigurasyon senkronize edildi.",
      actor_label: "pixel8_user_01",
      request_path: "/api/v1/projects/odak-not-android/config",
      context: { version: "1.4.2", coldStartMs: 142 },
      created_at: iso(4),
    },
  ];

  const ai_accounts: AiAccount[] = [];
  const ai_usage_logs: AiUsageLog[] = [];

  return {
    site_settings,
    projects,
    project_releases,
    release_assets,
    dynamic_pages,
    activity_events,
    inbox_submissions,
    seo_ping_logs,
    project_logs,
    ai_accounts,
    ai_usage_logs,
  };
}
