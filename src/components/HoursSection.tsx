"use client";

import { useSyncExternalStore } from "react";
import { siteConfig } from "@/config/site";
import {
  getClientMinuteBucket,
  getJakartaOpenStatus,
  getServerMinuteBucket,
  subscribeMinute,
} from "@/lib/schedule";

export function HoursSection() {
  const minuteBucket = useSyncExternalStore(
    subscribeMinute,
    getClientMinuteBucket,
    getServerMinuteBucket
  );
  const todayIndex =
    minuteBucket === null
      ? null
      : getJakartaOpenStatus(new Date(minuteBucket * 60_000)).dayIndex;

  return (
    <section id="jam-buka" className="border-y border-[var(--border-subtle)] py-14 sm:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
            Jam Operasional
          </p>
          <h2 className="mt-2 text-[clamp(1.6rem,3.2vw,2.35rem)] leading-tight font-extrabold text-[var(--text-primary)]">
            Jadwal kunjungan ruang baca.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-muted)]">
            Rumah Buni terbuka setiap hari sesuai jadwal layanan. Untuk kunjungan rombongan sekolah atau kegiatan komunitas, silakan hubungi kami terlebih dahulu lewat WhatsApp.
          </p>
        </div>

        <div data-aos="fade-up" className="surface-card rounded-[20px] p-4 sm:p-6">
          <ul className="divide-y divide-[var(--border-subtle)]">
            {siteConfig.operatingHours.map((slot) => {
              const isToday =
                todayIndex !== null && slot.days.some((d) => d === todayIndex);

              return (
                <li
                  key={slot.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-4 ${
                    isToday ? "bg-[var(--bg-elevated)]" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-bold sm:text-base ${
                        isToday
                          ? "text-[var(--accent-text)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {slot.label}
                    </span>
                    {isToday && (
                      <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-bold text-[var(--text-on-accent)]">
                        Hari ini
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-sm font-semibold sm:text-base ${
                      isToday
                        ? "text-[var(--text-primary)]"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    {slot.hoursLabel}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
