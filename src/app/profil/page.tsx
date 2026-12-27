import Link from "next/link";
import { redirect } from "next/navigation";
import { MemberProfileForm } from "@/components/library/MemberProfileForm";
import { LogoutButton } from "@/components/LogoutButton";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { getVerifiedSessionUser, isAdminRole } from "@/lib/auth";
import { ensureMemberProfile } from "@/lib/library/queries";

export const dynamic = "force-dynamic";

function formatDateId(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default async function ProfilePage() {
  const user = await getVerifiedSessionUser();
  if (!user) {
    redirect("/login?next=/profil");
  }

  const { profile } = await ensureMemberProfile(user.userId);

  return (
    <main className="hero-atmosphere min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            Kembali ke Beranda
          </Link>
          <div className="flex items-center gap-2">
            <ThemeSwitch />
            <LogoutButton />
          </div>
        </div>

        <section className="surface-card rounded-[20px] p-6 sm:p-8">
          <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
            Profil Anggota Perpustakaan
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
            {user.name}
          </h1>

          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5">
              <dt className="text-xs font-semibold text-[var(--text-muted)]">
                Nomor Anggota
              </dt>
              <dd className="mt-1 font-mono text-base font-extrabold tracking-wide text-[var(--accent-text)]">
                {profile.member_number}
              </dd>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              <dt className="text-xs font-semibold text-[var(--text-muted)]">
                Status Keanggotaan
              </dt>
              <dd className="mt-1 text-sm font-bold text-[var(--text-primary)] uppercase">
                {profile.membership_status}
              </dd>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              <dt className="text-xs font-semibold text-[var(--text-muted)]">
                Email
              </dt>
              <dd className="mt-1 break-all text-sm font-bold text-[var(--text-primary)]">
                {user.email}
              </dd>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              <dt className="text-xs font-semibold text-[var(--text-muted)]">
                Peran &amp; Terdaftar
              </dt>
              <dd className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                <span className="uppercase text-[var(--accent-text)]">
                  {user.roleName}
                </span>
                <span className="mx-1.5 text-[var(--text-muted)]">&middot;</span>
                <span className="font-semibold text-[var(--text-muted)]">
                  {formatDateId(profile.registered_at)}
                </span>
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/anggota/kartu"
              className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
            >
              Lihat Kartu Anggota Digital
            </Link>
            {isAdminRole(user.roleName) && (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                Buka Dashboard Admin
              </Link>
            )}
          </div>

          <MemberProfileForm
            initialName={user.name}
            initialPhone={profile.phone}
            initialAddress={profile.address}
            initialMemberType={profile.member_type}
          />
        </section>
      </div>
    </main>
  );
}
