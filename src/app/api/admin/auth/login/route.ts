import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  ADMIN_COOKIE_NAME,
  getExpectedAdminToken,
  signAdminSessionCookie,
} from "@/lib/auth/token";
import { getDb } from "@/lib/db";

function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      token?: string;
      provider?: string;
    };

    if (body.provider === "github") {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
      if (!supabaseUrl || !supabaseAnon) {
        return NextResponse.json(
          {
            error:
              "GitHub OAuth icin NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY ortam degiskenleri gereklidir.",
          },
          { status: 400 }
        );
      }

      const origin = new URL(request.url).origin;
      const supabase = createClient(supabaseUrl, supabaseAnon);
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo: `${origin}/api/auth/callback`,
        },
      });
      if (error || !data.url) {
        return NextResponse.json(
          { error: error?.message || "GitHub OAuth baslatilamadi." },
          { status: 400 }
        );
      }
      return NextResponse.json({ redirectUrl: data.url });
    }

    const expected = getExpectedAdminToken();
    if (!expected) {
      return NextResponse.json(
        {
          error:
            "Production ortaminda ADMIN_ACCESS_TOKEN tanimli degil; lutfen GitHub OAuth ile giris yapin.",
        },
        { status: 403 }
      );
    }

    const submitted = (body.token ?? "").trim();
    if (!submitted || !constantTimeMatch(submitted, expected)) {
      return NextResponse.json(
        { error: "Gecersiz yonetici erisim anahtari." },
        { status: 401 }
      );
    }

    const cookieVal = await signAdminSessionCookie({
      actor: process.env.ADMIN_GITHUB_USERNAME || "mskus",
      method: "token",
    });

    const db = getDb();
    await db.recordEvent({
      project_id: null,
      source: "admin",
      event_type: "admin_login",
      event_name: "admin_token_login",
      session_hash: "admin_session",
      actor_label: process.env.ADMIN_GITHUB_USERNAME || "mskus",
      path_or_screen: "/admin/login",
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
      metadata: { method: "token" },
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, cookieVal, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Giris hatasi" },
      { status: 500 }
    );
  }
}
