import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { logActivity } from "@/lib/library/activity-log";
import type { MembershipStatus } from "@/lib/library/types";
import { getSupabaseAdmin } from "@/lib/supabase";

const VALID_STATUSES = new Set<MembershipStatus>([
  "aktif",
  "nonaktif",
  "dibekukan",
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as { membership_status?: string };
    const status = (body.membership_status || "").trim().toLowerCase() as MembershipStatus;

    if (!VALID_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "Status harus aktif, nonaktif, atau dibekukan." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("profiles")
      .update({ membership_status: status })
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    await logActivity({
      actorId: auth.user.userId,
      action: "member.status_updated",
      entityType: "profile",
      entityId: id,
      metadata: {
        member_number: data.member_number,
        membership_status: status,
      },
    });

    return NextResponse.json({ member: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui status anggota.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
