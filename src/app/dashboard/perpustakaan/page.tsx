import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function LibraryDashboardPage() {
  const supabase = getSupabaseAdmin();
  const nowIso = new Date().toISOString();

  const [
    booksRes,
    copiesRes,
    availableCopiesRes,
    borrowedCopiesRes,
    membersRes,
    pendingReqRes,
    activeLoansRes,
    overdueLoansRes,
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
      .from("book_copies")
      .select("id", { count: "exact", head: true })
      .eq("status", "available")
      .is("archived_at", null),
    supabase
      .from("book_copies")
      .select("id", { count: "exact", head: true })
      .eq("status", "borrowed")
      .is("archived_at", null),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .is("archived_at", null),
    supabase
      .from("borrow_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("loans")
      .select("id", { count: "exact", head: true })
      .in("status", ["active", "overdue"]),
    supabase
      .from("loans")
      .select("id", { count: "exact", head: true })
      .in("status", ["active", "overdue"])
      .lt("due_at", nowIso),
  ]);

  const stats = [
    { label: "Total Judul Buku", value: booksRes.count ?? 0, href: "/dashboard/buku" },
    { label: "Total Eksemplar", value: copiesRes.count ?? 0, href: "/dashboard/eksemplar" },
    { label: "Buku Tersedia", value: availableCopiesRes.count ?? 0, href: "/dashboard/eksemplar" },
    { label: "Buku Dipinjam", value: borrowedCopiesRes.count ?? 0, href: "/dashboard/peminjaman" },
    { label: "Total Anggota", value: membersRes.count ?? 0, href: "/dashboard/anggota" },
    { label: "Permintaan Pending", value: pendingReqRes.count ?? 0, href: "/dashboard/permintaan" },
    { label: "Transaksi Aktif", value: activeLoansRes.count ?? 0, href: "/dashboard/peminjaman" },
    { label: "Terlambat Kembali", value: overdueLoansRes.count ?? 0, href: "/dashboard/laporan", danger: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
          Ringkasan Perpustakaan
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          Dashboard Perpustakaan
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`surface-card rounded-2xl p-5 transition-colors hover:border-[var(--accent)] ${
              item.danger && item.value > 0 ? "!border-red-500/60" : ""
            }`}
          >
            <p className="text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
              {item.label}
            </p>
            <p
              className={`mt-2 text-3xl font-extrabold ${
                item.danger && item.value > 0
                  ? "text-red-400"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {item.value}
            </p>
          </Link>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/dashboard/peminjaman"
          className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
        >
          Scanner Peminjaman
        </Link>
        <Link
          href="/dashboard/pengembalian"
          className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 text-sm font-bold text-[var(--accent-text)] hover:border-[var(--accent)]"
        >
          Scanner Pengembalian
        </Link>
        <Link
          href="/dashboard/barcode"
          className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          Cetak Barcode Buku
        </Link>
        <Link
          href="/dashboard/laporan"
          className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          Lihat Laporan
        </Link>
      </div>
    </div>
  );
}
