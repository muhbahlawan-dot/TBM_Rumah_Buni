import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import {
  isInventoryCode,
  isMemberCode,
  normalizeScannedCode,
} from "@/lib/library/barcode";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const code = normalizeScannedCode(searchParams.get("code") || "");
    if (!code) {
      return NextResponse.json(
        { error: "Kode barcode wajib diisi." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Lookup member card
    if (isMemberCode(code)) {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*, users:user_id(id, name, email, status)")
        .eq("member_number", code)
        .is("archived_at", null)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!profile) {
        return NextResponse.json(
          { error: `Kartu anggota "${code}" tidak ditemukan.` },
          { status: 404 }
        );
      }

      const { data: approvedRequests } = await supabase
        .from("borrow_requests")
        .select(
          "id, request_code, pickup_deadline, borrow_request_items(id, quantity, books:book_id(id, title))"
        )
        .eq("user_id", profile.user_id)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      return NextResponse.json({
        type: "member",
        member: profile,
        approved_requests: approvedRequests || [],
      });
    }

    // Lookup physical book copy
    if (isInventoryCode(code)) {
      const { data: copy, error } = await supabase
        .from("book_copies")
        .select("*, books:book_id(id, title, author, isbn, publisher)")
        .eq("inventory_code", code)
        .is("archived_at", null)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!copy) {
        return NextResponse.json(
          { error: `Barcode buku "${code}" tidak ditemukan.` },
          { status: 404 }
        );
      }

      let activeLoan: unknown = null;
      if (copy.status === "borrowed") {
        const { data: loanItem } = await supabase
          .from("loan_items")
          .select(
            "id, loan_id, loans:loan_id(id, loan_code, borrowed_at, due_at, user_id, users:user_id(id, name, email))"
          )
          .eq("copy_id", copy.id)
          .is("returned_at", null)
          .maybeSingle();
        activeLoan = loanItem || null;
      }

      return NextResponse.json({
        type: "book_copy",
        copy,
        active_loan: activeLoan,
      });
    }

    return NextResponse.json(
      {
        error: `Format barcode "${code}" tidak dikenali. Gunakan LIB-M###### (anggota) atau LIB-###### (buku).`,
      },
      { status: 400 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memeriksa barcode.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
