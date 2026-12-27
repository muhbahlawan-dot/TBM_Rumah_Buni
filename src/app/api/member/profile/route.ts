import { NextResponse } from "next/server";
import { requireMemberApi } from "@/lib/admin-guard";
import {
  ensureMemberProfile,
  updateOwnMemberProfile,
} from "@/lib/library/queries";
import { validateMemberProfileInput } from "@/lib/library/validation";

export async function GET() {
  const auth = await requireMemberApi();
  if (!auth.ok) return auth.response;

  try {
    const data = await ensureMemberProfile(auth.user.userId);
    return NextResponse.json({
      user: {
        id: auth.user.userId,
        name: auth.user.name,
        email: auth.user.email,
        roleName: auth.user.roleName,
      },
      profile: data.profile,
      card: data.card,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat profil anggota.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireMemberApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      name?: unknown;
      phone?: unknown;
      address?: unknown;
      member_type?: unknown;
    };

    const validation = validateMemberProfileInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const updated = await updateOwnMemberProfile(
      auth.user.userId,
      validation.data
    );

    return NextResponse.json({
      profile: updated.profile,
      card: updated.card,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui profil anggota.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
