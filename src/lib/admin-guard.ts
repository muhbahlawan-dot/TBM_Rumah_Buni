import { NextResponse } from "next/server";
import {
  getVerifiedSessionUser,
  isAdminRole,
  type VerifiedSessionUser,
} from "./auth";

export async function requireAdminApi(): Promise<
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

  if (!isAdminRole(user.roleName)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Akses ditolak. Hanya admin yang dapat melakukan aksi ini." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user };
}
