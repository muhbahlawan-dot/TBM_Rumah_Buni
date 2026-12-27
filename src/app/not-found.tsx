import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="surface-card max-w-md rounded-[20px] p-8 text-center">
        <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
          Halaman Tidak Ditemukan
        </p>
        <h1 className="mt-2 text-4xl font-extrabold text-[var(--text-primary)]">
          404
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
          Halaman yang kamu tuju tidak tersedia atau sudah dipindahkan.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
