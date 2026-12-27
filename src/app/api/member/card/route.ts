import { NextResponse } from "next/server";
import { requireMemberApi } from "@/lib/admin-guard";
import { ensureMemberProfile } from "@/lib/library/queries";

export async function GET() {
  const auth = await requireMemberApi();
  if (!auth.ok) return auth.response;

  try {
    const { profile, card } = await ensureMemberProfile(auth.user.userId);
    if (!card) {
      return NextResponse.json(
        { error: "Kartu anggota aktif tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      member: {
        name: auth.user.name,
        email: auth.user.email,
        member_number: profile.member_number,
        member_type: profile.member_type,
        membership_status: profile.membership_status,
        registered_at: profile.registered_at,
      },
      card,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat kartu anggota.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
