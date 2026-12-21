export interface SdkGeneratorInput {
  baseUrl: string;
  slug: string;
  apiKeyPlaceholder: string;
}

export function generateWebScriptSnippet({
  baseUrl,
  slug,
  apiKeyPlaceholder,
}: SdkGeneratorInput): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `<!-- 1. Herhangi bir web sitenizin <head> veya <body> sonuna tek satir ekleyin -->
<script
  defer
  src="${cleanBase}/sdk/tracker.js"
  data-project="${slug}"
  data-key="${apiKeyPlaceholder}"
  data-version="1.0.0"
></script>

<!-- 2. (Opsiyonel) Kullanici giris/cikis, hata veya Feature Flags okuma -->
<script>
  // Kullanici giris yaptiginda:
  window.StudioHub?.login("usr_1042", { plan: "pro" });

  // Kullanici cikis yaptiginda:
  window.StudioHub?.logout("usr_1042");

  // Uzaktan Feature Flags, Bakim Modu ve Dinamik Sozlesme Linkleri:
  window.StudioHub?.getConfig().then((cfg) => {
    if (cfg.maintenance.active) alert(cfg.maintenance.message);
    console.log("Sozlesme linkleri:", cfg.links);
  });
</script>`;
}

export function generateAndroidKotlinSdk({
  baseUrl,
  slug,
  apiKeyPlaceholder,
}: SdkGeneratorInput): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `package dev.mskus.telemetry

import android.app.Activity
import android.app.Application
import android.os.Build
import android.os.Bundle
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID
import kotlin.concurrent.thread

/**
 * Dev Studio Hub — Tek Dosya Android Takip, Handshake & Uzaktan Kontrol SDK'si
 * Application.onCreate() icinde StudioHubTracker.init(this, versionName, versionCode) cagirin.
 */
object StudioHubTracker {
    private const val BASE_URL = "${cleanBase}"
    private const val PROJECT_SLUG = "${slug}"
    // Guvenlik icin BuildConfig.STUDIO_HUB_KEY uzerinden okumaniz onerilir:
    private const val PROJECT_KEY = "${apiKeyPlaceholder}"

    private val sessionId = "and_" + UUID.randomUUID().toString().replace("-", "").take(16)
    private var appVersionName = "1.0.0"
    private var appVersionCode = 1
    private var activeActivities = 0
    @Volatile var currentActor: String = ""

    data class LegalLinks(
        val projectPage: String,
        val downloadHub: String,
        val privacyPolicy: String,
        val terms: String,
        val accountDeletion: String
    )

    data class RemoteConfig(
        val maintenanceActive: Boolean,
        val maintenanceMessage: String,
        val mustUpdate: Boolean,
        val updateAvailable: Boolean,
        val latestVersionName: String,
        val downloadUrl: String,
        val announcementActive: Boolean,
        val announcementTitle: String,
        val announcementBody: String,
        val featureFlags: JSONObject,
        val links: LegalLinks
    )

    fun init(app: Application, versionName: String, versionCode: Int) {
        appVersionName = versionName
        appVersionCode = versionCode
        sendHandshake(app.packageName)

        val defaultHandler = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            sendEventSync(
                eventType = "app_crash",
                eventName = e.javaClass.simpleName,
                screen = "UncaughtException",
                errorMessage = e.message ?: "Fatal crash",
                errorStack = e.stackTraceToString().take(4000)
            )
            defaultHandler?.uncaughtException(t, e)
        }

        app.registerActivityLifecycleCallbacks(object : Application.ActivityLifecycleCallbacks {
            override fun onActivityStarted(activity: Activity) {
                if (activeActivities == 0) {
                    sendEvent("session_start", "app_foreground", activity.javaClass.simpleName)
                }
                activeActivities++
            }
            override fun onActivityResumed(activity: Activity) {
                sendEvent("page_view", "screen_view", activity.javaClass.simpleName)
            }
            override fun onActivityStopped(activity: Activity) {
                activeActivities = (activeActivities - 1).coerceAtLeast(0)
                if (activeActivities == 0) {
                    sendEvent("session_end", "app_background", activity.javaClass.simpleName)
                }
            }
            override fun onActivityCreated(a: Activity, b: Bundle?) {}
            override fun onActivityPaused(a: Activity) {}
            override fun onActivitySaveInstanceState(a: Activity, b: Bundle) {}
            override fun onActivityDestroyed(a: Activity) {}
        })
    }

    fun sendHandshake(packageId: String = "") {
        thread {
            try {
                val payload = JSONObject().apply {
                    put("sdk_platform", "android-kotlin")
                    put("sdk_version", "1.1.0")
                    put("app_version", appVersionName)
                    put("version_code", appVersionCode)
                    put("package_id", packageId)
                    put("capabilities", JSONArray(listOf("telemetry", "crash_reporting", "remote_config", "auth_sessions")))
                }
                postJson("\$BASE_URL/api/v1/projects/\$PROJECT_SLUG/handshake", payload)
            } catch (_: Exception) {}
        }
    }

    fun login(actorLabel: String) {
        currentActor = actorLabel
        sendEvent("auth_login", "user_login", "Auth")
    }

    fun logout() {
        sendEvent("auth_logout", "user_logout", "Auth")
        currentActor = ""
    }

    fun track(eventName: String, screen: String = "") {
        sendEvent("custom_event", eventName, screen)
    }

    fun submitFeedback(email: String, message: String, isBug: Boolean = false) {
        thread {
            try {
                val payload = JSONObject().apply {
                    put("submission_type", if (isBug) "bug_report" else "feedback")
                    put("contact_email", email)
                    put("message", message)
                    put("app_version", appVersionName)
                    put("device_info", "\${Build.MANUFACTURER} \${Build.MODEL} / Android \${Build.VERSION.RELEASE}")
                }
                postJson("\$BASE_URL/api/v1/projects/\$PROJECT_SLUG/feedback", payload)
            } catch (_: Exception) {}
        }
    }

    fun fetchRemoteConfig(onResult: (RemoteConfig?) -> Unit) {
        thread {
            try {
                val url = URL("\$BASE_URL/api/v1/projects/\$PROJECT_SLUG/config?version_code=\$appVersionCode")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 5000
                    readTimeout = 5000
                }
                val body = conn.inputStream.bufferedReader().readText()
                val json = JSONObject(body)
                val maint = json.getJSONObject("maintenance")
                val ver = json.getJSONObject("version")
                val ann = json.getJSONObject("announcement")
                val flags = json.optJSONObject("feature_flags") ?: JSONObject()
                val linksObj = json.optJSONObject("links") ?: JSONObject()

                onResult(
                    RemoteConfig(
                        maintenanceActive = maint.optBoolean("active"),
                        maintenanceMessage = maint.optString("message"),
                        mustUpdate = ver.optBoolean("must_update"),
                        updateAvailable = ver.optBoolean("update_available"),
                        latestVersionName = ver.optString("latest_name"),
                        downloadUrl = ver.optString("download_url"),
                        announcementActive = ann.optBoolean("active"),
                        announcementTitle = ann.optString("title"),
                        announcementBody = ann.optString("body"),
                        featureFlags = flags,
                        links = LegalLinks(
                            projectPage = linksObj.optString("project_page"),
                            downloadHub = linksObj.optString("download_hub"),
                            privacyPolicy = linksObj.optString("privacy_policy"),
                            terms = linksObj.optString("terms"),
                            accountDeletion = linksObj.optString("account_deletion")
                        )
                    )
                )
            } catch (_: Exception) {
                onResult(null)
            }
        }
    }

    private fun sendEvent(eventType: String, eventName: String, screen: String) {
        thread {
            sendEventSync(eventType, eventName, screen, "", "")
        }
    }

    private fun sendEventSync(
        eventType: String,
        eventName: String,
        screen: String,
        errorMessage: String,
        errorStack: String
    ) {
        try {
            val payload = JSONObject().apply {
                put("source", "android_sdk")
                put("event_type", eventType)
                put("event_name", eventName)
                put("session_id", sessionId)
                put("actor_label", currentActor)
                put("path_or_screen", screen)
                put("app_version", appVersionName)
                put("os_info", "Android \${Build.VERSION.RELEASE}")
                put("device_model", "\${Build.MANUFACTURER} \${Build.MODEL}")
                put("error_message", errorMessage)
                put("error_stack", errorStack)
            }
            postJson("\$BASE_URL/api/v1/projects/\$PROJECT_SLUG/events", payload)
        } catch (_: Exception) {}
    }

    private fun postJson(endpoint: String, payload: JSONObject) {
        val url = URL(endpoint)
        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            connectTimeout = 4000
            readTimeout = 4000
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("X-Project-Key", PROJECT_KEY)
        }
        conn.outputStream.use { it.write(payload.toString().toByteArray()) }
        conn.responseCode
        conn.disconnect()
    }
}`;
}

