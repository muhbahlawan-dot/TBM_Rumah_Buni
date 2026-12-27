import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { getVerifiedSessionUser } from "@/lib/auth";
import { ensureMemberProfile } from "@/lib/library/queries";

export const dynamic = "force-dynamic";

export default async function MemberHomePage() {
  const user = await getVerifiedSessionUser();
  if (!user) {
    redirect("/login?next=/anggota");
  }

  const { profile } = await ensureMemberProfile(user.userId);

  return (
    <main className="hero-atmosphere min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            Beranda Utama
          </Link>
          <div className="flex items-center gap-2">
            <ThemeSwitch />
            <LogoutButton />
          </div>
        </div>

        <section className="surface-card rounded-[22px] p-6 sm:p-8">
          <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
            Area Anggota
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Halo, {user.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Nomor Anggota:{" "}
            <span className="font-mono font-bold text-[var(--accent-text)]">
              {profile.member_number}
            </span>{" "}
            · Status: <span className="uppercase">{profile.membership_status}</span>
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Link
              href="/katalog"
              className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 transition-colors hover:border-[var(--accent)]"
            >
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Katalog Buku
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Cari buku dan ajukan peminjaman online.
              </p>
            </Link>

            <Link
              href="/anggota/peminjaman"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 transition-colors hover:border-[var(--accent)]"
            >
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Status &amp; Riwayat Peminjaman
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Pantau pengajuan, batas pengambilan, dan buku yang sedang dipinjam.
              </p>
            </Link>

            <Link
              href="/anggota/kartu"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 transition-colors hover:border-[var(--accent)]"
            >
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Kartu Anggota Digital
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Tampilkan QR Code &amp; barcode untuk dipindai petugas.
              </p>
            </Link>

            <Link
              href="/profil"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 transition-colors hover:border-[var(--accent)]"
            >
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Profil Anggota
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Perbarui nama, telepon, alamat, dan jenis anggota.
              </p>
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
