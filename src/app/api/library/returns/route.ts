import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { normalizeScannedCode } from "@/lib/library/barcode";
import type { BookCondition } from "@/lib/library/types";
import { getSupabaseAdmin } from "@/lib/supabase";

const VALID_CONDITIONS = new Set<BookCondition>(["baik", "rusak", "hilang"]);

export async function GET() {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("returns")
      .select(
        "*, loan_items:loan_item_id(id, copy_id, loan_id, book_copies:copy_id(inventory_code, books:book_id(id, title, author)), loans:loan_id(loan_code, users:user_id(id, name, email)))"
      )
      .order("returned_at", { ascending: false })
      .limit(100);

    if (error) throw new Error(error.message);
    return NextResponse.json({ returns: data || [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat riwayat pengembalian.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      inventory_code?: string;
      condition?: string;
      notes?: string;
      fine_amount?: number;
      fine_reason?: string;
    };

    const inventoryCode = normalizeScannedCode(body.inventory_code || "");
    const condition = (body.condition || "baik").trim().toLowerCase() as BookCondition;
    const notes = (body.notes || "").trim();
    const fineAmount = Number(body.fine_amount || 0);
    const fineReason = (body.fine_reason || "").trim();

    if (!inventoryCode) {
      return NextResponse.json(
        { error: "Barcode buku wajib dipindai." },
        { status: 400 }
      );
    }

    if (!VALID_CONDITIONS.has(condition)) {
      return NextResponse.json(
        { error: "Kondisi pengembalian harus baik, rusak, atau hilang." },
        { status: 400 }
      );
    }

    if (Number.isNaN(fineAmount) || fineAmount < 0) {
      return NextResponse.json(
        { error: "Nominal denda tidak valid." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("rpc_return_book", {
      p_inventory_code: inventoryCode,
      p_condition: condition,
      p_processed_by: auth.user.userId,
      p_notes: notes,
      p_fine_amount: fineAmount,
      p_fine_reason: fineReason,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses pengembalian buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
