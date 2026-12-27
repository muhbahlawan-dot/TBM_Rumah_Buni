import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { logActivity } from "@/lib/library/activity-log";
import { validateCategoryInput } from "@/lib/library/validation";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("book_categories")
      .select("*")
      .is("archived_at", null)
      .order("name", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({ categories: data || [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat kategori buku.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      name?: unknown;
      description?: unknown;
    };

    const validation = validateCategoryInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from("book_categories")
      .select("id")
      .or(`slug.eq.${validation.data.slug},name.ilike.${validation.data.name}`)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "Kategori dengan nama tersebut sudah ada." },
        { status: 409 }
      );
    }

    const { data, error } = await supabase
      .from("book_categories")
      .insert(validation.data)
      .select("*")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    await logActivity({
      actorId: auth.user.userId,
      action: "category.created",
      entityType: "book_category",
      entityId: data.id,
      metadata: { name: data.name },
    });

    return NextResponse.json({ category: data }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menambah kategori.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
