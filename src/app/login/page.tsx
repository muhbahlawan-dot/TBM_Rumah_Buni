"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { siteConfig } from "@/config/site";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await response.json()) as {
        error?: string;
        user?: { roleName: string };
      };

      if (!response.ok) {
        setError(data.error || "Login gagal. Periksa kembali email dan kata sandi.");
        return;
      }

      const roleName = data.user?.roleName?.toLowerCase() || "user";
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : null;

      if (roleName === "admin") {
        router.push(safeNext || "/dashboard");
      } else {
        router.push(safeNext && !safeNext.startsWith("/dashboard") ? safeNext : "/");
      }
      router.refresh();
    } catch {
      setError("Koneksi gagal. Pastikan server berjalan dan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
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
            Masuk Akun
          </h1>
        </div>
      </div>

      <p className="mt-3 text-sm text-[var(--text-muted)]">
        Masuk menggunakan akun yang terdaftar untuk mengakses profil atau dashboard pengelola.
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
            htmlFor="login-email"
            className="block text-sm font-semibold text-[var(--text-primary)]"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            placeholder="email@contoh.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-semibold text-[var(--text-primary)]"
          >
            Kata sandi
          </label>
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70"
          />
          <label
            htmlFor="login-show-password"
            className="mt-2.5 inline-flex min-h-[36px] items-center gap-2 text-sm text-[var(--text-muted)]"
          >
            <input
              id="login-show-password"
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
          {loading ? "Memproses..." : "Masuk"}
        </button>
      </form>

      <div className="mt-6 flex flex-col items-center gap-2 border-t border-[var(--border-subtle)] pt-4 text-center text-sm">
        <span className="text-[var(--text-muted)]">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-bold text-[var(--accent-text)] hover:underline"
          >
            Daftar di sini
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
  );
}

export default function LoginPage() {
  return (
    <main className="hero-atmosphere flex min-h-screen flex-col px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-md justify-end">
        <ThemeSwitch />
      </div>
      <div className="flex flex-1 items-center justify-center py-8">
        <Suspense
          fallback={
            <div className="surface-card w-full max-w-md rounded-[20px] p-8 text-sm text-[var(--text-muted)]">
              Memuat halaman login...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
