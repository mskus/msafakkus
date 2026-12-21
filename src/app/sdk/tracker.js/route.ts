import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;

  const script = `(function () {
  if (typeof window === "undefined") return;
  var scriptEl = document.currentScript || document.querySelector('script[data-project]');
  if (!scriptEl) return;

  var projectSlug = scriptEl.getAttribute("data-project");
  var projectKey = scriptEl.getAttribute("data-key") || "";
  var baseUrl = (scriptEl.getAttribute("data-endpoint") || "${origin}").replace(/\\/+$/, "");
  var appVersion = scriptEl.getAttribute("data-version") || "web";
  if (!projectSlug) return;

  var STORAGE_KEY = "studiohub_sid_" + projectSlug;
  var sessionId = "";
  try {
    sessionId = sessionStorage.getItem(STORAGE_KEY) || "";
    if (!sessionId) {
      sessionId = "w_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      sessionStorage.setItem(STORAGE_KEY, sessionId);
    }
  } catch (e) {
    sessionId = "w_" + Math.random().toString(36).slice(2, 10);
  }

  var urlParams = new URLSearchParams(window.location.search);
  var utmSource = urlParams.get("utm_source") || "";
  var utmMedium = urlParams.get("utm_medium") || "";
  var utmCampaign = urlParams.get("utm_campaign") || "";
  var currentActor = "";

  function sendEvent(eventType, extra) {
    var payload = Object.assign({
      source: "web_sdk",
      event_type: eventType,
      session_id: sessionId,
      actor_label: currentActor,
      path_or_screen: window.location.pathname + window.location.search,
      app_version: appVersion,
      referrer: document.referrer || "",
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign
    }, extra || {});

    var endpoint = baseUrl + "/api/v1/projects/" + encodeURIComponent(projectSlug) + "/events";
    try {
      fetch(endpoint, {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          "X-Project-Key": projectKey
        },
        body: JSON.stringify(payload)
      }).catch(function () {});
    } catch (err) {}
  }

  sendEvent("session_start", { event_name: "web_session_start" });
  sendEvent("page_view", { event_name: "page_view" });

  var lastPath = window.location.pathname;
  var origPush = history.pushState;
  history.pushState = function () {
    origPush.apply(this, arguments);
    if (window.location.pathname !== lastPath) {
      lastPath = window.location.pathname;
      sendEvent("page_view", { event_name: "spa_navigate" });
    }
  };
  window.addEventListener("popstate", function () {
    if (window.location.pathname !== lastPath) {
      lastPath = window.location.pathname;
      sendEvent("page_view", { event_name: "spa_popstate" });
    }
  });

  var hbTimer = setInterval(function () {
    if (document.visibilityState === "visible") {
      sendEvent("session_heartbeat", { event_name: "heartbeat" });
    }
  }, 30000);

  window.addEventListener("pagehide", function () {
    clearInterval(hbTimer);
    sendEvent("session_end", { event_name: "pagehide" });
  });

  window.addEventListener("error", function (evt) {
    sendEvent("web_error", {
      event_name: "window_error",
      error_message: evt.message || "Uncaught Error",
      error_stack: (evt.filename || "") + ":" + (evt.lineno || 0) + ":" + (evt.colno || 0)
    });
  });

  window.addEventListener("unhandledrejection", function (evt) {
    var reason = evt.reason;
    sendEvent("web_error", {
      event_name: "unhandled_rejection",
      error_message: reason && reason.message ? reason.message : String(reason || "Promise rejected"),
      error_stack: reason && reason.stack ? String(reason.stack).slice(0, 4000) : ""
    });
  });

  window.StudioHub = {
    login: function (actorLabel, meta) {
      currentActor = String(actorLabel || "");
      sendEvent("auth_login", { event_name: "user_login", actor_label: currentActor, metadata: meta || {} });
    },
    logout: function (actorLabel, meta) {
      var label = String(actorLabel || currentActor || "");
      sendEvent("auth_logout", { event_name: "user_logout", actor_label: label, metadata: meta || {} });
      currentActor = "";
    },
    track: function (name, meta) {
      sendEvent("custom_event", { event_name: String(name || "custom"), metadata: meta || {} });
    },
    reportError: function (err, meta) {
      sendEvent("web_error", {
        event_name: "manual_error",
        error_message: err && err.message ? err.message : String(err),
        error_stack: err && err.stack ? String(err.stack).slice(0, 4000) : "",
        metadata: meta || {}
      });
    },
    sendFeedback: function (payload) {
      var fbEndpoint = baseUrl + "/api/v1/projects/" + encodeURIComponent(projectSlug) + "/feedback";
      return fetch(fbEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Project-Key": projectKey },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json(); });
    },
    getConfig: function () {
      var cfgEndpoint = baseUrl + "/api/v1/projects/" + encodeURIComponent(projectSlug) + "/config";
      return fetch(cfgEndpoint).then(function (r) { return r.json(); });
    }
  };
})();`;

  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
