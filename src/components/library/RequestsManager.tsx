"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface RequestRow {
  id: string;
  request_code: string;
  user_id: string;
  status: string;
  pickup_deadline: string | null;
  notes: string;
  reject_reason: string;
  created_at: string;
  users: { id: string; name: string; email: string } | null;
  member: { member_number: string; membership_status: string } | null;
  borrow_request_items: Array<{
    id: string;
    quantity: number;
    books: { id: string; title: string; author: string } | null;
  }>;
}

const BADGE_MAP: Record<string, string> = {
  pending: "bg-amber-500/20 text-amber-400",
  approved: "bg-[var(--accent)]/20 text-[var(--accent-text)]",
  rejected: "bg-red-500/20 text-red-400",
  expired: "bg-slate-500/20 text-slate-400",
  fulfilled: "bg-blue-500/20 text-blue-400",
};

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

export function RequestsManager() {
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [filterStatus, setFilterStatus] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function reload(status: string) {
    try {
      const qs = status ? `?status=${encodeURIComponent(status)}` : "";
      const res = await fetch(`/api/library/requests${qs}`);
      const data = (await res.json()) as {
        requests?: RequestRow[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Gagal memuat permintaan.");
      setRequests(data.requests || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    const qs = filterStatus ? `?status=${encodeURIComponent(filterStatus)}` : "";
    fetch(`/api/library/requests${qs}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          requests?: RequestRow[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Gagal memuat permintaan.");
        setRequests(data.requests || []);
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
  }, [filterStatus]);

  async function handleAction(
    req: RequestRow,
    action: "approve" | "reject" | "expire"
  ) {
    let rejectReason = "";
    if (action === "reject") {
      const input = window.prompt("Alasan penolakan (opsional):", "");
      if (input === null) return;
      rejectReason = input;
    }

    setBusyId(req.id);
    setError(null);
    setFeedback(null);

    try {
      const body: Record<string, string> = { action };
      if (action === "reject") {
        body.reject_reason = rejectReason;
      }

      const res = await fetch(`/api/library/requests/${req.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui permintaan.");

      setFeedback(`Permintaan ${req.request_code} berhasil di-${action}.`);
      await reload(filterStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
            Perpustakaan
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Permintaan Peminjaman Online
          </h1>
        </div>

        <select
          aria-label="Filter status permintaan"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="min-h-[44px] rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)]"
        >
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="rejected">Rejected</option>
          <option value="expired">Expired</option>
          <option value="">Semua Status</option>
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

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-[var(--accent)] bg-[var(--accent)]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {feedback}
        </div>
      )}

      <div className="surface-card rounded-2xl p-4 sm:p-6">
        {loading ? (
          <p className="text-sm text-[var(--text-muted)]">Memuat permintaan...</p>
        ) : requests.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Tidak ada permintaan peminjaman untuk filter ini.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {requests.map((req) => (
              <li
                key={req.id}
                className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-[var(--accent-text)]">
                      {req.request_code}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${BADGE_MAP[req.status] || "bg-slate-500/20"}`}
                    >
                      {req.status}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {formatDate(req.created_at)}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {req.users?.name || "Anggota"}{" "}
                    <span className="font-mono text-xs font-semibold text-[var(--text-muted)]">
                      ({req.member?.member_number || "-"})
                    </span>
                  </p>

                  {req.borrow_request_items.map((item) => (
                    <p key={item.id} className="text-sm text-[var(--text-muted)]">
                      &bull; {item.books?.title || "Buku"} — {item.quantity} eks.
                    </p>
                  ))}

                  {req.notes && (
                    <p className="text-xs italic text-[var(--text-muted)]">
                      Catatan: {req.notes}
                    </p>
                  )}

                  {req.status === "approved" && req.pickup_deadline && (
                    <p className="text-xs font-semibold text-[var(--accent-text)]">
                      Batas ambil: {formatDate(req.pickup_deadline)}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {req.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleAction(req, "approve")}
                        className="min-h-[38px] rounded-full bg-[var(--accent)] px-4 text-xs font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                      >
                        Setujui (2 Hari)
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleAction(req, "reject")}
                        className="min-h-[38px] rounded-full border border-red-500/50 bg-red-600/15 px-4 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white disabled:opacity-50"
                      >
                        Tolak
                      </button>
                    </>
                  )}
                  {req.status === "approved" && (
                    <>
                      <Link
                        href={`/dashboard/peminjaman?member=${encodeURIComponent(req.member?.member_number || "")}&request_id=${req.id}`}
                        className="inline-flex min-h-[38px] items-center rounded-full bg-[var(--accent)] px-4 text-xs font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
                      >
                        Proses Serah Terima
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleAction(req, "expire")}
                        className="min-h-[38px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        Kedaluwarsa
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
