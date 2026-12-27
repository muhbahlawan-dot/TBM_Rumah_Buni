"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { BookCondition, BookCopy, BookWithStats, CopyStatus } from "@/lib/library/types";

interface CopyWithBook extends BookCopy {
  books: {
    id: string;
    title: string;
    author: string;
    isbn: string;
  } | null;
}

const STATUS_BADGE: Record<CopyStatus, string> = {
  available: "bg-[var(--accent)]/20 text-[var(--accent-text)] border-[var(--accent)]/40",
  reserved: "bg-amber-500/20 text-amber-400 border-amber-500/40",
  borrowed: "bg-blue-500/20 text-blue-400 border-blue-500/40",
  maintenance: "bg-orange-500/20 text-orange-400 border-orange-500/40",
  lost: "bg-red-500/20 text-red-400 border-red-500/40",
};

export function CopiesManager() {
  const searchParams = useSearchParams();
  const initialBookId = searchParams.get("book_id") || "";

  const [copies, setCopies] = useState<CopyWithBook[]>([]);
  const [books, setBooks] = useState<BookWithStats[]>([]);
  const [filterBookId, setFilterBookId] = useState(initialBookId);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

  const [addBookId, setAddBookId] = useState(initialBookId);
  const [addCount, setAddCount] = useState("1");
  const [addCondition, setAddCondition] = useState<BookCondition>("baik");
  const [addNotes, setAddNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterBookId) params.set("book_id", filterBookId);
      if (filterStatus) params.set("status", filterStatus);
      if (search.trim()) params.set("search", search.trim());

      const [copiesRes, booksRes] = await Promise.all([
        fetch(`/api/library/copies?${params.toString()}`),
        fetch("/api/library/books"),
      ]);

      const copiesData = (await copiesRes.json()) as {
        copies?: CopyWithBook[];
        error?: string;
      };
      const booksData = (await booksRes.json()) as {
        books?: BookWithStats[];
        error?: string;
      };

      if (!copiesRes.ok) throw new Error(copiesData.error || "Gagal memuat eksemplar.");
      if (!booksRes.ok) throw new Error(booksData.error || "Gagal memuat buku.");

      setCopies(copiesData.copies || []);
      setBooks(booksData.books || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [filterBookId, filterStatus, search]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filterBookId) params.set("book_id", filterBookId);
    if (filterStatus) params.set("status", filterStatus);
    if (search.trim()) params.set("search", search.trim());

    Promise.all([
      fetch(`/api/library/copies?${params.toString()}`),
      fetch("/api/library/books"),
    ])
      .then(async ([copiesRes, booksRes]) => {
        const copiesData = (await copiesRes.json()) as {
          copies?: CopyWithBook[];
          error?: string;
        };
        const booksData = (await booksRes.json()) as {
          books?: BookWithStats[];
          error?: string;
        };
        if (cancelled) return;
        if (!copiesRes.ok) throw new Error(copiesData.error || "Gagal memuat eksemplar.");
        if (!booksRes.ok) throw new Error(booksData.error || "Gagal memuat buku.");
        setCopies(copiesData.copies || []);
        setBooks(booksData.books || []);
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
  }, [filterBookId, filterStatus, search]);

  async function handleAddCopies(event: FormEvent) {
    event.preventDefault();
    if (!addBookId) {
      setError("Pilih judul buku terlebih dahulu.");
      return;
    }

    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/library/copies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          book_id: addBookId,
          count: Number(addCount),
          condition: addCondition,
          notes: addNotes.trim(),
        }),
      });
      const data = (await res.json()) as { copies?: BookCopy[]; error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menambah eksemplar.");

      setFeedback(`${data.copies?.length || 0} eksemplar baru berhasil ditambahkan.`);
      setAddCount("1");
      setAddNotes("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateStatus(copy: CopyWithBook, nextStatus: CopyStatus) {
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/library/copies/${copy.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui status.");
      setFeedback(`Status ${copy.inventory_code} diperbarui menjadi ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    }
  }

  async function handleArchive(copy: CopyWithBook) {
    if (!window.confirm(`Arsipkan eksemplar ${copy.inventory_code}?`)) return;
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/library/copies/${copy.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal mengarsipkan eksemplar.");
      setFeedback(`Eksemplar ${copy.inventory_code} diarsipkan.`);
      await loadData();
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
          Eksemplar Buku &amp; Kode Inventaris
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
        onSubmit={handleAddCopies}
        className="surface-card space-y-4 rounded-2xl p-5 sm:p-6"
      >
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Tambah Eksemplar Fisik (Auto Generate Barcode)
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="copy-book"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Judul buku *
            </label>
            <select
              id="copy-book"
              required
              value={addBookId}
              onChange={(e) => setAddBookId(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="">-- Pilih buku --</option>
              {books.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.title} ({book.author})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="copy-count"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Jumlah eksemplar
            </label>
            <input
              id="copy-count"
              type="number"
              required
              min={1}
              max={100}
              value={addCount}
              onChange={(e) => setAddCount(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="copy-condition"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Kondisi awal
            </label>
            <select
              id="copy-condition"
              value={addCondition}
              onChange={(e) => setAddCondition(e.target.value as BookCondition)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="baik">Baik</option>
              <option value="rusak">Rusak</option>
              <option value="hilang">Hilang</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            placeholder="Catatan (opsional, misal: rak A2)"
            value={addNotes}
            onChange={(e) => setAddNotes(e.target.value)}
            className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {saving ? "Menambahkan..." : "Generate Eksemplar"}
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          aria-label="Cari kode inventaris atau judul"
          placeholder="Cari kode LIB-000001, judul, atau penulis..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)]"
        />
        <select
          aria-label="Filter buku"
          value={filterBookId}
          onChange={(e) => setFilterBookId(e.target.value)}
          className="min-h-[44px] rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)] sm:w-56"
        >
          <option value="">Semua Buku</option>
          {books.map((book) => (
            <option key={book.id} value={book.id}>
              {book.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter status eksemplar"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="min-h-[44px] rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)] sm:w-44"
        >
          <option value="">Semua Status</option>
          <option value="available">Available</option>
          <option value="reserved">Reserved</option>
          <option value="borrowed">Borrowed</option>
          <option value="maintenance">Maintenance</option>
          <option value="lost">Lost</option>
        </select>
      </div>

      <div className="surface-card overflow-hidden rounded-2xl">
        {loading ? (
          <p className="p-6 text-sm text-[var(--text-muted)]">Memuat eksemplar...</p>
        ) : copies.length === 0 ? (
          <p className="p-6 text-sm text-[var(--text-muted)]">
            Belum ada eksemplar yang sesuai filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-3">Kode Inventaris</th>
                  <th className="px-4 py-3">Judul Buku</th>
                  <th className="px-4 py-3">Kondisi</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {copies.map((copy) => (
                  <tr key={copy.id} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="px-4 py-3 font-mono text-sm font-extrabold text-[var(--accent-text)]">
                      {copy.inventory_code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[var(--text-primary)]">
                        {copy.books?.title || "-"}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {copy.books?.author || ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize text-[var(--text-primary)]">
                      {copy.condition}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${STATUS_BADGE[copy.status]}`}
                      >
                        {copy.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {copy.status !== "borrowed" && (
                          <select
                            aria-label={`Ubah status ${copy.inventory_code}`}
                            value={copy.status}
                            onChange={(e) =>
                              void handleUpdateStatus(copy, e.target.value as CopyStatus)
                            }
                            className="min-h-[36px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-2.5 text-xs font-semibold text-[var(--text-primary)]"
                          >
                            <option value="available">available</option>
                            <option value="reserved">reserved</option>
                            <option value="maintenance">maintenance</option>
                            <option value="lost">lost</option>
                          </select>
                        )}
                        <button
                          type="button"
                          disabled={copy.status === "borrowed" || copy.status === "reserved"}
                          onClick={() => handleArchive(copy)}
                          className="min-h-[36px] rounded-full border border-red-500/50 bg-red-600/15 px-3 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white disabled:opacity-40"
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
