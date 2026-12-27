"use client";

import { useSyncExternalStore } from "react";

export type ThemeMode = "dark" | "light";

const STORAGE_KEY = "rumah-buni-theme";
const THEME_EVENT = "rumah-buni-theme-change";

function subscribeTheme(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(THEME_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(THEME_EVENT, onStoreChange);
  };
}

function getClientTheme(): ThemeMode {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

function getServerTheme(): ThemeMode {
  return "dark";
}

export function setTheme(next: ThemeMode) {
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Abaikan jika penyimpanan lokal dinonaktifkan browser
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function useTheme(): ThemeMode {
  return useSyncExternalStore(subscribeTheme, getClientTheme, getServerTheme);
}

export function ThemeSwitch() {
  const theme = useTheme();
  const isLight = theme === "light";

  function handleToggle() {
    setTheme(isLight ? "dark" : "light");
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={
        isLight
          ? "Mode terang aktif, ketuk untuk beralih ke mode gelap"
          : "Mode gelap aktif, ketuk untuk beralih ke mode terang"
      }
      onClick={handleToggle}
      className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
    >
      <span className="hidden sm:inline">
        {isLight ? "Terang" : "Gelap"}
      </span>
      <span
        aria-hidden="true"
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-[var(--border-interactive)] bg-[var(--switch-track)] p-0.5 transition-colors"
      >
        <span
          className={`inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--switch-thumb)] text-[var(--text-on-accent)] transition-transform ${
            isLight ? "translate-x-5" : "translate-x-0"
          }`}
        >
          {isLight ? (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-3 w-3 text-[#ffffff]">
              <circle cx="8" cy="8" r="3" />
              <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M12.6 3.4l-1 1M4.4 11.6l-1 1" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-3 w-3 text-[#031205]">
              <path d="M13 9.8A5.2 5.2 0 0 1 6.2 3a5.2 5.2 0 1 0 6.8 6.8Z" />
            </svg>
          )}
        </span>
      </span>
    </button>
  );
}
