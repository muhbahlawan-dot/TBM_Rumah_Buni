"use client";

import Image from "next/image";
import { useState, type KeyboardEvent } from "react";
import { siteConfig } from "@/config/site";

type TabId = "visi" | "misi";

export function AboutSection() {
  const [activeTab, setActiveTab] = useState<TabId>("visi");

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: TabId) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const next: TabId = current === "visi" ? "misi" : "visi";
      setActiveTab(next);
      document.getElementById(`tab-${next}`)?.focus();
    }
  }

  return (
    <section id="tentang" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div data-aos="fade-up" className="surface-card relative overflow-hidden rounded-[20px] p-6 sm:p-10">
          <Image
            src={siteConfig.assets.aboutImage}
            alt=""
            width={1400}
            height={700}
            loading="lazy"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
          />

          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-12">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
                Tentang Rumah Buni
              </p>
              <h2 className="mt-2 text-[clamp(1.6rem,3.2vw,2.35rem)] leading-tight font-extrabold text-[var(--text-primary)]">
                {siteConfig.about.title}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--text-muted)]">
                {siteConfig.about.story}
              </p>

              <div className="mt-6">
                <div
                  role="tablist"
                  aria-label="Visi dan Misi Rumah Buni"
                  className="inline-flex gap-2 rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] p-1"
                >
                  <button
                    id="tab-visi"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "visi"}
                    aria-controls="panel-visi"
                    tabIndex={activeTab === "visi" ? 0 : -1}
                    onClick={() => setActiveTab("visi")}
                    onKeyDown={(e) => handleTabKeyDown(e, "visi")}
                    className={`min-h-[40px] rounded-full px-5 py-2 text-sm font-bold transition-colors ${
                      activeTab === "visi"
                        ? "bg-[var(--accent)] text-[var(--text-on-accent)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Visi
                  </button>
                  <button
                    id="tab-misi"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "misi"}
                    aria-controls="panel-misi"
                    tabIndex={activeTab === "misi" ? 0 : -1}
                    onClick={() => setActiveTab("misi")}
                    onKeyDown={(e) => handleTabKeyDown(e, "misi")}
                    className={`min-h-[40px] rounded-full px-5 py-2 text-sm font-bold transition-colors ${
                      activeTab === "misi"
                        ? "bg-[var(--accent)] text-[var(--text-on-accent)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Misi
                  </button>
                </div>

                <div
                  id="panel-visi"
                  role="tabpanel"
                  aria-labelledby="tab-visi"
                  hidden={activeTab !== "visi"}
                  className="animate-reveal mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5"
                >
                  <p className="text-base leading-relaxed text-[var(--text-primary)]">
                    {siteConfig.about.vision}
                  </p>
                </div>

                <div
                  id="panel-misi"
                  role="tabpanel"
                  aria-labelledby="tab-misi"
                  hidden={activeTab !== "misi"}
                  className="animate-reveal mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5"
                >
                  <ul className="space-y-2.5 text-base leading-relaxed text-[var(--text-primary)]">
                    {siteConfig.about.missions.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <aside className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-inset)] p-6 sm:p-7">
              <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
                Semangat Pendiri
              </p>
              <blockquote className="mt-3 text-xl leading-snug font-bold text-[var(--text-primary)] sm:text-2xl">
                &ldquo;{siteConfig.about.quote}&rdquo;
              </blockquote>
              <p className="mt-4 text-sm text-[var(--text-muted)]">
                {siteConfig.founder}, Pendiri {siteConfig.fullName}
              </p>
              <div className="mt-5 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-muted)]">
                Fokus utama: akses bacaan menyenangkan, pembinaan budaya literasi, dan penguatan jejaring warga.
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