export function generateMacosSwiftSdk({
  baseUrl,
  slug,
  apiKeyPlaceholder,
}: SdkGeneratorInput): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `import Foundation

/// Dev Studio Hub — macOS / iOS Swift Istemcisi
final class StudioHubClient {
    static let shared = StudioHubClient()
    private let baseURL = "${cleanBase}"
    private let slug = "${slug}"
    private let projectKey = ProcessInfo.processInfo.environment["STUDIO_HUB_KEY"] ?? "${apiKeyPlaceholder}"
    private let sessionId = "mac_" + UUID().uuidString.prefix(12).lowercased()
    var currentActor: String = ""

    func handshake(appVersion: String, versionCode: Int, bundleId: String = Bundle.main.bundleIdentifier ?? "") {
        post(path: "handshake", body: [
            "sdk_platform": "macos-swift",
            "sdk_version": "1.0.0",
            "app_version": appVersion,
            "version_code": versionCode,
            "package_id": bundleId,
            "capabilities": ["telemetry", "remote_config", "auth_sessions"]
        ])
    }

    func sessionStart(screen: String = "MainWindow", appVersion: String) {
        sendEvent(type: "session_start", name: "app_launch", screen: screen, appVersion: appVersion)
    }

    func sessionEnd(screen: String = "MainWindow", appVersion: String) {
        sendEvent(type: "session_end", name: "app_terminate", screen: screen, appVersion: appVersion)
    }

    func login(actorLabel: String, appVersion: String) {
        currentActor = actorLabel
        sendEvent(type: "auth_login", name: "user_login", screen: "Auth", appVersion: appVersion)
    }

    func logout(appVersion: String) {
        sendEvent(type: "auth_logout", name: "user_logout", screen: "Auth", appVersion: appVersion)
        currentActor = ""
    }

    func fetchRemoteConfig(versionCode: Int, completion: @escaping ([String: Any]?) -> Void) {
        guard let url = URL(string: "\\(baseURL)/api/v1/projects/\\(slug)/config?version_code=\\(versionCode)") else {
            completion(nil)
            return
        }
        URLSession.shared.dataTask(with: url) { data, _, _ in
            guard let data,
                  let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                completion(nil)
                return
            }
            completion(json)
        }.resume()
    }

    private func sendEvent(type: String, name: String, screen: String, appVersion: String) {
        let os = ProcessInfo.processInfo.operatingSystemVersionString
        post(path: "events", body: [
            "source": "desktop_sdk",
            "event_type": type,
            "event_name": name,
            "session_id": sessionId,
            "actor_label": currentActor,
            "path_or_screen": screen,
            "app_version": appVersion,
            "os_info": "macOS \\(os)",
            "device_model": "Mac"
        ])
    }

    private func post(path: String, body: [String: Any]) {
        guard let url = URL(string: "\\(baseURL)/api/v1/projects/\\(slug)/\\(path)") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(projectKey, forHTTPHeaderField: "X-Project-Key")
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)
        URLSession.shared.dataTask(with: req).resume()
    }
}`;
}

