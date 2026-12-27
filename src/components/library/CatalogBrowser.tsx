"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { BookWithStats } from "@/lib/library/types";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

export function CatalogBrowser() {
  const [books, setBooks] = useState<BookWithStats[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (selectedCategory) params.set("category_id", selectedCategory);

    fetch(`/api/books?${params.toString()}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          books?: BookWithStats[];
          categories?: CategoryOption[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Gagal memuat katalog buku.");
        setBooks(data.books || []);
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
  }, [search, selectedCategory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          aria-label="Cari buku berdasarkan judul, penulis, atau ISBN"
          placeholder="Cari judul buku, penulis, atau ISBN..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-h-[46px] flex-1 rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
        />
        <select
          aria-label="Filter kategori buku"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="min-h-[46px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm text-[var(--text-primary)] sm:w-56"
        >
          <option value="">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#d94d38] bg-[#d94d38]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-[var(--text-muted)]">
          Memuat katalog buku...
        </p>
      ) : books.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center">
          <p className="text-base font-bold text-[var(--text-primary)]">
            Belum ada buku yang sesuai pencarian.
          </p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Coba kata kunci lain atau pilih kategori &ldquo;Semua Kategori&rdquo;.
          </p>
        </div>
      ) : (
        <div
          key={selectedCategory}
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {books.map((book, index) => (
            <article
              key={book.id}
              style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
              className="animate-reveal surface-card flex flex-col overflow-hidden rounded-[20px] transition-colors hover:border-[var(--border-strong)]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]">
                {book.cover_url ? (
                  <img
                    src={book.cover_url}
                    alt={`Cover buku ${book.title}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center px-4 text-center text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                    TBM Rumah Buni
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-[var(--accent-text)]">
                      {book.category_name || "Umum"}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        book.available_copies > 0
                          ? "bg-[var(--accent)]/20 text-[var(--accent-text)]"
                          : "bg-red-500/20 text-red-400"
                      }`}
                    >
                      {book.available_copies > 0
                        ? `${book.available_copies} tersedia`
                        : "Habis"}
                    </span>
                  </div>

                  <h2 className="mt-2 line-clamp-2 text-lg font-extrabold text-[var(--text-primary)]">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {book.author}
                    {book.publish_year ? ` · ${book.publish_year}` : ""}
                  </p>
                </div>

                <div className="mt-5">
                  <Link
                    href={`/katalog/${book.id}`}
                    className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                  >
                    Lihat Detail &amp; Ajukan Pinjam
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
