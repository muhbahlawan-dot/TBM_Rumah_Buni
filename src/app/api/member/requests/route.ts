import { NextResponse } from "next/server";
import { requireMemberApi } from "@/lib/admin-guard";
import { logActivity } from "@/lib/library/activity-log";
import { ensureMemberProfile } from "@/lib/library/queries";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const auth = await requireMemberApi();
  if (!auth.ok) return auth.response;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("borrow_requests")
      .select(
        "*, borrow_request_items(id, book_id, quantity, books:book_id(id, title, author, cover_url))"
      )
      .eq("user_id", auth.user.userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return NextResponse.json({ requests: data || [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat pengajuan peminjaman.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireMemberApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      book_id?: string;
      quantity?: number;
      notes?: string;
    };

    const bookId = (body.book_id || "").trim();
    const quantity = Number(body.quantity ?? 1);
    const notes = (body.notes || "").trim();

    if (!bookId) {
      return NextResponse.json(
        { error: "Buku wajib dipilih." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 3) {
      return NextResponse.json(
        { error: "Jumlah pengajuan harus antara 1 sampai 3 eksemplar." },
        { status: 400 }
      );
    }

    const { profile } = await ensureMemberProfile(auth.user.userId);
    if (profile.membership_status !== "aktif") {
      return NextResponse.json(
        { error: "Status keanggotaan Anda tidak aktif. Hubungi petugas perpustakaan." },
        { status: 403 }
      );
    }

    const supabase = getSupabaseAdmin();
    const [bookRes, copiesRes] = await Promise.all([
      supabase
        .from("books")
        .select("id, title")
        .eq("id", bookId)
        .is("archived_at", null)
        .maybeSingle(),
      supabase
        .from("book_copies")
        .select("id")
        .eq("book_id", bookId)
        .eq("status", "available")
        .is("archived_at", null),
    ]);

    if (bookRes.error) throw new Error(bookRes.error.message);
    if (!bookRes.data) {
      return NextResponse.json(
        { error: "Buku tidak ditemukan." },
        { status: 404 }
      );
    }

    const availableCount = (copiesRes.data || []).length;
    if (availableCount < quantity) {
      return NextResponse.json(
        {
          error: `Stok tersedia saat ini hanya ${availableCount} eksemplar.`,
        },
        { status: 400 }
      );
    }

    const { data: createdReq, error: reqErr } = await supabase
      .from("borrow_requests")
      .insert({
        user_id: auth.user.userId,
        status: "pending",
        notes,
      })
      .select("*")
      .single();

    if (reqErr) throw new Error(reqErr.message);

    const { error: itemErr } = await supabase
      .from("borrow_request_items")
      .insert({
        request_id: createdReq.id,
        book_id: bookId,
        quantity,
      });

    if (itemErr) {
      await supabase.from("borrow_requests").delete().eq("id", createdReq.id);
      throw new Error(itemErr.message);
    }

    await logActivity({
      actorId: auth.user.userId,
      action: "borrow_request.created",
      entityType: "borrow_request",
      entityId: createdReq.id,
      metadata: {
        request_code: createdReq.request_code,
        book_id: bookId,
        quantity,
      },
    });

    return NextResponse.json({ request: createdReq }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengirim pengajuan peminjaman.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
