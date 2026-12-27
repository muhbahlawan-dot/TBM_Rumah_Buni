"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";
import { siteConfig } from "@/config/site";
import { BookOpenIcon, ClockIcon } from "./Icons";
import {
  getClientMinuteBucket,
  getJakartaOpenStatus,
  getServerMinuteBucket,
  subscribeMinute,
} from "@/lib/schedule";

export function HeroSection() {
  const minuteBucket = useSyncExternalStore(
    subscribeMinute,
    getClientMinuteBucket,
    getServerMinuteBucket
  );
  const status =
    minuteBucket === null
      ? null
      : getJakartaOpenStatus(new Date(minuteBucket * 60_000));

  return (
    <section className="hero-atmosphere border-b border-[var(--border-subtle)] pt-28 pb-14 sm:pt-32 sm:pb-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
        <div data-aos="fade-up">
          <p className="mb-3 text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
            {siteConfig.tagline}
          </p>
          <h1 className="text-[clamp(2rem,4.6vw,3.6rem)] leading-[1.08] font-extrabold tracking-tight text-[var(--text-primary)]">
            {siteConfig.heroHeadline}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
            {siteConfig.heroDescription}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#layanan"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)]"
            >
              Lihat Layanan Literasi
            </a>
            <a
              href="#kontak"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-elevated)]"
            >
              Lihat Lokasi &amp; Kontak
            </a>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="mt-7 inline-flex min-h-[40px] items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-primary)]"
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                status === null
                  ? "bg-[var(--text-muted)]"
                  : status.isOpen
                    ? "bg-[var(--accent)]"
                    : "bg-[#d94d38]"
              }`}
            />
            <ClockIcon className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <span>
              {status === null ? "Memeriksa jam layanan WIB..." : status.message}
            </span>
          </div>
        </div>

        <div className="surface-card overflow-hidden rounded-[20px] p-4 sm:p-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#031005]">
            <Image
              src={siteConfig.assets.heroImage}
              alt="Ilustrasi ruang baca dan rak koleksi Taman Baca Masyarakat Rumah Buni"
              width={1200}
              height={800}
              priority
              fetchPriority="high"
              className="aspect-[3/2] h-auto w-full object-cover"
            />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-text)]">
                <BookOpenIcon className="h-4 w-4" />
                <span>Berdiri Sejak {siteConfig.foundedYear}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                Didirikan oleh {siteConfig.founder}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              <p className="text-xs font-semibold text-[var(--accent-text)]">
                Akses Terbuka
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                Gratis untuk pelajar &amp; warga
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
