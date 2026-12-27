import { PrintReportButton } from "@/components/library/PrintReportButton";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

interface OverdueLoan {
  id: string;
  loan_code: string;
  due_at: string;
  users: { name: string; email: string } | null;
}

interface FineRow {
  id: string;
  amount: number;
  reason: string;
  status: string;
  users: { name: string } | null;
}

export default async function ReportsPage() {
  const supabase = getSupabaseAdmin();
  const nowIso = new Date().toISOString();

  const [
    booksCount,
    copiesCount,
    membersCount,
    overdueRes,
    finesRes,
  ] = await Promise.all([
    supabase
      .from("books")
      .select("id", { count: "exact", head: true })
      .is("archived_at", null),
    supabase
      .from("book_copies")
      .select("id", { count: "exact", head: true })
      .is("archived_at", null),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .is("archived_at", null),
    supabase
      .from("loans")
      .select("id, loan_code, due_at, users:user_id(name, email)")
      .in("status", ["active", "overdue"])
      .lt("due_at", nowIso)
      .order("due_at", { ascending: true }),
    supabase
      .from("fines")
      .select("id, amount, reason, status, users:user_id(name)")
      .eq("status", "unpaid")
      .order("created_at", { ascending: false }),
  ]);

  const overdueLoans = (overdueRes.data || []) as unknown as OverdueLoan[];
  const unpaidFines = (finesRes.data || []) as unknown as FineRow[];
  const totalUnpaid = unpaidFines.reduce((sum, f) => sum + Number(f.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
            Perpustakaan
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Laporan Perpustakaan
          </h1>
        </div>
        <PrintReportButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-2xl p-5">
          <p className="text-xs font-bold text-[var(--text-muted)] uppercase">Judul Buku</p>
          <p className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">{booksCount.count ?? 0}</p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <p className="text-xs font-bold text-[var(--text-muted)] uppercase">Total Eksemplar</p>
          <p className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">{copiesCount.count ?? 0}</p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <p className="text-xs font-bold text-[var(--text-muted)] uppercase">Total Anggota</p>
          <p className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">{membersCount.count ?? 0}</p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <p className="text-xs font-bold text-[var(--text-muted)] uppercase">Denda Belum Lunas</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-400">
            Rp {totalUnpaid.toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      <section className="surface-card rounded-2xl p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          Daftar Peminjaman Terlambat ({overdueLoans.length})
        </h2>
        {overdueLoans.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Tidak ada buku yang terlambat dikembalikan.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)] text-sm">
            {overdueLoans.map((loan) => (
              <li key={loan.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <div>
                  <span className="font-mono text-xs font-bold text-red-400">
                    {loan.loan_code}
                  </span>{" "}
                  — <strong className="text-[var(--text-primary)]">{loan.users?.name || "-"}</strong>
                  <span className="ml-2 text-xs text-[var(--text-muted)]">
                    {loan.users?.email}
                  </span>
                </div>
                <span className="text-xs font-bold text-red-400">
                  Jatuh tempo: {formatDate(loan.due_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="surface-card rounded-2xl p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          Denda Belum Dibayar ({unpaidFines.length})
        </h2>
        {unpaidFines.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Tidak ada denda yang belum lunas.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)] text-sm">
            {unpaidFines.map((fine) => (
              <li key={fine.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <div>
                  <strong className="text-[var(--text-primary)]">{fine.users?.name || "-"}</strong>
                  <span className="ml-2 text-xs text-[var(--text-muted)]">{fine.reason}</span>
                </div>
                <span className="font-mono text-xs font-bold text-amber-400">
                  Rp {Number(fine.amount || 0).toLocaleString("id-ID")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
