import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("profiles")
      .select("*, users:user_id(id, name, email, status)")
      .is("archived_at", null)
      .order("registered_at", { ascending: false });

    if (error) throw new Error(error.message);

    let members = data || [];
    if (search) {
      members = members.filter((m) => {
        const user = m.users as { name?: string; email?: string } | null;
        return (
          String(m.member_number || "").toLowerCase().includes(search) ||
          String(user?.name || "").toLowerCase().includes(search) ||
          String(user?.email || "").toLowerCase().includes(search) ||
          String(m.phone || "").toLowerCase().includes(search)
        );
      });
    }

    return NextResponse.json({ members });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat data anggota.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
