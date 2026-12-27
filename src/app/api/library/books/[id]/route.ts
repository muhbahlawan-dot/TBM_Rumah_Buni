import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { logActivity } from "@/lib/library/activity-log";
import { validateBookInput } from "@/lib/library/validation";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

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
        .select("*")
        .eq("book_id", id)
        .is("archived_at", null)
        .order("inventory_code", { ascending: true }),
    ]);

    if (bookRes.error) throw new Error(bookRes.error.message);
    if (!bookRes.data) {
      return NextResponse.json(
        { error: "Buku tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      book: bookRes.data,
      copies: copiesRes.data || [],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat detail buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      title?: unknown;
      isbn?: unknown;
      author?: unknown;
      publisher?: unknown;
      publish_year?: unknown;
      category_id?: unknown;
      description?: unknown;
      cover_url?: unknown;
    };

    const validation = validateBookInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("books")
      .update(validation.data)
      .eq("id", id)
      .is("archived_at", null)
      .select("*")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    await logActivity({
      actorId: auth.user.userId,
      action: "book.updated",
      entityType: "book",
      entityId: id,
      metadata: { title: data.title },
    });

    return NextResponse.json({ book: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();

    const { data: activeCopies } = await supabase
      .from("book_copies")
      .select("id")
      .eq("book_id", id)
      .in("status", ["borrowed", "reserved"])
      .is("archived_at", null)
      .limit(1);

    if (activeCopies && activeCopies.length > 0) {
      return NextResponse.json(
        {
          error:
            "Buku tidak dapat diarsipkan karena masih ada eksemplar yang sedang dipinjam atau dipesan.",
        },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("books")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", id)
      .is("archived_at", null);

    if (error) {
      throw new Error(error.message);
    }

    await logActivity({
      actorId: auth.user.userId,
      action: "book.archived",
      entityType: "book",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengarsipkan buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
