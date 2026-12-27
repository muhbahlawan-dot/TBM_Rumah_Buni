import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  findOne,
  insertRow,
  isDatabaseConfigured,
  type RoleRecord,
  type UserRecord,
} from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { ensureMemberProfile } from "@/lib/library/queries";
import { validateMemberProfileInput } from "@/lib/library/validation";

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
      name?: string;
      email?: string;
      password?: string;
      phone?: string;
      address?: string;
      member_type?: string;
    };

    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    const profileValidation = validateMemberProfileInput({
      name,
      phone: body.phone ?? "",
      address: body.address ?? "",
      member_type: body.member_type ?? "umum",
    });

    if (!profileValidation.ok) {
      return NextResponse.json(
        { error: profileValidation.error },
        { status: 400 }
      );
    }

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap minimal 2 karakter." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi minimal 6 karakter." },
        { status: 400 }
      );
    }

    const existing = await findOne<UserRecord>("Users", "email", email);
    if (existing) {
      return NextResponse.json(
        { error: "Email tersebut sudah terdaftar. Silakan masuk." },
        { status: 409 }
      );
    }

    const userRole = await findOne<RoleRecord>("Roles", "name", "user");
    if (!userRole) {
      return NextResponse.json(
        {
          error:
            "Role default 'user' belum tersedia di database Supabase.",
        },
        { status: 500 }
      );
    }

    const now = new Date().toISOString();
    const passwordHash = await hashPassword(password);
    const newUser: Record<string, string> = {
      id: crypto.randomUUID(),
      name,
      email,
      password_hash: passwordHash,
      role_id: userRole.id,
      status: "active",
      created_at: now,
      updated_at: now,
    };

    await insertRow("Users", newUser);

    const { profile } = await ensureMemberProfile(newUser.id, {
      phone: profileValidation.data.phone,
      address: profileValidation.data.address,
      memberType: profileValidation.data.member_type,
    });

    await setSessionCookie({
      userId: newUser.id,
      name: newUser.name,
      email: newUser.email,
      roleId: userRole.id,
      roleName: userRole.name,
    });

    return NextResponse.json(
      {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          roleName: userRole.name,
          memberNumber: profile.member_number,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membuat akun baru.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
