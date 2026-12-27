"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CloseIcon } from "@/components/Icons";

interface ServiceItemRow {
  id: string;
  category: string;
  category_label: string;
  title: string;
  summary: string;
  detail: string;
  icon: string;
  featured: string;
  sort_order: string;
}

const CATEGORY_OPTIONS = [
  { value: "baca", label: "Baca & Pinjam" },
  { value: "anak", label: "Anak & Remaja" },
  { value: "komunitas", label: "Komunitas" },
];

const ICON_OPTIONS = [
  { value: "book", label: "Buku Terbuka" },
  { value: "spark", label: "Dongeng & Kelas" },
  { value: "community", label: "Komunitas" },
  { value: "guide", label: "Pendampingan" },
  { value: "share", label: "Berbagi & Donasi" },
];

export function ServicesManager() {
  const [items, setItems] = useState<ServiceItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState("baca");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [detail, setDetail] = useState("");
  const [icon, setIcon] = useState("book");
  const [featured, setFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState("0");
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<ServiceItemRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/services");
      const data = (await res.json()) as {
        services?: ServiceItemRow[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Gagal memuat layanan.");
      setItems(data.services || []);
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
        const res = await fetch("/api/admin/services");
        const data = (await res.json()) as {
          services?: ServiceItemRow[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Gagal memuat layanan.");
        setItems(data.services || []);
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
    if (!confirmDelete) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setConfirmDelete(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDelete]);

  function openCreateForm() {
    setEditingId(null);
    setCategory("baca");
    setTitle("");
    setSummary("");
    setDetail("");
    setIcon("book");
    setFeatured(false);
    setSortOrder(String(items.length + 1));
    setShowForm(true);
    setError(null);
    setFeedback(null);
  }

  function openEditForm(item: ServiceItemRow) {
    setEditingId(item.id);
    setCategory(item.category || "baca");
    setTitle(item.title);
    setSummary(item.summary);
    setDetail(item.detail);
    setIcon(item.icon || "book");
    setFeatured(item.featured === "true");
    setSortOrder(item.sort_order || "0");
    setShowForm(true);
    setError(null);
    setFeedback(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);

    try {
      const url = editingId
        ? `/api/admin/services/${editingId}`
        : "/api/admin/services";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title,
          summary,
          detail,
          icon,
          featured,
          sort_order: Number(sortOrder) || 0,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan layanan.");
        return;
      }

      await loadServices();
      setShowForm(false);
      setFeedback(
        editingId
          ? "Layanan berhasil diperbarui."
          : "Layanan baru berhasil ditambahkan."
      );
    } catch {
      setError("Koneksi gagal saat menyimpan layanan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: ServiceItemRow) {
    setDeleting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/services/${item.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menghapus layanan.");
        return;
      }
      setItems((prev) => prev.filter((s) => s.id !== item.id));
      setConfirmDelete(null);
      setFeedback(`Layanan "${item.title}" dihapus.`);
    } catch {
      setError("Koneksi gagal saat menghapus layanan.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
            Program &amp; Fasilitas
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
            Manajemen Layanan
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
        >
          Tambah Layanan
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
        <section className="surface-card min-w-0 rounded-2xl p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {editingId ? "Edit Layanan" : "Tambah Layanan Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Tutup form layanan"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] text-[var(--text-primary)]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor="service-title"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Nama layanan
                </label>
                <input
                  id="service-title"
                  type="text"
                  required
                  minLength={3}
                  placeholder="Contoh: Pojok Baca Anak"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="service-category"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Kategori
                </label>
                <select
                  id="service-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)]"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="service-summary"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Ringkasan singkat
              </label>
              <textarea
                id="service-summary"
                required
                rows={2}
                placeholder="Penjelasan singkat layanan di kartu"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="service-detail"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Info detail layanan (tampil saat tombol ditekan)
              </label>
              <textarea
                id="service-detail"
                required
                rows={3}
                placeholder="Syarat, jadwal, atau cara mengakses layanan"
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="min-w-0">
                <label
                  htmlFor="service-icon"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Ikon
                </label>
                <select
                  id="service-icon"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)]"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="service-order"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Urutan tampil
                </label>
                <input
                  id="service-order"
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="flex items-end">
                <label className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Layanan unggulan</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan Layanan"}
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
          Memuat daftar layanan dari database...
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-muted)]">
          Belum ada layanan di database. Klik &ldquo;Tambah Layanan&rdquo; untuk membuat yang pertama.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="surface-card flex min-w-0 flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-xs font-bold text-[var(--accent-text)]">
                    {item.category_label}
                  </span>
                  {item.featured === "true" && (
                    <span className="text-xs font-bold text-[var(--text-muted)]">
                      Unggulan · Urutan #{item.sort_order}
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-lg font-bold text-[var(--text-primary)]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                  {item.summary}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3.5">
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
          ))}
        </div>
      )}

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-service-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="surface-card w-full max-w-md rounded-2xl p-6">
            <h2
              id="delete-service-title"
              className="text-lg font-extrabold text-[var(--text-primary)]"
            >
              Hapus Layanan?
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Layanan <strong className="text-[var(--text-primary)]">{confirmDelete.title}</strong> akan dihapus permanen.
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
