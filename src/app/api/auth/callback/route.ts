import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  getAllowedAdminIdentity,
  signAdminSessionCookie,
} from "@/lib/auth/token";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!code || !supabaseUrl || !supabaseAnon) {
    return NextResponse.redirect(new URL("/admin/login?error=oauth_missing", url.origin));
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseAnon, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          cookieStore.set(name, value, options)
        );
      },
    },
  });

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(new URL("/admin/login?error=oauth_failed", url.origin));
  }

  const allowed = getAllowedAdminIdentity();
  const userEmail = (data.user.email || "").toLowerCase();
  const githubUser = String(
    data.user.user_metadata?.user_name ||
      data.user.user_metadata?.preferred_username ||
      ""
  ).toLowerCase();

  const authorized =
    (allowed.githubUsername && githubUser === allowed.githubUsername) ||
    (allowed.email && userEmail === allowed.email);

  if (!authorized) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/admin/login?error=unauthorized_owner", url.origin));
  }

  const cookieVal = await signAdminSessionCookie({
    actor: githubUser || userEmail,
    method: "github_oauth",
  });

  const db = getDb();
  await db.recordEvent({
    project_id: null,
    source: "admin",
    event_type: "admin_login",
    event_name: "github_oauth_login",
    session_hash: "admin_session",
    actor_label: githubUser || userEmail,
    path_or_screen: "/api/auth/callback",
    app_version: "web",
    os_info: request.headers.get("user-agent")?.slice(0, 64) || "",
    device_model: "Admin Console",
    country_code: request.headers.get("x-vercel-ip-country") || "",
    referrer: "",
    search_engine: "none",
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    error_message: "",
    error_stack: "",
    error_resolved: false,
    metadata: { method: "github_oauth" },
  });

  const response = NextResponse.redirect(new URL("/admin", url.origin));
  response.cookies.set(ADMIN_COOKIE_NAME, cookieVal, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
