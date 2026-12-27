import { NextResponse } from "next/server";
import {
  findById,
  findOne,
  isDatabaseConfigured,
  type RoleRecord,
  type UserRecord,
} from "@/lib/db";
import { setSessionCookie, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Koneksi Supabase belum lengkap. Isi SUPABASE_SERVICE_ROLE_KEY di .env.local.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const user = await findOne<UserRecord>("Users", "email", email);
    if (!user) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Akun Anda sedang dinonaktifkan. Hubungi admin Rumah Buni." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const role = await findById<RoleRecord>("Roles", user.role_id);
    const roleName = role?.name || "user";

    await setSessionCookie({
      userId: user.id,
      name: user.name,
      email: user.email,
      roleId: user.role_id,
      roleName,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        roleName,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses login.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
