"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/config/site";
import type { BookCopy, BookWithStats } from "@/lib/library/types";
import { BarcodeSvg } from "./BarcodeSvg";

interface CopyWithBook extends BookCopy {
  books: {
    id: string;
    title: string;
    author: string;
    isbn: string;
  } | null;
}

export function BarcodeManager() {
  const [copies, setCopies] = useState<CopyWithBook[]>([]);
  const [books, setBooks] = useState<BookWithStats[]>([]);
  const [filterBookId, setFilterBookId] = useState("");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [printModeIds, setPrintModeIds] = useState<Set<string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filterBookId) params.set("book_id", filterBookId);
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
        if (!copiesRes.ok) throw new Error(copiesData.error || "Gagal memuat barcode.");
        if (!booksRes.ok) throw new Error(booksData.error || "Gagal memuat daftar buku.");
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
  }, [filterBookId, search]);

  useEffect(() => {
    function handleAfterPrint() {
      setPrintModeIds(null);
    }
    window.addEventListener("afterprint", handleAfterPrint);
    return () => window.removeEventListener("afterprint", handleAfterPrint);
  }, []);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === copies.length && copies.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(copies.map((c) => c.id)));
    }
  }

  function triggerPrint(ids: string[]) {
    if (ids.length === 0) return;
    setPrintModeIds(new Set(ids));
    setTimeout(() => {
      window.print();
    }, 80);
  }

  const visibleForPrint = printModeIds
    ? copies.filter((c) => printModeIds.has(c.id))
    : copies;

  return (
    <div className="space-y-6">
      <div className="print-hide flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
            Perpustakaan
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Barcode Buku &amp; Cetak Label
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Format CODE128 unik per eksemplar fisik. Pilih label untuk cetak satuan atau massal.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={selectedIds.size === 0}
            onClick={() => triggerPrint(Array.from(selectedIds))}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            Cetak Terpilih ({selectedIds.size})
          </button>
          <button
            type="button"
            disabled={copies.length === 0}
            onClick={() => triggerPrint(copies.map((c) => c.id))}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
          >
            Cetak Semua ({copies.length})
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="print-hide rounded-xl border border-[#d94d38] bg-[#d94d38]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {error}
        </div>
      )}

      <div className="print-hide flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          aria-label="Cari barcode atau judul buku"
          placeholder="Cari LIB-000001 atau judul buku..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)]"
        />
        <select
          aria-label="Filter berdasarkan judul buku"
          value={filterBookId}
          onChange={(e) => setFilterBookId(e.target.value)}
          className="min-h-[44px] rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)] sm:w-64"
        >
          <option value="">Semua Judul Buku</option>
          {books.map((book) => (
            <option key={book.id} value={book.id}>
              {book.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={toggleSelectAll}
          disabled={copies.length === 0}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
        >
          {selectedIds.size === copies.length && copies.length > 0
            ? "Batal Pilih Semua"
            : "Pilih Semua"}
        </button>
      </div>

      {loading ? (
        <p className="print-hide p-4 text-sm text-[var(--text-muted)]">
          Memuat barcode eksemplar...
        </p>
      ) : copies.length === 0 ? (
        <div className="print-hide surface-card rounded-2xl p-6 text-sm text-[var(--text-muted)]">
          Belum ada eksemplar buku. Tambahkan eksemplar terlebih dahulu di menu Eksemplar Buku.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-3">
          {visibleForPrint.map((copy) => {
            const isSelected = selectedIds.has(copy.id);
            return (
              <article
                key={copy.id}
                className={`print-label flex flex-col items-center justify-between gap-3 rounded-2xl border p-4 text-center transition-colors ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--bg-elevated)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                } print:rounded-lg print:border-slate-400 print:bg-white print:p-3 print:text-black`}
              >
                <div className="flex w-full items-start justify-between gap-2 text-left">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold tracking-widest text-[var(--accent-text)] uppercase print:text-slate-600">
                      {siteConfig.name}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-sm font-extrabold text-[var(--text-primary)] print:text-black">
                      {copy.books?.title || "Tanpa Judul"}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label={`Pilih ${copy.inventory_code}`}
                    checked={isSelected}
                    onChange={() => toggleSelect(copy.id)}
                    className="print-hide mt-1 h-4 w-4 shrink-0 rounded accent-[var(--accent)]"
                  />
                </div>

                <div className="w-full overflow-hidden rounded-xl bg-white p-2">
                  <BarcodeSvg
                    value={copy.inventory_code}
                    height={52}
                    width={1.8}
                    showDownload={true}
                  />
                </div>

                <div className="print-hide flex w-full items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                    {copy.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerPrint([copy.id])}
                    className="inline-flex min-h-[34px] items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3.5 text-xs font-bold text-[var(--accent-text)] hover:border-[var(--accent)]"
                  >
                    Cetak Label
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
