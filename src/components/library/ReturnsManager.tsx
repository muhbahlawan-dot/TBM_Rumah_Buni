"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { BookCondition } from "@/lib/library/types";
import { BarcodeScanner } from "./BarcodeScanner";

interface ScannedReturnInfo {
  copy: {
    id: string;
    inventory_code: string;
    status: string;
    books: { title: string; author: string } | null;
  };
  active_loan: {
    id: string;
    loans: {
      id: string;
      loan_code: string;
      borrowed_at: string;
      due_at: string;
      users: { id: string; name: string; email: string } | null;
    } | null;
  } | null;
}

interface ReturnHistoryRow {
  id: string;
  condition: string;
  notes: string;
  returned_at: string;
  loan_items: {
    book_copies: {
      inventory_code: string;
      books: { title: string } | null;
    } | null;
    loans: {
      loan_code: string;
      users: { name: string } | null;
    } | null;
  } | null;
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

export function ReturnsManager() {
  const [scanned, setScanned] = useState<ScannedReturnInfo | null>(null);
  const [condition, setCondition] = useState<BookCondition>("baik");
  const [notes, setNotes] = useState("");
  const [fineAmount, setFineAmount] = useState("0");
  const [fineReason, setFineReason] = useState("");
  const [history, setHistory] = useState<ReturnHistoryRow[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/library/returns");
      const data = (await res.json()) as { returns?: ReturnHistoryRow[] };
      if (res.ok) setHistory(data.returns || []);
    } catch {
      // Ignore refresh error
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/library/returns")
      .then(async (res) => {
        const data = (await res.json()) as { returns?: ReturnHistoryRow[] };
        if (!cancelled && res.ok) setHistory(data.returns || []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const handleScan = useCallback(async (code: string) => {
    setError(null);
    setFeedback(null);
    setScanned(null);

    try {
      const res = await fetch(
        `/api/library/scan?code=${encodeURIComponent(code)}`
      );
      const data = (await res.json()) as {
        type?: string;
        copy?: ScannedReturnInfo["copy"];
        active_loan?: ScannedReturnInfo["active_loan"];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Barcode tidak ditemukan.");
      if (data.type !== "book_copy" || !data.copy) {
        throw new Error("Kode yang dipindai bukan barcode buku (LIB-######).");
      }
      if (!data.active_loan) {
        throw new Error(
          `Buku ${data.copy.inventory_code} tidak sedang dipinjam (status: ${data.copy.status}).`
        );
      }

      setScanned({
        copy: data.copy,
        active_loan: data.active_loan,
      });
      setCondition("baik");
      setNotes("");
      setFineAmount("0");
      setFineReason("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memeriksa barcode.");
    }
  }, []);

  async function handleConfirmReturn(event: FormEvent) {
    event.preventDefault();
    if (!scanned) return;

    setSubmitting(true);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch("/api/library/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventory_code: scanned.copy.inventory_code,
          condition,
          notes: notes.trim(),
          fine_amount: Number(fineAmount) || 0,
          fine_reason: fineReason.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        copy?: { inventory_code: string; status: string };
      };
      if (!res.ok) throw new Error(data.error || "Gagal memproses pengembalian.");

      setFeedback(
        `Buku ${data.copy?.inventory_code || scanned.copy.inventory_code} dikembalikan (status baru: ${data.copy?.status || "-"}).`
      );
      setScanned(null);
      await loadHistory();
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
          Pengembalian Buku (Scanner)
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
            1. Pindai Barcode Buku
          </h2>
          <BarcodeScanner
            label="Scan Barcode Eksemplar yang Dikembalikan"
            placeholder="LIB-000001"
            onScan={(code) => void handleScan(code)}
          />
          <p className="text-xs text-[var(--text-muted)]">
            Aturan otomatis: kondisi <strong>baik</strong> → <code>available</code>,{" "}
            <strong>rusak</strong> → <code>maintenance</code>,{" "}
            <strong>hilang</strong> → <code>lost</code>.
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[var(--text-primary)]">
            2. Verifikasi Kondisi &amp; Konfirmasi
          </h2>

          {!scanned ? (
            <p className="mt-4 text-sm text-[var(--text-muted)]">
              Pindai barcode buku di samping untuk menampilkan data peminjam dan memproses pengembalian.
            </p>
          ) : (
            <form onSubmit={handleConfirmReturn} className="mt-4 space-y-4">
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 text-sm">
                <p className="font-mono text-xs font-extrabold text-[var(--accent-text)]">
                  {scanned.copy.inventory_code} ·{" "}
                  {scanned.active_loan?.loans?.loan_code}
                </p>
                <p className="mt-1 text-base font-extrabold text-[var(--text-primary)]">
                  {scanned.copy.books?.title || "Buku"}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Peminjam:{" "}
                  <strong className="text-[var(--text-primary)]">
                    {scanned.active_loan?.loans?.users?.name || "Anggota"}
                  </strong>{" "}
                  · Jatuh tempo:{" "}
                  {scanned.active_loan?.loans?.due_at
                    ? formatDate(scanned.active_loan.loans.due_at)
                    : "-"}
                </p>
              </div>

              <div>
                <label
                  htmlFor="ret-condition"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Kondisi buku saat kembali
                </label>
                <select
                  id="ret-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as BookCondition)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 text-sm text-[var(--text-primary)]"
                >
                  <option value="baik">Baik (kembali tersedia)</option>
                  <option value="rusak">Rusak (masuk maintenance)</option>
                  <option value="hilang">Hilang (ditandai lost)</option>
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ret-fine"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Denda (Rp, opsional)
                  </label>
                  <input
                    id="ret-fine"
                    type="number"
                    min={0}
                    step={500}
                    value={fineAmount}
                    onChange={(e) => setFineAmount(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ret-fine-reason"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Alasan denda (opsional)
                  </label>
                  <input
                    id="ret-fine-reason"
                    type="text"
                    placeholder="Terlambat / rusak"
                    value={fineReason}
                    onChange={(e) => setFineReason(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ret-notes"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Catatan pengembalian (opsional)
                </label>
                <input
                  id="ret-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {submitting ? "Memproses..." : "Konfirmasi Pengembalian"}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="surface-card rounded-2xl p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          Riwayat Pengembalian Terbaru
        </h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Belum ada riwayat pengembalian.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Tanggal</th>
                  <th className="px-4 py-2.5">Barcode</th>
                  <th className="px-4 py-2.5">Buku</th>
                  <th className="px-4 py-2.5">Anggota</th>
                  <th className="px-4 py-2.5">Kondisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {history.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-2.5 text-xs text-[var(--text-muted)]">
                      {formatDate(row.returned_at)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs font-bold text-[var(--accent-text)]">
                      {row.loan_items?.book_copies?.inventory_code || "-"}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">
                      {row.loan_items?.book_copies?.books?.title || "-"}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-muted)]">
                      {row.loan_items?.loans?.users?.name || "-"}
                    </td>
                    <td className="px-4 py-2.5 capitalize font-semibold text-[var(--text-primary)]">
                      {row.condition}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
