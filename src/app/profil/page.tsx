import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { getVerifiedSessionUser, isAdminRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getVerifiedSessionUser();
  if (!user) {
    redirect("/login?next=/profil");
  }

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
            Profil Akun
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
            {user.name}
          </h1>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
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
                Peran (Role)
              </dt>
              <dd className="mt-1 text-sm font-bold text-[var(--accent-text)] uppercase">
                {user.roleName}
              </dd>
            </div>
          </dl>

          {isAdminRole(user.roleName) && (
            <div className="mt-5">
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
              >
                Buka Dashboard Admin
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
