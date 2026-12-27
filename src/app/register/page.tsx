"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { siteConfig } from "@/config/site";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [memberType, setMemberType] = useState<"umum" | "pelajar" | "mahasiswa">("umum");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Nama lengkap minimal 2 karakter.");
      return;
    }

    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          member_type: memberType,
          password,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Pendaftaran gagal.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Koneksi gagal. Pastikan server berjalan dan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="hero-atmosphere flex min-h-screen flex-col px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-md justify-end">
        <ThemeSwitch />
      </div>
      <div className="flex flex-1 items-center justify-center py-8">
        <div className="surface-card w-full max-w-md rounded-[20px] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <Image
              src={siteConfig.logoPath}
              alt={`Logo ${siteConfig.fullName}`}
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl border border-[var(--border-subtle)] object-cover"
            />
            <div>
              <p className="text-xs font-bold tracking-[0.12em] text-[var(--accent-text)] uppercase">
                {siteConfig.name}
              </p>
              <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
                Daftar Akun Baru
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Pendaftaran ini membuat akun anggota umum Rumah Buni.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#d94d38] bg-[#d94d38]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="reg-name"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Nama lengkap
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                autoComplete="name"
                placeholder="Nama lengkap Anda"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                placeholder="email@contoh.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Nomor telepon
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="08xxxxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-member-type"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  Jenis anggota
                </label>
                <select
                  id="reg-member-type"
                  value={memberType}
                  onChange={(e) =>
                    setMemberType(e.target.value as "umum" | "pelajar" | "mahasiswa")
                  }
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
                htmlFor="reg-address"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Alamat
              </label>
              <textarea
                id="reg-address"
                rows={2}
                maxLength={300}
                placeholder="Contoh: Meulaboh, Aceh Barat"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Kata sandi (minimal 6 karakter)
              </label>
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
              />
            </div>

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Ulangi kata sandi
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="Ulangi kata sandi"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
              />
              <label
                htmlFor="reg-show-password"
                className="mt-2.5 inline-flex min-h-[36px] items-center gap-2 text-sm text-[var(--text-muted)]"
              >
                <input
                  id="reg-show-password"
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                <span>Lihat sandi</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loading ? "Mendaftarkan..." : "Daftar Sekarang"}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-sm">
            <span className="text-[var(--text-muted)]">
              Sudah punya akun?{" "}
              <Link
                href="/login"
                className="font-bold text-[var(--accent-text)] hover:underline"
              >
                Masuk
              </Link>
            </span>
            <Link
              href="/"
              className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
