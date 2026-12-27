import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { BookDetailRequest } from "@/components/library/BookDetailRequest";
import { Navbar } from "@/components/Navbar";
import { getVerifiedSessionUser } from "@/lib/auth";
import type { BookCopy } from "@/lib/library/types";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function BookDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const sessionUser = await getVerifiedSessionUser();

  const supabase = getSupabaseAdmin();
  const [bookRes, copiesRes] = await Promise.all([
    supabase
      .from("books")
      .select("*")
      .eq("id", id)
      .is("archived_at", null)
      .maybeSingle(),
    supabase
      .from("book_copies")
      .select("status")
      .eq("book_id", id)
      .is("archived_at", null),
  ]);

  if (bookRes.error || !bookRes.data) {
    notFound();
  }

  const book = bookRes.data;
  let categoryName: string | null = null;
  if (book.category_id) {
    const { data: cat } = await supabase
      .from("book_categories")
      .select("name")
      .eq("id", book.category_id)
      .maybeSingle();
    categoryName = cat?.name || null;
  }

  const copies = (copiesRes.data || []) as Pick<BookCopy, "status">[];
  const totalCopies = copies.length;
  const availableCopies = copies.filter((c) => c.status === "available").length;

  return (
    <>
      <Navbar
        sessionUser={
          sessionUser
            ? {
                name: sessionUser.name,
                email: sessionUser.email,
                roleName: sessionUser.roleName,
              }
            : null
        }
      />
      <main id="konten-utama" className="hero-atmosphere min-h-screen pt-28 pb-20 sm:pt-32">
        <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
          <Link
            href="/katalog"
            className="inline-flex min-h-[42px] items-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            Kembali ke Katalog
          </Link>

          <article className="surface-card grid gap-8 rounded-[22px] p-6 sm:p-8 md:grid-cols-[260px_1fr]">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
              {book.cover_url ? (
                <img
                  src={book.cover_url}
                  alt={`Cover buku ${book.title}`}
                  className="aspect-[3/4] h-auto w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[3/4] w-full items-center justify-center px-4 text-center text-sm font-bold text-[var(--text-muted)] uppercase">
                  TBM Rumah Buni
                </div>
              )}
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
                  {categoryName || "Koleksi Umum"}
                </p>
                <h1 className="mt-1.5 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                  {book.title}
                </h1>
                <p className="mt-1 text-base font-semibold text-[var(--text-muted)]">
                  {book.author}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
                  <dt className="text-xs text-[var(--text-muted)]">ISBN</dt>
                  <dd className="mt-0.5 font-mono font-bold text-[var(--text-primary)]">
                    {book.isbn || "-"}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
                  <dt className="text-xs text-[var(--text-muted)]">Penerbit</dt>
                  <dd className="mt-0.5 font-bold text-[var(--text-primary)]">
                    {book.publisher || "-"}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
                  <dt className="text-xs text-[var(--text-muted)]">Tahun</dt>
                  <dd className="mt-0.5 font-bold text-[var(--text-primary)]">
                    {book.publish_year || "-"}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3">
                  <dt className="text-xs text-[var(--text-muted)]">Tersedia</dt>
                  <dd className="mt-0.5 text-base font-extrabold text-[var(--accent-text)]">
                    {availableCopies} / {totalCopies} eksemplar
                  </dd>
                </div>
              </dl>

              {book.description && (
                <div className="text-sm leading-relaxed whitespace-pre-line text-[var(--text-primary)] sm:text-base">
                  {book.description}
                </div>
              )}

              <BookDetailRequest
                bookId={book.id}
                availableCopies={availableCopies}
                isLoggedIn={Boolean(sessionUser)}
              />
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}
