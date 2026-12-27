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
      .from("loans")
      .select(
        "*, users:user_id(id, name, email), loan_items(id, copy_id, returned_at, return_condition, book_copies:copy_id(inventory_code, books:book_id(id, title, author)))"
      )
      .order("borrowed_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ loans: data || [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat data peminjaman.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      user_id?: string;
      copy_ids?: string[];
      due_at?: string;
      request_id?: string | null;
      notes?: string;
    };

    const userId = (body.user_id || "").trim();
    const copyIds = Array.isArray(body.copy_ids)
      ? Array.from(new Set(body.copy_ids.map((id) => String(id).trim()).filter(Boolean)))
      : [];

    if (!userId) {
      return NextResponse.json(
        { error: "Identitas anggota wajib dipindai terlebih dahulu." },
        { status: 400 }
      );
    }

    if (copyIds.length === 0) {
      return NextResponse.json(
        { error: "Pindai minimal satu barcode buku." },
        { status: 400 }
      );
    }

    const dueDate = body.due_at
      ? new Date(body.due_at)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    if (Number.isNaN(dueDate.getTime())) {
      return NextResponse.json(
        { error: "Tanggal jatuh tempo tidak valid." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("rpc_checkout_loan", {
      p_user_id: userId,
      p_copy_ids: copyIds,
      p_processed_by: auth.user.userId,
      p_due_at: dueDate.toISOString(),
      p_request_id: body.request_id || null,
      p_notes: (body.notes || "").trim(),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mencatat peminjaman.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
