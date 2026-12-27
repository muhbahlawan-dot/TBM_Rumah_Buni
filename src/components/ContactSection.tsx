import { siteConfig } from "@/config/site";
import {
  CameraSquareIcon,
  ChatIcon,
  ChevronIcon,
  MailIcon,
  MapPinIcon,
} from "./Icons";

export function ContactSection() {
  return (
    <section id="kontak" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div data-aos="fade-up" className="surface-card rounded-[20px] p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
            <div className="flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
                  Kontak &amp; Lokasi
                </p>
                <h2 className="mt-2 text-[clamp(1.6rem,3.2vw,2.35rem)] leading-tight font-extrabold text-[var(--text-primary)]">
                  Kunjungi atau hubungi Rumah Buni.
                </h2>

                <div className="mt-4 flex items-start gap-3 text-sm leading-relaxed text-[var(--text-primary)] sm:text-base">
                  <MapPinIcon className="mt-1 h-5 w-5 shrink-0 text-red-500" />
                  <span>{siteConfig.location.address}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                  Pilih kanal komunikasi di bawah untuk bertanya seputar peminjaman buku, jadwal kegiatan anak, maupun kolaborasi donasi bacaan.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href={siteConfig.contact.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[60px] items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-3 transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#25D366]/35 bg-[#25D366]/15 text-[#25D366]">
                      <ChatIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        WhatsApp Pengelola
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        {siteConfig.contact.whatsappNumberDisplay}
                      </span>
                    </div>
                  </div>
                  <ChevronIcon className="h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                </a>

                <a
                  href={siteConfig.contact.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[60px] items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-3 transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white">
                      <CameraSquareIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        Instagram
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        {siteConfig.contact.instagramHandle}
                      </span>
                    </div>
                  </div>
                  <ChevronIcon className="h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                </a>

                <a
                  href={siteConfig.contact.emailUrl}
                  className="flex min-h-[60px] items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-3 transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/35 bg-blue-500/15 text-blue-500">
                      <MailIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        Email
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        {siteConfig.contact.email}
                      </span>
                    </div>
                  </div>
                  <ChevronIcon className="h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
                <iframe
                  title={`Peta Lokasi ${siteConfig.fullName}`}
                  src={siteConfig.location.mapsEmbedUrl}
                  width={600}
                  height={420}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="aspect-[4/3] h-auto w-full border-0"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[var(--text-muted)]">
                  Titik peta resmi Rumah Buni, Kabupaten Aceh Barat
                </span>
                <a
                  href={siteConfig.location.mapsShortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-bold text-[var(--accent-text)] transition-colors hover:border-[var(--accent)]"
                >
                  <MapPinIcon className="h-4 w-4 text-red-500" />
                  <span>Buka di Google Maps</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
