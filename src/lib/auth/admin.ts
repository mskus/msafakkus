import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSessionCookie,
  type AdminSessionPayload,
} from "./token";

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionCookie(token);
}

export async function requireAdminApi(): Promise<
  { session: AdminSessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Yetkisiz erisim. Lutfen admin oturumu acin." },
        { status: 401 }
      ),
    };
  }
  return { session };
}
