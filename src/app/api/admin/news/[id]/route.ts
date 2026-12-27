import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-guard";
import {
  deleteRow,
  findById,
  listTable,
  updateRow,
  type NewsRecord,
} from "@/lib/db";
import { deleteFile } from "@/lib/storage";

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const existing = await findById<NewsRecord>("News", id);
    if (!existing) {
      return NextResponse.json(
        { error: "Berita tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as {
      title?: string;
      slug?: string;
      excerpt?: string;
      content?: string;
      thumbnail_path?: string;
      status?: string;
    };

    const nextTitle =
      body.title !== undefined ? body.title.trim() : existing.title;
    if (nextTitle.length < 3) {
      return NextResponse.json(
        { error: "Judul berita minimal 3 karakter." },
        { status: 400 }
      );
    }

    const nextExcerpt =
      body.excerpt !== undefined ? body.excerpt.trim() : existing.excerpt;
    const nextContent =
      body.content !== undefined ? body.content.trim() : existing.content;
    if (!nextExcerpt || !nextContent) {
      return NextResponse.json(
        { error: "Ringkasan dan isi berita wajib diisi." },
        { status: 400 }
      );
    }

    let nextSlug = existing.slug;
    if (body.slug !== undefined && body.slug.trim()) {
      const candidate = toSlug(body.slug.trim());
      if (candidate) {
        const all = await listTable<NewsRecord>("News");
        const clash = all.some((n) => n.id !== id && n.slug === candidate);
        nextSlug = clash
          ? `${candidate}-${Date.now().toString(36)}`
          : candidate;
      }
    }

    const nextThumbnail =
      body.thumbnail_path !== undefined
        ? body.thumbnail_path.trim()
        : existing.thumbnail_path;

    if (
      existing.thumbnail_path &&
      nextThumbnail !== existing.thumbnail_path &&
      (existing.thumbnail_path.startsWith("/uploads/") ||
        existing.thumbnail_path.includes("/storage/v1/object/public/media/"))
    ) {
      await deleteFile(existing.thumbnail_path);
    }

    const nextStatus =
      body.status === "published" || body.status === "draft"
        ? body.status
        : existing.status;

    const updated = await updateRow<NewsRecord>("News", id, {
      title: nextTitle,
      slug: nextSlug,
      excerpt: nextExcerpt,
      content: nextContent,
      thumbnail_path: nextThumbnail,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    });

    return NextResponse.json({ news: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui berita.";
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
    const existing = await findById<NewsRecord>("News", id);
    if (!existing) {
      return NextResponse.json(
        { error: "Berita tidak ditemukan." },
        { status: 404 }
      );
    }

    await deleteRow("News", id);
    if (
      existing.thumbnail_path?.startsWith("/uploads/") ||
      existing.thumbnail_path?.includes("/storage/v1/object/public/media/")
    ) {
      await deleteFile(existing.thumbnail_path);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghapus berita.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
