import { NextResponse, type NextRequest } from "next/server";
import {
  isAdminRole,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isAdminApi =
    pathname.startsWith("/api/admin") || pathname.startsWith("/api/upload");
  const isAdminPage = pathname.startsWith("/dashboard");
  const isProfilePage = pathname.startsWith("/profil");

  if (!session) {
    if (isAdminApi) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    if (isAdminPage || isProfilePage) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  if ((isAdminPage || isAdminApi) && !isAdminRole(session.roleName)) {
    if (isAdminApi) {
      return NextResponse.json(
        { error: "Akses ditolak. Hanya admin yang diizinkan." },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profil/:path*",
    "/api/admin/:path*",
    "/api/upload",
  ],
};
