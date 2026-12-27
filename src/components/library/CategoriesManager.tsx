"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { BookCategory } from "@/lib/library/types";

export function CategoriesManager() {
  const [categories, setCategories] = useState<BookCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function loadCategories() {
    try {
      const res = await fetch("/api/library/categories");
      const data = (await res.json()) as {
        categories?: BookCategory[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Gagal memuat kategori.");
      setCategories(data.categories || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/library/categories")
      .then(async (res) => {
        const data = (await res.json()) as {
          categories?: BookCategory[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Gagal memuat kategori.");
        setCategories(data.categories || []);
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
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
  }

  function startEdit(cat: BookCategory) {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description);
    setFeedback(null);
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);

    try {
      const url = editingId
        ? `/api/library/categories/${editingId}`
        : "/api/library/categories";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan kategori.");

      setFeedback(
        editingId
          ? "Kategori berhasil diperbarui."
          : "Kategori baru berhasil ditambahkan."
      );
      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(cat: BookCategory) {
    if (!window.confirm(`Arsipkan kategori "${cat.name}"?`)) return;
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/library/categories/${cat.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal mengarsipkan kategori.");

      setFeedback(`Kategori "${cat.name}" berhasil diarsipkan.`);
      if (editingId === cat.id) resetForm();
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
          Perpustakaan
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          Kategori Buku
        </h1>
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

      <form
        onSubmit={handleSubmit}
        className="surface-card space-y-4 rounded-2xl p-5 sm:p-6"
      >
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          {editingId ? "Edit Kategori" : "Tambah Kategori Baru"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cat-name"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Nama kategori
            </label>
            <input
              id="cat-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              placeholder="Contoh: Fiksi Anak"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="cat-desc"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Deskripsi singkat
            </label>
            <input
              id="cat-desc"
              type="text"
              maxLength={250}
              placeholder="Opsional"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {saving
              ? "Menyimpan..."
              : editingId
                ? "Simpan Perubahan"
                : "Tambah Kategori"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)]"
            >
              Batal
            </button>
          )}
        </div>
      </form>

      <div className="surface-card overflow-hidden rounded-2xl">
        {loading ? (
          <p className="p-6 text-sm text-[var(--text-muted)]">Memuat kategori...</p>
        ) : categories.length === 0 ? (
          <p className="p-6 text-sm text-[var(--text-muted)]">
            Belum ada kategori buku. Tambahkan kategori pertama di atas.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Deskripsi</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="px-4 py-3 font-bold text-[var(--text-primary)]">
                      {cat.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text-muted)]">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">
                      {cat.description || "-"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          className="min-h-[36px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchive(cat)}
                          className="min-h-[36px] rounded-full border border-red-500/50 bg-red-600/15 px-3.5 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white"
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
