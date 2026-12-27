import { NextResponse } from "next/server";
import type { Book, BookCopy, BookWithStats } from "@/lib/library/types";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ books: [], categories: [] });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const categoryId = (searchParams.get("category_id") || "").trim();

    const supabase = getSupabaseAdmin();
    const [booksRes, categoriesRes, copiesRes] = await Promise.all([
      supabase
        .from("books")
        .select("*")
        .is("archived_at", null)
        .order("created_at", { ascending: false }),
      supabase
        .from("book_categories")
        .select("id, name, slug")
        .is("archived_at", null)
        .order("name", { ascending: true }),
      supabase
        .from("book_copies")
        .select("book_id, status")
        .is("archived_at", null),
    ]);

    if (booksRes.error) throw new Error(booksRes.error.message);
    if (categoriesRes.error) throw new Error(categoriesRes.error.message);
    if (copiesRes.error) throw new Error(copiesRes.error.message);

    const categoryMap = new Map<string, string>(
      (categoriesRes.data || []).map((c) => [c.id, c.name])
    );

    const copyStats = new Map<string, { total: number; available: number }>();
    for (const copy of (copiesRes.data || []) as Pick<BookCopy, "book_id" | "status">[]) {
      const current = copyStats.get(copy.book_id) || { total: 0, available: 0 };
      current.total += 1;
      if (copy.status === "available") current.available += 1;
      copyStats.set(copy.book_id, current);
    }

    let books: BookWithStats[] = ((booksRes.data || []) as Book[]).map((book) => {
      const stats = copyStats.get(book.id) || { total: 0, available: 0 };
      return {
        ...book,
        category_name: book.category_id ? categoryMap.get(book.category_id) || null : null,
        total_copies: stats.total,
        available_copies: stats.available,
      };
    });

    if (categoryId) {
      books = books.filter((b) => b.category_id === categoryId);
    }

    if (search) {
      books = books.filter(
        (b) =>
          b.title.toLowerCase().includes(search) ||
          b.author.toLowerCase().includes(search) ||
          b.isbn.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({
      books,
      categories: categoriesRes.data || [],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat katalog buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
