import Link from "next/link";
import { redirect } from "next/navigation";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { getVerifiedSessionUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

const REQUEST_BADGE: Record<string, string> = {
  pending: "bg-amber-500/20 text-amber-400",
  approved: "bg-[var(--accent)]/20 text-[var(--accent-text)]",
  rejected: "bg-red-500/20 text-red-400",
  expired: "bg-slate-500/20 text-slate-400",
  fulfilled: "bg-blue-500/20 text-blue-400",
};

interface RequestRow {
  id: string;
  request_code: string;
  status: string;
  pickup_deadline: string | null;
  reject_reason: string;
  created_at: string;
  borrow_request_items: Array<{
    id: string;
    quantity: number;
    books: { id: string; title: string; author: string } | null;
  }>;
}

interface LoanRow {
  id: string;
  loan_code: string;
  borrowed_at: string;
  due_at: string;
  status: string;
  loan_items: Array<{
    id: string;
    returned_at: string | null;
    return_condition: string | null;
    book_copies: {
      inventory_code: string;
      books: { id: string; title: string; author: string } | null;
    } | null;
  }>;
}

export default async function MemberBorrowingPage() {
  const user = await getVerifiedSessionUser();
  if (!user) {
    redirect("/login?next=/anggota/peminjaman");
  }

  const supabase = getSupabaseAdmin();
  const [reqRes, loanRes] = await Promise.all([
    supabase
      .from("borrow_requests")
      .select(
        "id, request_code, status, pickup_deadline, reject_reason, created_at, borrow_request_items(id, quantity, books:book_id(id, title, author))"
      )
      .eq("user_id", user.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("loans")
      .select(
        "id, loan_code, borrowed_at, due_at, status, loan_items(id, returned_at, return_condition, book_copies:copy_id(inventory_code, books:book_id(id, title, author)))"
      )
      .eq("user_id", user.userId)
      .order("borrowed_at", { ascending: false }),
  ]);

  const requests = (reqRes.data || []) as unknown as RequestRow[];
  const loans = (loanRes.data || []) as unknown as LoanRow[];
  const activeLoans = loans.filter((l) => l.status !== "completed");
  const pastLoans = loans.filter((l) => l.status === "completed");

  return (
    <main className="hero-atmosphere min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Link
              href="/anggota"
              className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              Area Anggota
            </Link>
            <Link
              href="/katalog"
              className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
            >
              Ajukan Buku Baru
            </Link>
          </div>
          <ThemeSwitch />
        </div>

        <section className="space-y-4">
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Pengajuan &amp; Riwayat Peminjaman
          </h1>

          <div className="surface-card rounded-2xl p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              Status Pengajuan Peminjaman
            </h2>
            {requests.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                Belum ada pengajuan peminjaman online.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                {requests.map((req) => (
                  <li key={req.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-bold text-[var(--accent-text)]">
                          {req.request_code} · {formatDate(req.created_at)}
                        </p>
                        {req.borrow_request_items.map((item) => (
                          <p
                            key={item.id}
                            className="mt-1 text-sm font-bold text-[var(--text-primary)]"
                          >
                            {item.books?.title || "Buku"} ({item.quantity} eks.)
                          </p>
                        ))}
                        {req.status === "approved" && req.pickup_deadline && (
                          <p className="mt-1 text-xs font-semibold text-[var(--accent-text)]">
                            Batas ambil: {formatDate(req.pickup_deadline)}
                          </p>
                        )}
                        {req.status === "rejected" && req.reject_reason && (
                          <p className="mt-1 text-xs text-red-400">
                            Alasan ditolak: {req.reject_reason}
                          </p>
                        )}
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${REQUEST_BADGE[req.status] || "bg-slate-500/20"}`}
                      >
                        {req.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface-card rounded-2xl p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              Peminjaman Aktif
            </h2>
            {activeLoans.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                Tidak ada buku yang sedang dipinjam.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                {activeLoans.map((loan) => (
                  <li key={loan.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-xs font-bold text-[var(--accent-text)]">
                        {loan.loan_code}
                      </p>
                      <p className="text-xs font-bold text-amber-400">
                        Jatuh tempo: {formatDate(loan.due_at)}
                      </p>
                    </div>
                    <ul className="mt-2 space-y-1 text-sm">
                      {loan.loan_items.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap justify-between gap-2 text-[var(--text-primary)]"
                        >
                          <span>
                            {item.book_copies?.books?.title || "Buku"}{" "}
                            <span className="font-mono text-xs text-[var(--text-muted)]">
                              ({item.book_copies?.inventory_code})
                            </span>
                          </span>
                          <span className="text-xs font-semibold text-[var(--text-muted)]">
                            {item.returned_at
                              ? `Kembali (${item.return_condition})`
                              : "Dipinjam"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface-card rounded-2xl p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              Riwayat Peminjaman Selesai
            </h2>
            {pastLoans.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                Belum ada riwayat peminjaman yang selesai.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                {pastLoans.map((loan) => (
                  <li key={loan.id} className="py-3 text-sm">
                    <p className="font-mono text-xs font-bold text-[var(--text-muted)]">
                      {loan.loan_code} · Pinjam {formatDate(loan.borrowed_at)}
                    </p>
                    {loan.loan_items.map((item) => (
                      <p key={item.id} className="mt-0.5 text-[var(--text-primary)]">
                        {item.book_copies?.books?.title || "Buku"} — kembali{" "}
                        {formatDate(item.returned_at)} ({item.return_condition})
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
