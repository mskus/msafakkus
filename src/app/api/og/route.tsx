import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "mskus.dev").slice(0, 64);
  const subtitle = (
    searchParams.get("subtitle") || "Minimalist Craft Studio & Distribution Hub"
  ).slice(0, 96);
  const badge = (searchParams.get("badge") || "STUDIO RELEASE").slice(0, 28);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09090B",
          color: "#FAFAFA",
          padding: "64px",
          border: "1px solid rgba(255,255,255,0.08)",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "22px",
              color: "#A1A1AA",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "999px",
                backgroundColor: "#10B981",
              }}
            />
            {badge}
          </div>
          <div style={{ fontSize: "20px", color: "#71717A" }}>mskus.dev</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.08,
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "#A1A1AA",
              lineHeight: 1.35,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#71717A",
          }}
        >
          <span>SHA-256 Verified Releases &bull; GitHub Synced</span>
          <span>Android / macOS / Web</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
