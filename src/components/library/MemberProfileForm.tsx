"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { MemberType } from "@/lib/library/types";

interface MemberProfileFormProps {
  initialName: string;
  initialPhone: string;
  initialAddress: string;
  initialMemberType: MemberType;
}

export function MemberProfileForm({
  initialName,
  initialPhone,
  initialAddress,
  initialMemberType,
}: MemberProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [address, setAddress] = useState(initialAddress);
  const [memberType, setMemberType] = useState<MemberType>(initialMemberType);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError("Nama lengkap minimal 2 karakter.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/member/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          member_type: memberType,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Gagal menyimpan profil anggota.");
        return;
      }

      setSuccess("Profil anggota berhasil diperbarui.");
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-6">
      <h2 className="text-base font-bold text-[var(--text-primary)]">
        Perbarui Data Anggota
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
          className="rounded-xl border border-[var(--accent)] bg-[var(--accent)]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {success}
        </div>
      )}

      <div>
        <label
          htmlFor="prof-name"
          className="block text-sm font-semibold text-[var(--text-primary)]"
        >
          Nama lengkap
        </label>
        <input
          id="prof-name"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="prof-phone"
            className="block text-sm font-semibold text-[var(--text-primary)]"
          >
            Nomor telepon
          </label>
          <input
            id="prof-phone"
            type="tel"
            placeholder="08xxxxxxxxxx"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="prof-member-type"
            className="block text-sm font-semibold text-[var(--text-primary)]"
          >
            Jenis anggota
          </label>
          <select
            id="prof-member-type"
            value={memberType}
            onChange={(e) => setMemberType(e.target.value as MemberType)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
          >
            <option value="umum">Umum</option>
            <option value="pelajar">Pelajar</option>
            <option value="mahasiswa">Mahasiswa</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="prof-address"
          className="block text-sm font-semibold text-[var(--text-primary)]"
        >
          Alamat
        </label>
        <textarea
          id="prof-address"
          rows={3}
          maxLength={300}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {saving ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </form>
  );
}
