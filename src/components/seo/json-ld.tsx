export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function buildHomeJsonLd(input: {
  baseUrl: string;
  brandName: string;
  headline: string;
  bio: string;
  githubUsername: string;
  socialLinks: Record<string, string | undefined>;
}) {
  const cleanBase = input.baseUrl.replace(/\/+$/, "");
  const sameAs = Object.values(input.socialLinks).filter(
    (v): v is string => typeof v === "string" && v.startsWith("http")
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${cleanBase}/#website`,
        url: cleanBase,
        name: input.brandName,
        description: input.headline,
        inLanguage: "tr-TR",
      },
      {
        "@type": "Person",
        "@id": `${cleanBase}/#person`,
        name: input.githubUsername,
        alternateName: input.brandName,
        description: input.bio || input.headline,
        url: cleanBase,
        sameAs,
      },
      {
        "@type": "ProfilePage",
        "@id": `${cleanBase}/#profile`,
        url: cleanBase,
        name: `${input.brandName} — Yazilim Projeleri ve Indirme Merkezi`,
        mainEntity: { "@id": `${cleanBase}/#person` },
      },
    ],
  };
}

export function buildSoftwareAppJsonLd(input: {
  baseUrl: string;
  slug: string;
  name: string;
  description: string;
  platformType: string;
  applicationCategory: string;
  versionName: string;
  downloadUrl: string;
  fileSizeBytes?: number;
  githubUsername: string;
  stars: number;
  screenshotUrl?: string;
}) {
  const cleanBase = input.baseUrl.replace(/\/+$/, "");
  const osMap: Record<string, string> = {
    android: "Android",
    macos: "macOS",
    web: "Web",
    cli: "Linux, macOS, Windows",
    library: "Cross-platform",
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type":
          input.platformType === "android"
            ? "MobileApplication"
            : "SoftwareApplication",
        name: input.name,
        description: input.description,
        url: `${cleanBase}/projects/${input.slug}`,
        downloadUrl: input.downloadUrl,
        operatingSystem: osMap[input.platformType] || "Cross-platform",
        applicationCategory: input.applicationCategory || "UtilitiesApplication",
        softwareVersion: input.versionName || "1.0.0",
        fileSize: input.fileSizeBytes
          ? `${(input.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`
          : undefined,
        screenshot: input.screenshotUrl || undefined,
        author: {
          "@type": "Person",
          name: input.githubUsername,
          url: cleanBase,
        },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "TRY",
        },
        interactionStatistic: {
          "@type": "InteractionCounter",
          interactionType: "https://schema.org/LikeAction",
          userInteractionCount: input.stars,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Projeler",
            item: cleanBase,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: input.name,
            item: `${cleanBase}/projects/${input.slug}`,
          },
        ],
      },
    ],
  };
}
