"use client";

import { useCallback, useEffect, useState } from "react";
import type { MembershipStatus } from "@/lib/library/types";

interface MemberRow {
  id: string;
  user_id: string;
  member_number: string;
  phone: string;
  address: string;
  member_type: string;
  membership_status: MembershipStatus;
  registered_at: string;
  users: { id: string; name: string; email: string } | null;
}

const STATUS_BADGE: Record<MembershipStatus, string> = {
  aktif: "bg-[var(--accent)]/20 text-[var(--accent-text)]",
  nonaktif: "bg-slate-500/20 text-slate-400",
  dibekukan: "bg-red-500/20 text-red-400",
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function MembersManager() {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const reload = useCallback(async (q: string) => {
    try {
      const qs = q.trim() ? `?search=${encodeURIComponent(q.trim())}` : "";
      const res = await fetch(`/api/library/members${qs}`);
      const data = (await res.json()) as {
        members?: MemberRow[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Gagal memuat data anggota.");
      setMembers(data.members || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const qs = search.trim()
      ? `?search=${encodeURIComponent(search.trim())}`
      : "";
    fetch(`/api/library/members${qs}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          members?: MemberRow[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Gagal memuat data anggota.");
        setMembers(data.members || []);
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
  }, [search]);

  async function handleStatusChange(
    member: MemberRow,
    nextStatus: MembershipStatus
  ) {
    setBusyId(member.id);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/library/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ membership_status: nextStatus }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui status.");

      setFeedback(
        `Status ${member.member_number} diubah menjadi ${nextStatus}.`
      );
      await reload(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
          Perpustakaan
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          Data Anggota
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

      <input
        type="search"
        aria-label="Cari anggota"
        placeholder="Cari nomor anggota (LIB-M000001), nama, email, atau telepon..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)]"
      />

      <div className="surface-card overflow-hidden rounded-2xl">
        {loading ? (
          <p className="p-6 text-sm text-[var(--text-muted)]">Memuat data anggota...</p>
        ) : members.length === 0 ? (
          <p className="p-6 text-sm text-[var(--text-muted)]">
            Belum ada anggota yang sesuai pencarian.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-3">No. Anggota</th>
                  <th className="px-4 py-3">Nama &amp; Email</th>
                  <th className="px-4 py-3">Telepon</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Daftar</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="px-4 py-3 font-mono text-xs font-extrabold text-[var(--accent-text)]">
                      {m.member_number}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[var(--text-primary)]">
                        {m.users?.name || "-"}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {m.users?.email || "-"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">
                      {m.phone || "-"}
                    </td>
                    <td className="px-4 py-3 capitalize text-[var(--text-primary)]">
                      {m.member_type}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                      {formatDate(m.registered_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${STATUS_BADGE[m.membership_status]}`}
                        >
                          {m.membership_status}
                        </span>
                        <select
                          aria-label={`Ubah status ${m.member_number}`}
                          disabled={busyId === m.id}
                          value={m.membership_status}
                          onChange={(e) =>
                            void handleStatusChange(
                              m,
                              e.target.value as MembershipStatus
                            )
                          }
                          className="min-h-[34px] rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-2 text-xs text-[var(--text-primary)]"
                        >
                          <option value="aktif">aktif</option>
                          <option value="nonaktif">nonaktif</option>
                          <option value="dibekukan">dibekukan</option>
                        </select>
                      </div>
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
