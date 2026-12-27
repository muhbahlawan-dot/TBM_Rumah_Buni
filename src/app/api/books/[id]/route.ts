import { NextResponse } from "next/server";
import type { BookCopy } from "@/lib/library/types";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();

    const [bookRes, copiesRes] = await Promise.all([
      supabase
        .from("books")
        .select("*")
        .eq("id", id)
        .is("archived_at", null)
        .maybeSingle(),
      supabase
        .from("book_copies")
        .select("status")
        .eq("book_id", id)
        .is("archived_at", null),
    ]);

    if (bookRes.error) throw new Error(bookRes.error.message);
    if (!bookRes.data) {
      return NextResponse.json(
        { error: "Buku tidak ditemukan." },
        { status: 404 }
      );
    }

    let categoryName: string | null = null;
    if (bookRes.data.category_id) {
      const { data: cat } = await supabase
        .from("book_categories")
        .select("name")
        .eq("id", bookRes.data.category_id)
        .maybeSingle();
      categoryName = cat?.name || null;
    }

    const copies = (copiesRes.data || []) as Pick<BookCopy, "status">[];
    const totalCopies = copies.length;
    const availableCopies = copies.filter((c) => c.status === "available").length;

    return NextResponse.json({
      book: {
        ...bookRes.data,
        category_name: categoryName,
        total_copies: totalCopies,
        available_copies: availableCopies,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat detail buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
