import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-guard";
import { insertRow, listTable, type NewsRecord } from "@/lib/db";

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const news = await listTable<NewsRecord>("News");
    const sorted = [...news].sort((a, b) =>
      (b.created_at || "").localeCompare(a.created_at || "")
    );
    return NextResponse.json({ news: sorted });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat daftar berita.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      title?: string;
      slug?: string;
      excerpt?: string;
      content?: string;
      thumbnail_path?: string;
      status?: string;
    };

    const title = (body.title || "").trim();
    const excerpt = (body.excerpt || "").trim();
    const content = (body.content || "").trim();
    const thumbnailPath = (body.thumbnail_path || "").trim();
    const status = body.status === "published" ? "published" : "draft";

    if (title.length < 3) {
      return NextResponse.json(
        { error: "Judul berita minimal 3 karakter." },
        { status: 400 }
      );
    }

    if (!excerpt || !content) {
      return NextResponse.json(
        { error: "Ringkasan dan isi berita wajib diisi." },
        { status: 400 }
      );
    }

    const baseSlug = toSlug(body.slug?.trim() || title) || "berita";
    const existing = await listTable<NewsRecord>("News");
    const slugTaken = existing.some((n) => n.slug === baseSlug);
    const slug = slugTaken
      ? `${baseSlug}-${Date.now().toString(36)}`
      : baseSlug;

    const now = new Date().toISOString();
    const record: Record<string, string> = {
      id: crypto.randomUUID(),
      title,
      slug,
      excerpt,
      content,
      thumbnail_path: thumbnailPath,
      status,
      author_id: auth.user.userId,
      created_at: now,
      updated_at: now,
    };

    await insertRow("News", record);
    return NextResponse.json({ news: record }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menyimpan berita baru.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
