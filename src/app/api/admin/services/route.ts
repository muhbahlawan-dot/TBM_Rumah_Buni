import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-guard";
import { insertRow, listTable, type ServiceRecord } from "@/lib/db";

const CATEGORY_LABELS: Record<string, string> = {
  baca: "Baca & Pinjam",
  anak: "Anak & Remaja",
  komunitas: "Komunitas",
};

const VALID_ICONS = new Set(["book", "spark", "community", "guide", "share"]);

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const services = await listTable<ServiceRecord>("Services");
    const sorted = [...services].sort(
      (a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0)
    );
    return NextResponse.json({ services: sorted });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat daftar layanan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      category?: string;
      title?: string;
      summary?: string;
      detail?: string;
      icon?: string;
      featured?: boolean;
      sort_order?: number;
    };

    const category = body.category && CATEGORY_LABELS[body.category] ? body.category : "baca";
    const title = (body.title || "").trim();
    const summary = (body.summary || "").trim();
    const detail = (body.detail || "").trim();
    const icon = body.icon && VALID_ICONS.has(body.icon) ? body.icon : "book";

    if (title.length < 3 || !summary || !detail) {
      return NextResponse.json(
        { error: "Judul, ringkasan, dan info detail layanan wajib diisi." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const record: Record<string, string> = {
      id: crypto.randomUUID(),
      category,
      category_label: CATEGORY_LABELS[category],
      title,
      summary,
      detail,
      icon,
      featured: body.featured ? "true" : "false",
      sort_order: String(Number(body.sort_order) || 0),
      created_at: now,
      updated_at: now,
    };

    const created = await insertRow("Services", record);
    return NextResponse.json({ service: created }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menambah layanan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
