import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSessionCookie,
} from "@/lib/auth/token";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rewrite Yandex HTML verification and IndexNow TXT verification at root
  if (
    /^\/yandex_[a-zA-Z0-9]+\.html$/.test(pathname) ||
    /^\/[a-zA-Z0-9]{16,64}\.txt$/.test(pathname)
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/api/seo/verify";
    url.searchParams.set("target", pathname.slice(1));
    return NextResponse.rewrite(url);
  }

  // Protect /admin routes (excluding /admin/login)
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const cookieVal = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = await verifyAdminSessionCookie(cookieVal);
    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