export function generateFlutterDartSdk({
  baseUrl,
  slug,
  apiKeyPlaceholder,
}: SdkGeneratorInput): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `import 'dart:convert';
import 'dart:io';

/// Dev Studio Hub — Flutter / Dart Bagimsiz Istemci (ekstra paket gerektirmez)
class StudioHubClient {
  static const String baseUrl = '${cleanBase}';
  static const String projectSlug = '${slug}';
  static const String projectKey = '${apiKeyPlaceholder}';

  final String sessionId = 'flt_\${DateTime.now().millisecondsSinceEpoch}';
  String currentActor = '';

  Future<void> handshake({required String appVersion, required int versionCode, String packageId = ''}) async {
    await _post('handshake', {
      'sdk_platform': 'flutter-dart',
      'sdk_version': '1.0.0',
      'app_version': appVersion,
      'version_code': versionCode,
      'package_id': packageId,
      'capabilities': ['telemetry', 'crash_reporting', 'remote_config'],
    });
  }

  Future<void> login(String actorLabel, {String appVersion = '1.0.0'}) async {
    currentActor = actorLabel;
    await sendEvent(eventType: 'auth_login', eventName: 'user_login', screen: 'Auth', appVersion: appVersion);
  }

  Future<void> logout({String appVersion = '1.0.0'}) async {
    await sendEvent(eventType: 'auth_logout', eventName: 'user_logout', screen: 'Auth', appVersion: appVersion);
    currentActor = '';
  }

  Future<void> sendEvent({
    required String eventType,
    String eventName = '',
    String screen = '',
    String appVersion = '1.0.0',
    String errorMessage = '',
    String errorStack = '',
  }) async {
    await _post('events', {
      'source': Platform.isAndroid ? 'android_sdk' : 'desktop_sdk',
      'event_type': eventType,
      'event_name': eventName,
      'session_id': sessionId,
      'actor_label': currentActor,
      'path_or_screen': screen,
      'app_version': appVersion,
      'os_info': '\${Platform.operatingSystem} \${Platform.operatingSystemVersion}',
      'error_message': errorMessage,
      'error_stack': errorStack,
    });
  }

  Future<Map<String, dynamic>?> fetchConfig({int versionCode = 1}) async {
    try {
      final client = HttpClient();
      final req = await client.getUrl(Uri.parse('\$baseUrl/api/v1/projects/\$projectSlug/config?version_code=\$versionCode'));
      final res = await req.close();
      final raw = await utf8.decoder.bind(res).join();
      return jsonDecode(raw) as Map<String, dynamic>;
    } catch (_) {
      return null;
    }
  }

  Future<void> _post(String subpath, Map<String, dynamic> payload) async {
    try {
      final client = HttpClient();
      final req = await client.postUrl(Uri.parse('\$baseUrl/api/v1/projects/\$projectSlug/\$subpath'));
      req.headers.set('Content-Type', 'application/json');
      req.headers.set('X-Project-Key', projectKey);
      req.write(jsonEncode(payload));
      await req.close();
    } catch (_) {}
  }
}`;
}

