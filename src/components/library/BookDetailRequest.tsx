"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface BookDetailRequestProps {
  bookId: string;
  availableCopies: number;
  isLoggedIn: boolean;
}

export function BookDetailRequest({
  bookId,
  availableCopies,
  isLoggedIn,
}: BookDetailRequestProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const maxQty = Math.min(3, Math.max(availableCopies, 1));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/member/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          book_id: bookId,
          quantity,
          notes: notes.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        request?: { request_code: string };
      };
      if (!res.ok) {
        setError(data.error || "Gagal mengirim pengajuan peminjaman.");
        return;
      }

      setSuccess(
        `Pengajuan berhasil dikirim (kode: ${data.request?.request_code || "-"}). Tunggu persetujuan petugas sebelum datang mengambil buku.`
      );
      setNotes("");
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!isLoggedIn) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5">
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          Masuk ke akun anggota untuk mengajukan peminjaman online.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/login?next=/katalog/${bookId}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
          >
            Masuk Sekarang
          </Link>
          <Link
            href="/register"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)]"
          >
            Daftar Anggota
          </Link>
        </div>
      </div>
    );
  }

  if (availableCopies <= 0) {
    return (
      <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm font-semibold text-[var(--text-primary)]">
        Maaf, saat ini semua eksemplar buku ini sedang dipinjam atau tidak tersedia.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-inset)] p-5"
    >
      <h2 className="text-base font-extrabold text-[var(--text-primary)]">
        Ajukan Peminjaman Online
      </h2>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#d94d38] bg-[#d94d38]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="space-y-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          <p>{success}</p>
          <Link
            href="/anggota/peminjaman"
            className="inline-block font-bold text-[var(--accent-text)] underline"
          >
            Lihat Status Pengajuan
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <div>
          <label
            htmlFor="req-qty"
            className="block text-sm font-semibold text-[var(--text-primary)]"
          >
            Jumlah
          </label>
          <input
            id="req-qty"
            type="number"
            min={1}
            max={maxQty}
            value={quantity}
            onChange={(e) => setQuantity(Math.min(maxQty, Math.max(1, Number(e.target.value) || 1)))}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="req-notes"
            className="block text-sm font-semibold text-[var(--text-primary)]"
          >
            Catatan untuk petugas (opsional)
          </label>
          <input
            id="req-notes"
            type="text"
            maxLength={200}
            placeholder="Misal: rencana ambil besok sore"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {submitting ? "Mengirim Pengajuan..." : "Kirim Pengajuan Peminjaman"}
      </button>
    </form>
  );
}
