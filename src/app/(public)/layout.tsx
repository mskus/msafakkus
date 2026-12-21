import { getDb } from "@/lib/db";
import { SiteHeader, SiteFooter } from "@/components/showcase/site-header";
import { PageBeacon } from "@/components/showcase/page-beacon";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getDb().getSiteSettings();

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <SiteHeader settings={settings} />
      <PageBeacon projectSlug="_studio" />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
    </div>
  );
}
