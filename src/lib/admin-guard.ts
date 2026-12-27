import { NextResponse } from "next/server";
import {
  getVerifiedSessionUser,
  isAdminRole,
  isStaffRole,
  type VerifiedSessionUser,
} from "./auth";

export async function requireMemberApi(): Promise<
  | { ok: true; user: VerifiedSessionUser }
  | { ok: false; response: NextResponse }
> {
  const user = await getVerifiedSessionUser();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Sesi tidak valid atau akun sedang nonaktif." },
        { status: 401 }
      ),
    };
  }

  return { ok: true, user };
}

export async function requireStaffApi(): Promise<
  | { ok: true; user: VerifiedSessionUser }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireMemberApi();
  if (!auth.ok) return auth;

  if (!isStaffRole(auth.user.roleName)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Akses ditolak. Hanya admin atau petugas yang diizinkan." },
        { status: 403 }
      ),
    };
  }

  return auth;
}

export async function requireAdminApi(): Promise<
  | { ok: true; user: VerifiedSessionUser }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireMemberApi();
  if (!auth.ok) return auth;

  if (!isAdminRole(auth.user.roleName)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Akses ditolak. Hanya admin yang dapat melakukan aksi ini." },
        { status: 403 }
      ),
    };
  }

  return auth;
}
