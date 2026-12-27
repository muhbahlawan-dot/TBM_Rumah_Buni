"use client";

import { setTheme, useTheme } from "./ThemeSwitch";

export function ThemeSection() {
  const theme = useTheme();
  const isLight = theme === "light";

  function handleToggle() {
    setTheme(isLight ? "dark" : "light");
  }

  return (
    <section
      id="tema"
      aria-label="Pengaturan tema tampilan"
      className="border-t border-[var(--border-subtle)] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div
          data-aos="fade-up"
          className="surface-card flex flex-col items-center justify-between gap-8 rounded-[20px] p-6 text-center sm:flex-row sm:p-10 sm:text-left"
        >
          <div className="max-w-lg">
            <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
              Suasana Ruang Baca
            </p>
            <h2 className="mt-2 text-[clamp(1.4rem,2.8vw,2rem)] leading-tight font-extrabold text-[var(--text-primary)]">
              {isLight ? "Lampu sedang menyala (Mode Terang)." : "Lampu sedang redup (Mode Gelap)."}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              Tekan saklar lampu di samping untuk mengganti tampilan halaman antara mode terang dan mode gelap.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isLight}
            aria-label={
              isLight
                ? "Saklar lampu menyala (mode terang). Tekan untuk beralih ke mode gelap."
                : "Saklar lampu mati (mode gelap). Tekan untuk beralih ke mode terang."
            }
            onClick={handleToggle}
            className="group relative flex h-36 w-28 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-[var(--border-interactive)] bg-[var(--bg-elevated)] shadow-lg transition-all hover:border-[var(--accent)]"
          >
            {/* Baut atas & bawah ala pelat saklar dinding */}
            <span
              aria-hidden="true"
              className="absolute top-2.5 h-2 w-2 rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)]"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-2.5 h-2 w-2 rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)]"
            />

            {/* Bingkai tombol rocker */}
            <span
              aria-hidden="true"
              className="relative flex h-20 w-12 items-center justify-center overflow-hidden rounded-lg border-2 border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1 shadow-inner"
            >
              {/* Rocker switch */}
              <span
                className={`flex h-full w-full flex-col items-center justify-between rounded-md py-1.5 transition-all duration-200 ${
                  isLight
                    ? "bg-gradient-to-b from-amber-200 via-white to-slate-200 shadow-[0_6px_10px_rgba(0,0,0,0.22),inset_0_2px_0_rgba(255,255,255,0.9)]"
                    : "bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 shadow-[0_-6px_10px_rgba(0,0,0,0.45),inset_0_-2px_0_rgba(255,255,255,0.12)]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                    isLight
                      ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.9)]"
                      : "bg-slate-600"
                  }`}
                />
                <span
                  className={`text-[10px] font-extrabold tracking-wider ${
                    isLight ? "text-slate-800" : "text-slate-300"
                  }`}
                >
                  {isLight ? "ON" : "OFF"}
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
