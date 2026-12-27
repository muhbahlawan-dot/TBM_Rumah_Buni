import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { logActivity } from "@/lib/library/activity-log";
import { validateCategoryInput } from "@/lib/library/validation";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      name?: unknown;
      description?: unknown;
    };

    const validation = validateCategoryInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: duplicate } = await supabase
      .from("book_categories")
      .select("id")
      .neq("id", id)
      .or(`slug.eq.${validation.data.slug},name.ilike.${validation.data.name}`)
      .maybeSingle();

    if (duplicate) {
      return NextResponse.json(
        { error: "Nama kategori tersebut sudah dipakai." },
        { status: 409 }
      );
    }

    const { data, error } = await supabase
      .from("book_categories")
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
      action: "category.updated",
      entityType: "book_category",
      entityId: id,
      metadata: { name: data.name },
    });

    return NextResponse.json({ category: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui kategori.";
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

    const { error } = await supabase
      .from("book_categories")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", id)
      .is("archived_at", null);

    if (error) {
      throw new Error(error.message);
    }

    await logActivity({
      actorId: auth.user.userId,
      action: "category.archived",
      entityType: "book_category",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengarsipkan kategori.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
