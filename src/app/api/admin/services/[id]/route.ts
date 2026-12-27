import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-guard";
import {
  deleteRow,
  findById,
  updateRow,
  type ServiceRecord,
} from "@/lib/db";

const CATEGORY_LABELS: Record<string, string> = {
  baca: "Baca & Pinjam",
  anak: "Anak & Remaja",
  komunitas: "Komunitas",
};

const VALID_ICONS = new Set(["book", "spark", "community", "guide", "share"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const existing = await findById<ServiceRecord>("Services", id);
    if (!existing) {
      return NextResponse.json(
        { error: "Layanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as {
      category?: string;
      title?: string;
      summary?: string;
      detail?: string;
      icon?: string;
      featured?: boolean;
      sort_order?: number;
    };

    const nextCategory =
      body.category && CATEGORY_LABELS[body.category]
        ? body.category
        : existing.category;
    const nextTitle =
      body.title !== undefined ? body.title.trim() : existing.title;
    const nextSummary =
      body.summary !== undefined ? body.summary.trim() : existing.summary;
    const nextDetail =
      body.detail !== undefined ? body.detail.trim() : existing.detail;
    const nextIcon =
      body.icon && VALID_ICONS.has(body.icon) ? body.icon : existing.icon;

    if (nextTitle.length < 3 || !nextSummary || !nextDetail) {
      return NextResponse.json(
        { error: "Judul, ringkasan, dan info detail layanan wajib diisi." },
        { status: 400 }
      );
    }

    const updated = await updateRow<ServiceRecord>("Services", id, {
      category: nextCategory,
      category_label: CATEGORY_LABELS[nextCategory] || existing.category_label,
      title: nextTitle,
      summary: nextSummary,
      detail: nextDetail,
      icon: nextIcon,
      featured:
        body.featured !== undefined
          ? body.featured
            ? "true"
            : "false"
          : existing.featured,
      sort_order:
        body.sort_order !== undefined
          ? String(Number(body.sort_order) || 0)
          : existing.sort_order,
      updated_at: new Date().toISOString(),
    });

    return NextResponse.json({ service: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui layanan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const existing = await findById<ServiceRecord>("Services", id);
    if (!existing) {
      return NextResponse.json(
        { error: "Layanan tidak ditemukan." },
        { status: 404 }
      );
    }

    await deleteRow("Services", id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghapus layanan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
