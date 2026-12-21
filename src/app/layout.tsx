import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import { getDb } from "@/lib/db";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const ibmPlex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getDb().getSiteSettings();
  const baseUrl = (
    settings.canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const verificationOther: Record<string, string> = {};
  if (settings.bing_verification?.trim()) {
    verificationOther["msvalidate.01"] = settings.bing_verification.trim();
  }

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: `${settings.brand_name} — ${settings.headline}`,
      template: `%s | ${settings.brand_name}`,
    },
    description: settings.subheadline || settings.bio,
    alternates: {
      canonical: baseUrl,
      types: {
        "application/rss+xml": `${baseUrl}/feed.xml`,
      },
    },
    verification: {
      google: settings.google_site_verification?.trim() || undefined,
      yandex: settings.yandex_verification?.trim() || undefined,
      other: Object.keys(verificationOther).length > 0 ? verificationOther : undefined,
    },
    openGraph: {
      type: "website",
      locale: "tr_TR",
      url: baseUrl,
      siteName: settings.brand_name,
      title: `${settings.brand_name} — ${settings.headline}`,
      description: settings.subheadline,
      images: [
        {
          url: `/api/og?title=${encodeURIComponent(settings.brand_name)}&subtitle=${encodeURIComponent(settings.headline)}`,
          width: 1200,
          height: 630,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.brand_name,
      description: settings.subheadline,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      data-theme="dark"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${ibmPlex.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('studio_theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
