import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { logActivity } from "@/lib/library/activity-log";
import type { Book, BookCopy, BookWithStats } from "@/lib/library/types";
import { validateBookInput } from "@/lib/library/validation";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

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
      supabase.from("book_categories").select("id, name"),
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

    let result: BookWithStats[] = ((booksRes.data || []) as Book[]).map((book) => {
      const stats = copyStats.get(book.id) || { total: 0, available: 0 };
      return {
        ...book,
        category_name: book.category_id ? categoryMap.get(book.category_id) || null : null,
        total_copies: stats.total,
        available_copies: stats.available,
      };
    });

    if (categoryId) {
      result = result.filter((b) => b.category_id === categoryId);
    }

    if (search) {
      result = result.filter(
        (b) =>
          b.title.toLowerCase().includes(search) ||
          b.author.toLowerCase().includes(search) ||
          b.isbn.toLowerCase().includes(search) ||
          b.publisher.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ books: result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat daftar buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      title?: unknown;
      isbn?: unknown;
      author?: unknown;
      publisher?: unknown;
      publish_year?: unknown;
      category_id?: unknown;
      description?: unknown;
      cover_url?: unknown;
      initial_copies?: unknown;
    };

    const validation = validateBookInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const initialCopiesRaw =
      body.initial_copies !== undefined && body.initial_copies !== ""
        ? Number(body.initial_copies)
        : 0;

    if (
      !Number.isInteger(initialCopiesRaw) ||
      initialCopiesRaw < 0 ||
      initialCopiesRaw > 100
    ) {
      return NextResponse.json(
        { error: "Jumlah eksemplar awal harus 0 sampai 100." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: book, error } = await supabase
      .from("books")
      .insert(validation.data)
      .select("*")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    let createdCopies: BookCopy[] = [];
    if (initialCopiesRaw > 0) {
      const { data: copies, error: copyErr } = await supabase.rpc(
        "rpc_add_book_copies",
        {
          p_book_id: book.id,
          p_count: initialCopiesRaw,
          p_condition: "baik",
          p_notes: "Eksemplar awal saat input buku",
          p_actor_id: auth.user.userId,
        }
      );
      if (copyErr) {
        throw new Error(copyErr.message);
      }
      createdCopies = (copies || []) as BookCopy[];
    }

    await logActivity({
      actorId: auth.user.userId,
      action: "book.created",
      entityType: "book",
      entityId: book.id,
      metadata: {
        title: book.title,
        initial_copies: initialCopiesRaw,
      },
    });

    return NextResponse.json(
      { book, copies: createdCopies },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menambahkan buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