export function generateTypeScriptClient({
  baseUrl,
  slug,
  apiKeyPlaceholder,
}: SdkGeneratorInput): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `// studio-hub.ts — Next.js / React / Node.js / Electron projeleriniz icin
const BASE_URL = process.env.NEXT_PUBLIC_STUDIO_HUB_URL || "${cleanBase}";
const SLUG = "${slug}";
const PROJECT_KEY = process.env.STUDIO_HUB_KEY || "${apiKeyPlaceholder}";

export async function handshakeStudioHub(appVersion = "1.0.0", versionCode = 1) {
  const res = await fetch(\`\${BASE_URL}/api/v1/projects/\${SLUG}/handshake\`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Project-Key": PROJECT_KEY },
    body: JSON.stringify({
      sdk_platform: "typescript",
      sdk_version: "1.1.0",
      app_version: appVersion,
      version_code: versionCode,
      capabilities: ["telemetry", "remote_config", "auth_sessions", "ci_releases"],
    }),
  });
  return res.json();
}

export async function getStudioConfig(versionCode = 1) {
  const res = await fetch(\`\${BASE_URL}/api/v1/projects/\${SLUG}/config?version_code=\${versionCode}\`, {
    cache: "no-store",
  });
  return res.json();
}

export async function sendStudioEvent(input: {
  event_type: "session_start" | "session_end" | "auth_login" | "auth_logout" | "custom_event" | "web_error";
  event_name?: string;
  session_id: string;
  actor_label?: string;
  path_or_screen?: string;
  error_message?: string;
}) {
  return fetch(\`\${BASE_URL}/api/v1/projects/\${SLUG}/events\`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Project-Key": PROJECT_KEY,
    },
    body: JSON.stringify({
      source: "web_sdk",
      ...input,
    }),
  });
}

export async function sendBatchStudioEvents(events: Array<Record<string, unknown>>) {
  return fetch(\`\${BASE_URL}/api/v1/projects/\${SLUG}/events\`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Project-Key": PROJECT_KEY },
    body: JSON.stringify({ events }),
  });
}`;
}

