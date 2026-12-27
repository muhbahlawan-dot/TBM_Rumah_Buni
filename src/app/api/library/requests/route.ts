import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") || "").trim();

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("borrow_requests")
      .select(
        "*, users:user_id(id, name, email), borrow_request_items(id, book_id, quantity, books:book_id(id, title, author))"
      )
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    // Attach member numbers
    const userIds = Array.from(
      new Set((data || []).map((r) => r.user_id).filter(Boolean))
    );
    const profileMap = new Map<
      string,
      { member_number: string; membership_status: string }
    >();

    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, member_number, membership_status")
        .in("user_id", userIds);

      for (const p of profiles || []) {
        profileMap.set(p.user_id, {
          member_number: p.member_number,
          membership_status: p.membership_status,
        });
      }
    }

    const requests = (data || []).map((r) => ({
      ...r,
      member: profileMap.get(r.user_id) || null,
    }));

    return NextResponse.json({ requests });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat permintaan peminjaman.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
