"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { BookCategory, BookWithStats } from "@/lib/library/types";

export function BooksManager() {
  const [books, setBooks] = useState<BookWithStats[]>([]);
  const [categories, setCategories] = useState<BookCategory[]>([]);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [publisher, setPublisher] = useState("");
  const [publishYear, setPublishYear] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [initialCopies, setInitialCopies] = useState("1");

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (filterCategory) params.set("category_id", filterCategory);

      const [booksRes, catsRes] = await Promise.all([
        fetch(`/api/library/books?${params.toString()}`),
        fetch("/api/library/categories"),
      ]);

      const booksData = (await booksRes.json()) as {
        books?: BookWithStats[];
        error?: string;
      };
      const catsData = (await catsRes.json()) as {
        categories?: BookCategory[];
        error?: string;
      };

      if (!booksRes.ok) throw new Error(booksData.error || "Gagal memuat buku.");
      if (!catsRes.ok) throw new Error(catsData.error || "Gagal memuat kategori.");

      setBooks(booksData.books || []);
      setCategories(catsData.categories || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [search, filterCategory]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (filterCategory) params.set("category_id", filterCategory);

    Promise.all([
      fetch(`/api/library/books?${params.toString()}`),
      fetch("/api/library/categories"),
    ])
      .then(async ([booksRes, catsRes]) => {
        const booksData = (await booksRes.json()) as {
          books?: BookWithStats[];
          error?: string;
        };
        const catsData = (await catsRes.json()) as {
          categories?: BookCategory[];
          error?: string;
        };
        if (cancelled) return;
        if (!booksRes.ok) throw new Error(booksData.error || "Gagal memuat buku.");
        if (!catsRes.ok) throw new Error(catsData.error || "Gagal memuat kategori.");
        setBooks(booksData.books || []);
        setCategories(catsData.categories || []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search, filterCategory]);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setAuthor("");
    setIsbn("");
    setPublisher("");
    setPublishYear("");
    setCategoryId("");
    setDescription("");
    setCoverUrl("");
    setInitialCopies("1");
    setShowForm(false);
  }

  function startEdit(book: BookWithStats) {
    setEditingId(book.id);
    setTitle(book.title);
    setAuthor(book.author);
    setIsbn(book.isbn);
    setPublisher(book.publisher);
    setPublishYear(book.publish_year ? String(book.publish_year) : "");
    setCategoryId(book.category_id || "");
    setDescription(book.description);
    setCoverUrl(book.cover_url);
    setInitialCopies("0");
    setShowForm(true);
    setError(null);
    setFeedback(null);
  }

  async function handleCoverUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/library/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { path?: string; error?: string };
      if (!res.ok || !data.path) {
        throw new Error(data.error || "Gagal mengunggah cover.");
      }
      setCoverUrl(data.path);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal upload cover.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const url = editingId
        ? `/api/library/books/${editingId}`
        : "/api/library/books";
      const method = editingId ? "PATCH" : "POST";

      const payload: Record<string, unknown> = {
        title: title.trim(),
        author: author.trim(),
        isbn: isbn.trim(),
        publisher: publisher.trim(),
        publish_year: publishYear.trim() ? Number(publishYear) : null,
        category_id: categoryId || null,
        description: description.trim(),
        cover_url: coverUrl.trim(),
      };
      if (!editingId) {
        payload.initial_copies = Number(initialCopies) || 0;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan buku.");

      setFeedback(
        editingId
          ? "Data buku berhasil diperbarui."
          : "Buku baru dan barcode eksemplar berhasil dibuat."
      );
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(book: BookWithStats) {
    if (!window.confirm(`Arsipkan buku "${book.title}"?`)) return;
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/library/books/${book.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal mengarsipkan buku.");

      setFeedback(`Buku "${book.title}" berhasil diarsipkan.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
            Perpustakaan
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Manajemen Buku
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm && !editingId) {
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
        >
          {showForm && !editingId ? "Tutup Form" : "Tambah Buku"}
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
          className="rounded-xl border border-[var(--accent)] bg-[var(--accent)]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {feedback}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="animate-reveal surface-card space-y-4 rounded-2xl p-5 sm:p-6"
        >
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {editingId ? "Edit Buku" : "Tambah Judul Buku Baru"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-title"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Judul buku *
              </label>
              <input
                id="book-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="book-author"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Penulis *
              </label>
              <input
                id="book-author"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="book-category"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Kategori
              </label>
              <select
                id="book-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              >
                <option value="">-- Tanpa kategori --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="book-isbn"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                ISBN
              </label>
              <input
                id="book-isbn"
                type="text"
                placeholder="978-xxx-xxx"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="book-publisher"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Penerbit
              </label>
              <input
                id="book-publisher"
                type="text"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="book-year"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Tahun terbit
                </label>
                <input
                  id="book-year"
                  type="number"
                  min={1400}
                  max={2100}
                  placeholder="2025"
                  value={publishYear}
                  onChange={(e) => setPublishYear(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              {!editingId && (
                <div>
                  <label
                    htmlFor="book-copies"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Eksemplar awal
                  </label>
                  <input
                    id="book-copies"
                    type="number"
                    min={0}
                    max={100}
                    value={initialCopies}
                    onChange={(e) => setInitialCopies(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                  />
                </div>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="book-desc"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Deskripsi
            </label>
            <textarea
              id="book-desc"
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="book-cover-file"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Cover buku (JPG/PNG/WEBP, maks 2 MB)
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <input
                id="book-cover-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleCoverUpload(file);
                }}
                className="text-sm text-[var(--text-muted)]"
              />
              {uploading && (
                <span className="text-xs font-semibold text-[var(--accent-text)]">
                  Mengunggah...
                </span>
              )}
              {coverUrl && (
                <img
                  src={coverUrl}
                  alt="Preview cover buku"
                  className="h-16 w-12 rounded-lg border border-[var(--border-subtle)] object-cover"
                />
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Buku"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)]"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          aria-label="Cari buku"
          placeholder="Cari judul, penulis, ISBN, atau penerbit..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)]"
        />
        <select
          aria-label="Filter kategori buku"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="min-h-[44px] rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)] sm:w-56"
        >
          <option value="">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Books Table */}
      <div className="surface-card overflow-hidden rounded-2xl">
        {loading ? (
          <p className="p-6 text-sm text-[var(--text-muted)]">Memuat data buku...</p>
        ) : books.length === 0 ? (
          <p className="p-6 text-sm text-[var(--text-muted)]">
            Belum ada buku yang sesuai. Klik &ldquo;Tambah Buku&rdquo; untuk memulai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-3">Buku</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">ISBN</th>
                  <th className="px-4 py-3 text-center">Stok</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {book.cover_url ? (
                          <img
                            src={book.cover_url}
                            alt={book.title}
                            className="h-12 w-9 shrink-0 rounded border border-[var(--border-subtle)] object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[10px] font-bold text-[var(--text-muted)]">
                            N/A
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[var(--text-primary)]">
                            {book.title}
                          </p>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {book.author}
                            {book.publish_year ? ` · ${book.publish_year}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">
                      {book.category_name || "-"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text-muted)]">
                      {book.isbn || "-"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-bold text-[var(--accent-text)]">
                        {book.available_copies}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {" "}
                        / {book.total_copies}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <Link
                          href={`/dashboard/eksemplar?book_id=${book.id}`}
                          className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--accent-text)] hover:border-[var(--accent)]"
                        >
                          Eksemplar
                        </Link>
                        <button
                          type="button"
                          onClick={() => startEdit(book)}
                          className="min-h-[36px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchive(book)}
                          className="min-h-[36px] rounded-full border border-red-500/50 bg-red-600/15 px-3 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white"
                        >
                          Arsipkan
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