export function generateGithubActionsReleaseYaml({
  baseUrl,
  slug,
}: Omit<SdkGeneratorInput, "apiKeyPlaceholder">): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `# .github/workflows/studio-hub-release.yml
# GitHub Repository Secrets icine STUDIO_HUB_KEY ekleyin.
name: Publish Release to Dev Studio Hub

on:
  push:
    tags:
      - "v*"

jobs:
  notify-studio-hub:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # Ornek: Derlediginiz APK/DMG/ZIP dosyasinin SHA-256 ozetini hesaplayin
      # - name: Build Release Artifact
      #   run: ./gradlew assembleRelease

      - name: Publish Release Metadata to Studio Hub
        env:
          STUDIO_HUB_KEY: \${{ secrets.STUDIO_HUB_KEY }}
        run: |
          TAG="\${GITHUB_REF#refs/tags/}"
          curl -fsSL -X POST "${cleanBase}/api/v1/projects/${slug}/releases" \\
            -H "Content-Type: application/json" \\
            -H "X-Project-Key: \$STUDIO_HUB_KEY" \\
            -d "{
              \\"version_name\\": \\"\$TAG\\",
              \\"version_code\\": \${{ github.run_number }},
              \\"channel\\": \\"stable\\",
              \\"release_notes\\": \\"GitHub Actions ile otomatik yayinlandi (\$TAG).\\",
              \\"is_latest\\": true
            }"`;
}

export function generateCurlCommands({
  baseUrl,
  slug,
  apiKeyPlaceholder,
}: SdkGeneratorInput): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `# 1. Baglanti Testi (Handshake — Admin panelinde yesil bagli durumunu yakar)
curl -X POST "${cleanBase}/api/v1/projects/${slug}/handshake" \\
  -H "Content-Type: application/json" \\
  -H "X-Project-Key: ${apiKeyPlaceholder}" \\
  -d '{"sdk_platform":"cli-curl","sdk_version":"1.0.0","app_version":"1.0.0","version_code":1}'

# 2. Uzaktan Surum, Bakim, Feature Flag ve Sozlesme Linklerini Sorgula
curl "${cleanBase}/api/v1/projects/${slug}/config?version_code=1"

# 3. Canli Giren-Cikan / Oturum Sinyali Gonder
curl -X POST "${cleanBase}/api/v1/projects/${slug}/events" \\
  -H "Content-Type: application/json" \\
  -H "X-Project-Key: ${apiKeyPlaceholder}" \\
  -d '{
    "source": "android_sdk",
    "event_type": "auth_login",
    "event_name": "test_login",
    "session_id": "cli_test_001",
    "actor_label": "test_kullanici",
    "path_or_screen": "MainActivity",
    "app_version": "1.0.0",
    "os_info": "Android 15",
    "device_model": "Pixel 8"
  }'

# 4. Canli Entegrasyon Rehberi (.md) Dosyasini Indir
curl -H "X-Project-Key: ${apiKeyPlaceholder}" \\
  "${cleanBase}/api/v1/projects/${slug}/integration.md?download=1" -o STUDIO_HUB_${slug}.md`;
}
