import { NextResponse, type NextRequest } from "next/server";
import {
  isAdminRole,
  isStaffRole,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isAdminApi =
    pathname.startsWith("/api/admin") || pathname.startsWith("/api/upload");
  const isLibraryApi = pathname.startsWith("/api/library");
  const isMemberApi = pathname.startsWith("/api/member");
  const isAdminOnlyDashboard =
    pathname.startsWith("/dashboard/news") ||
    pathname.startsWith("/dashboard/services") ||
    pathname.startsWith("/dashboard/users");
  const isDashboardPage = pathname.startsWith("/dashboard");
  const isMemberPage =
    pathname.startsWith("/profil") || pathname.startsWith("/anggota");

  if (!session) {
    if (isAdminApi || isLibraryApi || isMemberApi) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    if (isDashboardPage || isMemberPage) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  if ((isAdminOnlyDashboard || isAdminApi) && !isAdminRole(session.roleName)) {
    if (isAdminApi) {
      return NextResponse.json(
        { error: "Akses ditolak. Hanya admin yang diizinkan." },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (isDashboardPage && !isStaffRole(session.roleName)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (isLibraryApi && !isStaffRole(session.roleName)) {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya admin atau petugas yang diizinkan." },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profil/:path*",
    "/anggota/:path*",
    "/api/admin/:path*",
    "/api/library/:path*",
    "/api/member/:path*",
    "/api/upload",
  ],
};
