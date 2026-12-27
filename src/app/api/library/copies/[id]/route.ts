import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { logActivity } from "@/lib/library/activity-log";
import type { BookCondition, CopyStatus } from "@/lib/library/types";
import { getSupabaseAdmin } from "@/lib/supabase";

const VALID_STATUSES = new Set<CopyStatus>([
  "available",
  "reserved",
  "borrowed",
  "maintenance",
  "lost",
]);
const VALID_CONDITIONS = new Set<BookCondition>(["baik", "rusak", "hilang"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: string;
      condition?: string;
      notes?: string;
    };

    const supabase = getSupabaseAdmin();
    const { data: current, error: findErr } = await supabase
      .from("book_copies")
      .select("*")
      .eq("id", id)
      .is("archived_at", null)
      .maybeSingle();

    if (findErr) throw new Error(findErr.message);
    if (!current) {
      return NextResponse.json(
        { error: "Eksemplar tidak ditemukan." },
        { status: 404 }
      );
    }

    if (current.status === "borrowed" && body.status && body.status !== "borrowed") {
      return NextResponse.json(
        {
          error:
            "Eksemplar sedang dipinjam. Proses perubahan status lewat halaman Pengembalian.",
        },
        { status: 400 }
      );
    }

    const nextStatus = (body.status ?? current.status) as CopyStatus;
    const nextCondition = (body.condition ?? current.condition) as BookCondition;
    const nextNotes =
      body.notes !== undefined ? String(body.notes).trim() : current.notes;

    if (!VALID_STATUSES.has(nextStatus)) {
      return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
    }
    if (!VALID_CONDITIONS.has(nextCondition)) {
      return NextResponse.json({ error: "Kondisi tidak valid." }, { status: 400 });
    }

    const { data: updated, error } = await supabase
      .from("book_copies")
      .update({
        status: nextStatus,
        condition: nextCondition,
        notes: nextNotes,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    await logActivity({
      actorId: auth.user.userId,
      action: "copy.updated",
      entityType: "book_copy",
      entityId: id,
      metadata: {
        inventory_code: updated.inventory_code,
        status: updated.status,
        condition: updated.condition,
      },
    });

    return NextResponse.json({ copy: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui eksemplar.";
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

    const { data: current } = await supabase
      .from("book_copies")
      .select("id, status, inventory_code")
      .eq("id", id)
      .is("archived_at", null)
      .maybeSingle();

    if (!current) {
      return NextResponse.json(
        { error: "Eksemplar tidak ditemukan." },
        { status: 404 }
      );
    }

    if (current.status === "borrowed" || current.status === "reserved") {
      return NextResponse.json(
        { error: "Eksemplar sedang dipinjam atau dipesan sehingga tidak dapat diarsipkan." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("book_copies")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", id);

    if (error) throw new Error(error.message);

    await logActivity({
      actorId: auth.user.userId,
      action: "copy.archived",
      entityType: "book_copy",
      entityId: id,
      metadata: { inventory_code: current.inventory_code },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengarsipkan eksemplar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
