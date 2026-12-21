"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function PageBeacon({ projectSlug = "_studio" }: { projectSlug?: string }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const params = new URLSearchParams(window.location.search);
    const payload = {
      source: "web",
      event_type: "page_view",
      event_name: "page_view",
      path_or_screen: pathname,
      referrer: document.referrer || "",
      utm_source: params.get("utm_source") || "",
      utm_medium: params.get("utm_medium") || "",
      utm_campaign: params.get("utm_campaign") || "",
    };

    fetch(`/api/v1/projects/${encodeURIComponent(projectSlug)}/events`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }, [pathname, projectSlug]);

  return null;
}
