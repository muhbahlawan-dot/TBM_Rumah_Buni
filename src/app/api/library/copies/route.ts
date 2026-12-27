import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import type { BookCondition, BookCopy } from "@/lib/library/types";
import { getSupabaseAdmin } from "@/lib/supabase";

const VALID_CONDITIONS = new Set<BookCondition>(["baik", "rusak", "hilang"]);

export async function GET(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const bookId = (searchParams.get("book_id") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("book_copies")
      .select("*, books:book_id(id, title, author, isbn, category_id)")
      .is("archived_at", null)
      .order("inventory_code", { ascending: true });

    if (bookId) query = query.eq("book_id", bookId);
    if (status) query = query.eq("status", status);

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let copies = (data || []) as Array<
      BookCopy & {
        books: {
          id: string;
          title: string;
          author: string;
          isbn: string;
          category_id: string | null;
        } | null;
      }
    >;

    if (search) {
      copies = copies.filter(
        (c) =>
          c.inventory_code.toLowerCase().includes(search) ||
          (c.books?.title || "").toLowerCase().includes(search) ||
          (c.books?.author || "").toLowerCase().includes(search) ||
          (c.books?.isbn || "").toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ copies });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat data eksemplar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      book_id?: string;
      count?: number;
      condition?: string;
      notes?: string;
    };

    const bookId = (body.book_id || "").trim();
    const count = Number(body.count);
    const condition = (body.condition || "baik").trim().toLowerCase() as BookCondition;
    const notes = (body.notes || "").trim();

    if (!bookId) {
      return NextResponse.json(
        { error: "Buku wajib dipilih." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(count) || count < 1 || count > 100) {
      return NextResponse.json(
        { error: "Jumlah eksemplar harus antara 1 sampai 100." },
        { status: 400 }
      );
    }

    if (!VALID_CONDITIONS.has(condition)) {
      return NextResponse.json(
        { error: "Kondisi harus baik, rusak, atau hilang." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("rpc_add_book_copies", {
      p_book_id: bookId,
      p_count: count,
      p_condition: condition,
      p_notes: notes,
      p_actor_id: auth.user.userId,
    });

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({ copies: data || [] }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menambahkan eksemplar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
