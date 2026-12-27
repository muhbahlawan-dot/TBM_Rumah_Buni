import Link from "next/link";
import {
  isDatabaseConfigured,
  listTable,
  type NewsRecord,
  type ServiceRecord,
  type UserRecord,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DashboardHomePage() {
  let usersCount = 0;
  let servicesCount = 0;
  let publishedNewsCount = 0;
  let draftNewsCount = 0;
  let loadError: string | null = null;

  if (!isDatabaseConfigured()) {
    loadError =
      "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur di .env.local.";
  } else {
    try {
      const [users, services, news] = await Promise.all([
        listTable<UserRecord>("Users"),
        listTable<ServiceRecord>("Services"),
        listTable<NewsRecord>("News"),
      ]);
      usersCount = users.length;
      servicesCount = services.length;
      publishedNewsCount = news.filter((n) => n.status === "published").length;
      draftNewsCount = news.filter((n) => n.status !== "published").length;
    } catch (err) {
      loadError =
        err instanceof Error ? err.message : "Gagal memuat data dari database.";
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
          Ringkasan Pengelolaan
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          Dashboard Rumah Buni
        </h1>
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#d94d38] bg-[#d94d38]/12 p-5 text-sm font-semibold text-[var(--text-primary)]"
        >
          {loadError}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="surface-card rounded-2xl p-5">
            <p className="text-xs font-bold text-[var(--text-muted)] uppercase">
              Pengguna Terdaftar
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
              {usersCount}
            </p>
            <Link
              href="/dashboard/users"
              className="mt-3 inline-flex min-h-[40px] items-center text-sm font-bold text-[var(--accent-text)] hover:underline"
            >
              Kelola user
            </Link>
          </div>

          <div className="surface-card rounded-2xl p-5">
            <p className="text-xs font-bold text-[var(--text-muted)] uppercase">
              Layanan Literasi
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
              {servicesCount}
            </p>
            <Link
              href="/dashboard/services"
              className="mt-3 inline-flex min-h-[40px] items-center text-sm font-bold text-[var(--accent-text)] hover:underline"
            >
              Kelola layanan
            </Link>
          </div>

          <div className="surface-card rounded-2xl p-5">
            <p className="text-xs font-bold text-[var(--text-muted)] uppercase">
              Berita &amp; Kegiatan
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
              {publishedNewsCount}{" "}
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                terbit / {draftNewsCount} draft
              </span>
            </p>
            <Link
              href="/dashboard/news"
              className="mt-3 inline-flex min-h-[40px] items-center text-sm font-bold text-[var(--accent-text)] hover:underline"
            >
              Kelola berita
            </Link>
          </div>
        </div>
      )}

      <div className="surface-elevated flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
            Sistem Perpustakaan
          </p>
          <p className="mt-1 text-base font-extrabold text-[var(--text-primary)]">
            Kelola buku, barcode, anggota, peminjaman, dan pengembalian.
          </p>
        </div>
        <Link
          href="/dashboard/perpustakaan"
          className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
        >
          Buka Dashboard Perpustakaan
        </Link>
      </div>
    </div>
  );
}
