"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { CloseIcon } from "@/components/Icons";

interface NewsItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  thumbnail_path: string;
  status: string;
  author_id: string;
  created_at: string;
  updated_at: string;
}

export function NewsManager() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [thumbnailPath, setThumbnailPath] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("published");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [previewItem, setPreviewItem] = useState<NewsItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<NewsItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadNews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/news");
      const data = (await res.json()) as { news?: NewsItem[]; error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal memuat berita.");
      setItems(data.news || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/admin/news");
        const data = (await res.json()) as { news?: NewsItem[]; error?: string };
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Gagal memuat berita.");
        setItems(data.news || []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!previewItem && !confirmDelete) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setPreviewItem(null);
        setConfirmDelete(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewItem, confirmDelete]);

  function openCreateForm() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setContent("");
    setThumbnailPath("");
    setStatus("published");
    setShowForm(true);
    setError(null);
    setFeedback(null);
  }

  function openEditForm(item: NewsItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setSlug(item.slug);
    setExcerpt(item.excerpt);
    setContent(item.content);
    setThumbnailPath(item.thumbnail_path);
    setStatus(item.status === "published" ? "published" : "draft");
    setShowForm(true);
    setError(null);
    setFeedback(null);
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { path?: string; error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal mengunggah thumbnail.");
        return;
      }

      if (data.path) {
        setThumbnailPath(data.path);
        setFeedback("Thumbnail berhasil diunggah ke cloud storage.");
      }
    } catch {
      setError("Koneksi gagal saat mengunggah gambar.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);

    try {
      const url = editingId
        ? `/api/admin/news/${editingId}`
        : "/api/admin/news";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          excerpt,
          content,
          thumbnail_path: thumbnailPath,
          status,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan berita.");
        return;
      }

      await loadNews();
      setShowForm(false);
      setFeedback(
        editingId
          ? "Artikel berhasil diperbarui."
          : "Artikel baru berhasil disimpan."
      );
    } catch {
      setError("Koneksi gagal saat menyimpan berita.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: NewsItem) {
    setDeleting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/news/${item.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menghapus berita.");
        return;
      }
      setItems((prev) => prev.filter((n) => n.id !== item.id));
      setConfirmDelete(null);
      setFeedback(`Berita "${item.title}" dihapus.`);
    } catch {
      setError("Koneksi gagal saat menghapus berita.");
    } finally {
      setDeleting(false);
    }
  }

  function openDraftPreview() {
    setPreviewItem({
      id: editingId || "preview",
      title: title.trim() || "Pratinjau Judul Berita",
      slug: slug.trim() || "pratinjau",
      excerpt: excerpt.trim() || "Ringkasan berita akan tampil di sini.",
      content: content.trim() || "Isi artikel berita akan tampil di sini.",
      thumbnail_path: thumbnailPath || "/images/berita-donasi-buku.svg",
      status,
      author_id: "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
            Publikasi
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
            Manajemen Berita &amp; Kegiatan
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
        >
          Tambah Berita
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#d94d38] bg-[#d94d38]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {feedback}
        </div>
      )}

      {showForm && (
        <section className="surface-card min-w-0 overflow-hidden rounded-2xl p-4 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {editingId ? "Edit Artikel" : "Buat Artikel Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Tutup form berita"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] text-[var(--text-primary)]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="news-title"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Judul berita
                </label>
                <input
                  id="news-title"
                  type="text"
                  required
                  minLength={3}
                  placeholder="Contoh: Kegiatan Membaca Nyaring Akhir Pekan"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="news-slug"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Slug URL (opsional, otomatis dari judul)
                </label>
                <input
                  id="news-slug"
                  type="text"
                  placeholder="kegiatan-membaca-nyaring"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="news-excerpt"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Ringkasan singkat (tampil di kartu landing page)
              </label>
              <textarea
                id="news-excerpt"
                required
                rows={2}
                placeholder="Ringkasan 1-2 kalimat tentang kegiatan"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="news-content"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Isi berita lengkap
              </label>
              <textarea
                id="news-content"
                required
                rows={6}
                placeholder="Tulis isi artikel kegiatan di sini..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor="news-thumbnail"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Unggah gambar thumbnail (JPG/PNG/WEBP, maks 2 MB)
                </label>
                <input
                  id="news-thumbnail"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={handleFileUpload}
                  className="mt-1.5 block min-h-[44px] w-full max-w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--text-primary)] sm:text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--bg-elevated)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--text-primary)]"
                />
                {uploading && (
                  <p className="mt-1 text-xs font-semibold text-[var(--accent-text)]">
                    Mengunggah gambar...
                  </p>
                )}
                {thumbnailPath && (
                  <p className="mt-1 break-all text-xs text-[var(--text-muted)]">
                    Path tersimpan: {thumbnailPath}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="news-status"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Status publikasi
                </label>
                <select
                  id="news-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value === "published" ? "published" : "draft"
                    )
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)]"
                >
                  <option value="published">Terbitkan (Published)</option>
                  <option value="draft">Simpan sebagai Draft</option>
                </select>
              </div>
            </div>

            {thumbnailPath && (
              <div className="max-w-xs overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
                <Image
                  src={thumbnailPath}
                  alt="Pratinjau thumbnail artikel"
                  width={400}
                  height={250}
                  className="aspect-[16/10] h-auto w-full object-cover"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan Artikel"}
              </button>
              <button
                type="button"
                onClick={openDraftPreview}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                Pratinjau
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-5 py-2.5 text-sm font-bold text-[var(--text-muted)]"
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-muted)]">
          Memuat daftar berita dari database...
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-muted)]">
          Belum ada berita di database. Klik &ldquo;Tambah Berita&rdquo; untuk membuat artikel pertama.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const published = item.status === "published";
            return (
              <article
                key={item.id}
                className="surface-card flex flex-col justify-between overflow-hidden rounded-2xl"
              >
                <div>
                  <div className="overflow-hidden border-b border-[var(--border-subtle)] bg-[#041207]">
                    <Image
                      src={
                        item.thumbnail_path || "/images/berita-donasi-buku.svg"
                      }
                      alt={`Thumbnail ${item.title}`}
                      width={800}
                      height={500}
                      className="aspect-[16/10] h-auto w-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          published
                            ? "bg-[var(--bg-elevated)] text-[var(--accent-text)]"
                            : "border border-[var(--border-interactive)] text-[var(--text-muted)]"
                        }`}
                      >
                        {published ? "Terbit" : "Draft"}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        /{item.slug}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-lg font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                      {item.excerpt}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="min-h-[44px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    Pratinjau
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="min-h-[44px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-bold text-[var(--accent-text)] hover:border-[var(--accent)]"
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(item)}
                    className="min-h-[44px] rounded-full border border-[#d94d38]/60 bg-[#d94d38]/12 px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[#d94d38]"
                  >
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewItem(null);
          }}
        >
          <div className="surface-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[var(--accent-text)] uppercase">
                  Pratinjau Artikel ({previewItem.status})
                </p>
                <h2
                  id="admin-preview-title"
                  className="mt-1 text-xl font-extrabold text-[var(--text-primary)]"
                >
                  {previewItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Tutup pratinjau"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] text-[var(--text-primary)]"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#041207]">
              <Image
                src={
                  previewItem.thumbnail_path || "/images/berita-donasi-buku.svg"
                }
                alt={`Pratinjau ${previewItem.title}`}
                width={800}
                height={500}
                className="aspect-[16/10] h-auto w-full object-cover"
              />
            </div>
            <div className="mt-5 space-y-3 text-base leading-relaxed whitespace-pre-line text-[var(--text-primary)]">
              {previewItem.content}
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-news-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="surface-card w-full max-w-md rounded-2xl p-6">
            <h2
              id="delete-news-title"
              className="text-lg font-extrabold text-[var(--text-primary)]"
            >
              Hapus Berita?
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Artikel <strong className="text-[var(--text-primary)]">{confirmDelete.title}</strong> akan dihapus permanen.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[44px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-5 py-2 text-sm font-bold text-[var(--text-primary)]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => handleDelete(confirmDelete)}
                className="min-h-[44px] rounded-full bg-[#d94d38] px-5 py-2 text-sm font-bold text-white disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
