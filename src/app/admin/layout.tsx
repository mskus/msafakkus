import { getAdminSession } from "@/lib/auth/admin";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) {
    // /admin/login uses this layout too when unauthenticated; render bare children
    return <>{children}</>;
  }

  return <AdminShell actor={session.actor}>{children}</AdminShell>;
}
