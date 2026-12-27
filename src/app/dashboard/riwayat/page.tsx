import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

interface LoanHistory {
  id: string;
  loan_code: string;
  borrowed_at: string;
  due_at: string;
  status: string;
  users: { name: string } | null;
}

interface ReturnHistory {
  id: string;
  condition: string;
  returned_at: string;
  loan_items: {
    book_copies: { inventory_code: string; books: { title: string } | null } | null;
    loans: { loan_code: string; users: { name: string } | null } | null;
  } | null;
}

interface LogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
  users: { name: string } | null;
}

export default async function HistoryPage() {
  const supabase = getSupabaseAdmin();
  const [loansRes, returnsRes, logsRes] = await Promise.all([
    supabase
      .from("loans")
      .select("id, loan_code, borrowed_at, due_at, status, users:user_id(name)")
      .order("borrowed_at", { ascending: false })
      .limit(50),
    supabase
      .from("returns")
      .select(
        "id, condition, returned_at, loan_items:loan_item_id(book_copies:copy_id(inventory_code, books:book_id(title)), loans:loan_id(loan_code, users:user_id(name)))"
      )
      .order("returned_at", { ascending: false })
      .limit(50),
    supabase
      .from("activity_logs")
      .select("id, action, entity_type, entity_id, created_at, users:actor_id(name)")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const loans = (loansRes.data || []) as unknown as LoanHistory[];
  const returns = (returnsRes.data || []) as unknown as ReturnHistory[];
  const logs = (logsRes.data || []) as unknown as LogRow[];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
          Perpustakaan
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          Riwayat Transaksi &amp; Aktivitas
        </h1>
      </div>

      <section className="surface-card rounded-2xl p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          Transaksi Peminjaman (50 Terbaru)
        </h2>
        {loans.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--text-muted)]">Belum ada data.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Kode</th>
                  <th className="py-2 pr-3">Anggota</th>
                  <th className="py-2 pr-3">Pinjam</th>
                  <th className="py-2 pr-3">Jatuh Tempo</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {loans.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 font-mono text-xs font-bold text-[var(--accent-text)]">
                      {l.loan_code}
                    </td>
                    <td className="py-2 pr-3 font-semibold text-[var(--text-primary)]">
                      {l.users?.name || "-"}
                    </td>
                    <td className="py-2 pr-3 text-xs text-[var(--text-muted)]">
                      {formatDate(l.borrowed_at)}
                    </td>
                    <td className="py-2 pr-3 text-xs text-[var(--text-muted)]">
                      {formatDate(l.due_at)}
                    </td>
                    <td className="py-2 text-xs font-bold uppercase text-[var(--text-primary)]">
                      {l.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-card rounded-2xl p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          Riwayat Pengembalian (50 Terbaru)
        </h2>
        {returns.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--text-muted)]">Belum ada data.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Waktu</th>
                  <th className="py-2 pr-3">Barcode</th>
                  <th className="py-2 pr-3">Buku</th>
                  <th className="py-2 pr-3">Anggota</th>
                  <th className="py-2">Kondisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 text-xs text-[var(--text-muted)]">
                      {formatDate(r.returned_at)}
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs font-bold text-[var(--accent-text)]">
                      {r.loan_items?.book_copies?.inventory_code || "-"}
                    </td>
                    <td className="py-2 pr-3 font-semibold text-[var(--text-primary)]">
                      {r.loan_items?.book_copies?.books?.title || "-"}
                    </td>
                    <td className="py-2 pr-3 text-[var(--text-muted)]">
                      {r.loan_items?.loans?.users?.name || "-"}
                    </td>
                    <td className="py-2 text-xs font-bold capitalize text-[var(--text-primary)]">
                      {r.condition}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-card rounded-2xl p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          Log Aktivitas Sistem (50 Terbaru)
        </h2>
        {logs.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--text-muted)]">Belum ada aktivitas.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Waktu</th>
                  <th className="py-2 pr-3">Aktor</th>
                  <th className="py-2 pr-3">Aksi</th>
                  <th className="py-2">Entitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-3 text-xs text-[var(--text-muted)]">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="py-2 pr-3 text-xs font-semibold text-[var(--text-primary)]">
                      {log.users?.name || "Sistem"}
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs text-[var(--accent-text)]">
                      {log.action}
                    </td>
                    <td className="py-2 text-xs text-[var(--text-muted)]">
                      {log.entity_type}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
