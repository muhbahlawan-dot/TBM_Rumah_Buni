import Link from "next/link";
import { redirect } from "next/navigation";
import { MemberCardView } from "@/components/library/MemberCardView";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { getVerifiedSessionUser } from "@/lib/auth";
import { ensureMemberProfile } from "@/lib/library/queries";

export const dynamic = "force-dynamic";

export default async function MemberCardPage() {
  const user = await getVerifiedSessionUser();
  if (!user) {
    redirect("/login?next=/anggota/kartu");
  }

  const { profile, card } = await ensureMemberProfile(user.userId);

  return (
    <main className="hero-atmosphere min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="print-hide flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href="/profil"
              className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              Kembali ke Profil
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Beranda
            </Link>
          </div>
          <ThemeSwitch />
        </div>

        <section className="space-y-2 text-center print-hide">
          <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
            Identitas Anggota
          </p>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Kartu Anggota Digital
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Tunjukkan QR Code atau barcode ini ke petugas perpustakaan saat mengambil atau mengembalikan buku.
          </p>
        </section>

        {card ? (
          <MemberCardView
            name={user.name}
            memberNumber={profile.member_number}
            memberType={profile.member_type}
            membershipStatus={profile.membership_status}
            cardCode={card.card_code}
            issuedAt={card.issued_at}
          />
        ) : (
          <div className="surface-card rounded-2xl p-6 text-center text-sm text-[var(--text-muted)]">
            Kartu anggota belum tersedia. Hubungi petugas perpustakaan.
          </div>
        )}
      </div>
    </main>
  );
}
