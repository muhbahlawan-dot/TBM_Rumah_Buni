import { NextResponse } from "next/server";
import { requireMemberApi } from "@/lib/admin-guard";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const auth = await requireMemberApi();
  if (!auth.ok) return auth.response;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("loans")
      .select(
        "*, loan_items(id, copy_id, returned_at, return_condition, book_copies:copy_id(inventory_code, books:book_id(id, title, author)))"
      )
      .eq("user_id", auth.user.userId)
      .order("borrowed_at", { ascending: false });

    if (error) throw new Error(error.message);
    return NextResponse.json({ loans: data || [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat riwayat peminjaman.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
