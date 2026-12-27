"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BarcodeScanner } from "./BarcodeScanner";

interface ScannedMember {
  user_id: string;
  member_number: string;
  member_type: string;
  membership_status: string;
  users: { id: string; name: string; email: string } | null;
}

interface ApprovedRequest {
  id: string;
  request_code: string;
  pickup_deadline: string | null;
  borrow_request_items: Array<{
    id: string;
    quantity: number;
    books: { id: string; title: string } | null;
  }>;
}

interface ScannedCopy {
  id: string;
  inventory_code: string;
  status: string;
  books: { id: string; title: string; author: string } | null;
}

interface LoanRow {
  id: string;
  loan_code: string;
  borrowed_at: string;
  due_at: string;
  status: string;
  users: { id: string; name: string } | null;
  loan_items: Array<{
    id: string;
    returned_at: string | null;
    book_copies: {
      inventory_code: string;
      books: { title: string } | null;
    } | null;
  }>;
}

function defaultDueDate(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function LoanCheckoutManager() {
  const searchParams = useSearchParams();
  const presetMember = searchParams.get("member") || "";
  const presetRequestId = searchParams.get("request_id") || "";

  const [member, setMember] = useState<ScannedMember | null>(null);
  const [approvedRequests, setApprovedRequests] = useState<ApprovedRequest[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState(presetRequestId);
  const [scannedCopies, setScannedCopies] = useState<ScannedCopy[]>([]);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [notes, setNotes] = useState("");
  const [activeLoans, setActiveLoans] = useState<LoanRow[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const lookupMember = useCallback(async (code: string) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/library/scan?code=${encodeURIComponent(code)}`
      );
      const data = (await res.json()) as {
        type?: string;
        member?: ScannedMember;
        approved_requests?: ApprovedRequest[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Kartu anggota tidak ditemukan.");
      if (data.type !== "member" || !data.member) {
        throw new Error("Kode yang dipindai bukan kartu anggota (LIB-M######).");
      }
      if (data.member.membership_status !== "aktif") {
        throw new Error(
          `Anggota ${data.member.member_number} berstatus ${data.member.membership_status}.`
        );
      }

      setMember(data.member);
      setApprovedRequests(data.approved_requests || []);
      setFeedback(`Anggota teridentifikasi: ${data.member.users?.name || data.member.member_number}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memeriksa anggota.");
    }
  }, []);

  const lookupBookCopy = useCallback(
    async (code: string) => {
      setError(null);
      setFeedback(null);
      try {
        const res = await fetch(
          `/api/library/scan?code=${encodeURIComponent(code)}`
        );
        const data = (await res.json()) as {
          type?: string;
          copy?: ScannedCopy;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || "Barcode buku tidak ditemukan.");
        if (data.type !== "book_copy" || !data.copy) {
          throw new Error("Kode yang dipindai bukan barcode buku (LIB-######).");
        }
        if (data.copy.status !== "available" && data.copy.status !== "reserved") {
          throw new Error(
            `Buku ${data.copy.inventory_code} tidak tersedia (status: ${data.copy.status}).`
          );
        }

        const copy = data.copy;
        setScannedCopies((prev) => {
          if (prev.some((c) => c.id === copy.id)) {
            setError(`Eksemplar ${copy.inventory_code} sudah ada di daftar.`);
            return prev;
          }
          setFeedback(`Buku ditambahkan: ${copy.books?.title || copy.inventory_code}`);
          return [...prev, copy];
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memeriksa buku.");
      }
    },
    []
  );

  async function refreshActiveLoans() {
    try {
      const res = await fetch("/api/library/loans?status=active");
      const data = (await res.json()) as { loans?: LoanRow[] };
      if (res.ok) setActiveLoans(data.loans || []);
    } catch {
      // Ignore refresh errors
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/library/loans?status=active")
      .then(async (res) => {
        const data = (await res.json()) as { loans?: LoanRow[] };
        if (!cancelled && res.ok) setActiveLoans(data.loans || []);
      })
      .catch(() => undefined);

    if (presetMember) {
      fetch(`/api/library/scan?code=${encodeURIComponent(presetMember)}`)
        .then(async (res) => {
          const data = (await res.json()) as {
            type?: string;
            member?: ScannedMember;
            approved_requests?: ApprovedRequest[];
          };
          if (!cancelled && res.ok && data.type === "member" && data.member) {
            setMember(data.member);
            setApprovedRequests(data.approved_requests || []);
          }
        })
        .catch(() => undefined);
    }

    return () => {
      cancelled = true;
    };
  }, [presetMember]);

  async function handleCheckout() {
    if (!member) {
      setError("Pindai kartu anggota terlebih dahulu.");
      return;
    }
    if (scannedCopies.length === 0) {
      setError("Pindai minimal satu barcode buku.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch("/api/library/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: member.user_id,
          copy_ids: scannedCopies.map((c) => c.id),
          due_at: new Date(`${dueDate}T23:59:59+07:00`).toISOString(),
          request_id: selectedRequestId || null,
          notes: notes.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        loan?: { loan_code: string };
      };
      if (!res.ok) throw new Error(data.error || "Gagal mencatat peminjaman.");

      setFeedback(
        `Transaksi peminjaman berhasil (${data.loan?.loan_code || "-"}). ${scannedCopies.length} eksemplar diserahkan.`
      );
      setMember(null);
      setApprovedRequests([]);
      setSelectedRequestId("");
      setScannedCopies([]);
      setNotes("");
      await refreshActiveLoans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
          Perpustakaan
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          Transaksi Peminjaman (Scanner)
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

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface-card space-y-4 rounded-2xl p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[var(--text-primary)]">
            1. Identifikasi Anggota
          </h2>
          <BarcodeScanner
            label="Scan QR/Barcode Kartu Anggota"
            placeholder="LIB-M000001"
            onScan={(code) => void lookupMember(code)}
          />

          {member && (
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-bold text-[var(--accent-text)]">
                    {member.member_number}
                  </p>
                  <p className="text-base font-extrabold text-[var(--text-primary)]">
                    {member.users?.name || "Anggota"}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {member.users?.email} · {member.member_type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMember(null);
                    setApprovedRequests([]);
                    setSelectedRequestId("");
                  }}
                  className="text-xs font-bold text-red-400 hover:underline"
                >
                  Ganti
                </button>
              </div>

              {approvedRequests.length > 0 && (
                <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                  <label
                    htmlFor="loan-req-select"
                    className="block text-xs font-bold text-[var(--text-primary)]"
                  >
                    Tautkan permintaan disetujui (opsional):
                  </label>
                  <select
                    id="loan-req-select"
                    value={selectedRequestId}
                    onChange={(e) => setSelectedRequestId(e.target.value)}
                    className="mt-1.5 min-h-[38px] w-full rounded-lg border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="">-- Peminjaman langsung --</option>
                    {approvedRequests.map((req) => (
                      <option key={req.id} value={req.id}>
                        {req.request_code} —{" "}
                        {req.borrow_request_items
                          .map((i) => `${i.books?.title || "Buku"} (${i.quantity})`)
                          .join(", ")}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="surface-card space-y-4 rounded-2xl p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[var(--text-primary)]">
            2. Pindai Barcode Buku
          </h2>
          <BarcodeScanner
            label="Scan Barcode Eksemplar Buku"
            placeholder="LIB-000001"
            onScan={(code) => void lookupBookCopy(code)}
          />

          {scannedCopies.length > 0 && (
            <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4">
              {scannedCopies.map((copy) => (
                <li
                  key={copy.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-[var(--accent-text)]">
                      {copy.inventory_code}
                    </p>
                    <p className="truncate font-semibold text-[var(--text-primary)]">
                      {copy.books?.title || "Buku"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setScannedCopies((prev) =>
                        prev.filter((c) => c.id !== copy.id)
                      )
                    }
                    className="shrink-0 text-xs font-bold text-red-400 hover:underline"
                  >
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="loan-due"
                className="block text-xs font-bold text-[var(--text-primary)]"
              >
                Tanggal jatuh tempo
              </label>
              <input
                id="loan-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="loan-notes"
                className="block text-xs font-bold text-[var(--text-primary)]"
              >
                Catatan (opsional)
              </label>
              <input
                id="loan-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={submitting || !member || scannedCopies.length === 0}
            onClick={() => void handleCheckout()}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {submitting
              ? "Memproses..."
              : `Konfirmasi Serah Terima (${scannedCopies.length} Buku)`}
          </button>
        </div>
      </div>

      <div className="surface-card rounded-2xl p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          Peminjaman Aktif ({activeLoans.length})
        </h2>
        {activeLoans.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Belum ada transaksi peminjaman aktif.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)] text-sm">
            {activeLoans.map((loan) => (
              <li
                key={loan.id}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-[var(--accent-text)]">
                    {loan.loan_code} · {loan.users?.name || "Anggota"}
                  </p>
                  <p className="text-[var(--text-primary)]">
                    {loan.loan_items
                      .map(
                        (i) =>
                          `${i.book_copies?.books?.title || "Buku"} (${i.book_copies?.inventory_code || "-"})`
                      )
                      .join(", ")}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold text-amber-400">
                  Jatuh tempo: {formatDate(loan.due_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
