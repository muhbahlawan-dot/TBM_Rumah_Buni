import { CatalogBrowser } from "@/components/library/CatalogBrowser";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getVerifiedSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const sessionUser = await getVerifiedSessionUser();

  return (
    <>
      <Navbar
        sessionUser={
          sessionUser
            ? {
                name: sessionUser.name,
                email: sessionUser.email,
                roleName: sessionUser.roleName,
              }
            : null
        }
      />
      <main id="konten-utama" className="hero-atmosphere min-h-screen pt-28 pb-20 sm:pt-32">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
              Katalog Perpustakaan
            </p>
            <h1 className="mt-2 text-[clamp(1.8rem,3.6vw,2.6rem)] leading-tight font-extrabold text-[var(--text-primary)]">
              Jelajahi koleksi buku Rumah Buni.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              Cari judul favorit Anda, cek ketersediaan eksemplar, lalu ajukan peminjaman online untuk diambil langsung di perpustakaan.
            </p>
          </div>

          <CatalogBrowser />
        </div>
      </main>
      <Footer />
    </>
  );
}
