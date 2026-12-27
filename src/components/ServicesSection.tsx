"use client";

import { useState } from "react";
import type { ServiceCategory, ServiceItem } from "@/config/site";
import {
  BookOpenIcon,
  ChevronIcon,
  CommunityIcon,
  CompassIcon,
  ShareBookIcon,
  StoryIcon,
} from "./Icons";

const filterOptions: { id: ServiceCategory; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "baca", label: "Baca & Pinjam" },
  { id: "anak", label: "Anak & Remaja" },
  { id: "komunitas", label: "Komunitas" },
];

function renderServiceIcon(icon: ServiceItem["icon"]) {
  const className = "h-6 w-6 text-[var(--accent-text)]";
  switch (icon) {
    case "book":
      return <BookOpenIcon className={className} />;
    case "spark":
      return <StoryIcon className={className} />;
    case "community":
      return <CommunityIcon className={className} />;
    case "guide":
      return <CompassIcon className={className} />;
    case "share":
      return <ShareBookIcon className={className} />;
  }
}

export function ServicesSection({ services }: { services: ServiceItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>("semua");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const visibleServices = services.filter(
    (service) => selectedCategory === "semua" || service.category === selectedCategory
  );

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section id="layanan" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div data-aos="fade-up" className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
              Layanan Literasi
            </p>
            <h2 className="mt-2 text-[clamp(1.6rem,3.2vw,2.35rem)] leading-tight font-extrabold text-[var(--text-primary)]">
              Ruang belajar dan kegiatan untuk warga.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
            Saring berdasarkan kategori di bawah, lalu pilih layanan untuk membaca ketentuan dan cara mengaksesnya.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter kategori layanan"
          className="mt-7 flex flex-wrap gap-2"
        >
          {filterOptions.map((option) => {
            const active = selectedCategory === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(option.id)}
                className={`min-h-[44px] rounded-full border px-5 py-2 text-sm font-bold transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--text-on-accent)]"
                    : "border-[var(--border-interactive)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div key={selectedCategory} className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleServices.length === 0 ? (
            <p className="col-span-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-sm text-[var(--text-muted)]">
              Belum ada layanan pada kategori ini.
            </p>
          ) : (
            visibleServices.map((service, index) => {
            const isOpen = !!expandedIds[service.id];
            const isFeatured = service.featured && selectedCategory === "semua";

            return (
              <article
                key={service.id}
                style={{ animationDelay: `${index * 45}ms` }}
                className={`animate-reveal surface-card flex flex-col justify-between rounded-[20px] p-6 transition-colors hover:border-[var(--border-strong)] ${
                  isFeatured ? "md:col-span-2 lg:col-span-2 !bg-[var(--bg-featured)]" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
                      {renderServiceIcon(service.icon)}
                    </div>
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      {service.categoryLabel}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                    {service.summary}
                  </p>

                  <div
                    id={`service-detail-${service.id}`}
                    aria-hidden={!isOpen}
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen
                        ? "mt-4 grid-rows-[1fr] opacity-100"
                        : "mt-0 grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] p-4 text-sm leading-relaxed text-[var(--text-primary)]">
                        {service.detail}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`service-detail-${service.id}`}
                    onClick={() => toggleExpanded(service.id)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-semibold text-[var(--accent-text)] transition-colors hover:border-[var(--accent)]"
                  >
                    <span>{isOpen ? "Tutup detail" : "Lihat info layanan"}</span>
                    <ChevronIcon
                      className={`h-4 w-4 transition-transform ${
                        isOpen ? "rotate-90" : ""
                      }`}
                    />
                  </button>
                </div>
              </article>
            );
          })
          )}
        </div>
      </div>
    </section>
  );
}
