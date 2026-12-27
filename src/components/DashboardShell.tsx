"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { CloseIcon, MenuIcon } from "./Icons";
import { LogoutButton } from "./LogoutButton";
import { ThemeSwitch } from "./ThemeSwitch";

interface DashboardShellProps {
  user: {
    name: string;
    email: string;
    roleName: string;
  };
  children: ReactNode;
}

const navGroups = [
  {
    label: "Ringkasan",
    adminOnly: false,
    items: [{ href: "/dashboard", title: "Beranda Dashboard" }],
  },
  {
    label: "Perpustakaan",
    adminOnly: false,
    items: [
      { href: "/dashboard/perpustakaan", title: "Dashboard Perpustakaan" },
      { href: "/dashboard/buku", title: "Manajemen Buku" },
      { href: "/dashboard/kategori", title: "Kategori Buku" },
      { href: "/dashboard/eksemplar", title: "Eksemplar Buku" },
      { href: "/dashboard/barcode", title: "Barcode & Cetak Label" },
      { href: "/dashboard/anggota", title: "Data Anggota" },
      { href: "/dashboard/permintaan", title: "Permintaan Peminjaman" },
      { href: "/dashboard/peminjaman", title: "Transaksi Peminjaman" },
      { href: "/dashboard/pengembalian", title: "Pengembalian" },
      { href: "/dashboard/riwayat", title: "Riwayat Transaksi" },
      { href: "/dashboard/laporan", title: "Laporan" },
    ],
  },
  {
    label: "Konten & Pengguna",
    adminOnly: true,
    items: [
      { href: "/dashboard/news", title: "Berita & Kegiatan" },
      { href: "/dashboard/services", title: "Manajemen Layanan" },
      { href: "/dashboard/users", title: "Manajemen User" },
    ],
  },
];

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isAdmin = user.roleName.trim().toLowerCase() === "admin";
  const visibleGroups = navGroups.filter((group) => !group.adminOnly || isAdmin);

  useEffect(() => {
    if (!drawerOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDrawerOpen(false);
        triggerRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  function renderNavLinks(onNavigate?: () => void) {
    return (
      <div className="space-y-6">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-xs font-bold tracking-[0.12em] text-[var(--text-muted)] uppercase">
              {group.label}
            </p>
            <ul className="mt-2 space-y-1">
              {group.items.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? "bg-[var(--accent)] font-bold text-[var(--text-on-accent)]"
                          : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <span>{item.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg-base)] text-[var(--text-primary)]">
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        {/* Sidebar Desktop */}
        <aside className="hidden w-72 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:flex lg:min-h-screen lg:flex-col lg:justify-between">
          <div>
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-[var(--bg-elevated)]"
            >
              <Image
                src={siteConfig.logoPath}
                alt={`Logo ${siteConfig.fullName}`}
                width={40}
                height={40}
                className="h-10 w-10 rounded-xl border border-[var(--border-subtle)] object-cover"
              />
              <div>
                <span className="block text-base font-extrabold text-[var(--text-primary)]">
                  Rumah <span className="text-[var(--accent-text)]">Buni</span>
                </span>
                <span className="block text-xs text-[var(--text-muted)]">
                  Panel Pengelola
                </span>
              </div>
            </Link>

            <nav aria-label="Menu dashboard" className="mt-8">
              {renderNavLinks()}
            </nav>
          </div>

          <div className="mt-8 space-y-3 border-t border-[var(--border-subtle)] pt-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
              <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                {user.name}
              </p>
              <p className="truncate text-xs text-[var(--text-muted)]">
                {user.email}
              </p>
            </div>
            <Link
              href="/"
              className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              Lihat Website Utama
            </Link>
            <LogoutButton className="w-full" />
          </div>
        </aside>

        {/* Konten Utama & Header Mobile */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--nav-bg)] px-4 py-3 backdrop-blur-md sm:px-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 lg:hidden">
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-expanded={drawerOpen}
                  aria-controls="dashboard-mobile-drawer"
                  aria-label="Buka menu dashboard"
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-bold text-[var(--text-primary)]"
                >
                  <MenuIcon className="h-5 w-5" />
                  <span>Menu</span>
                </button>
                <span className="truncate text-sm font-extrabold text-[var(--text-primary)]">
                  Dashboard
                </span>
              </div>

              <div className="hidden text-sm font-semibold text-[var(--text-muted)] lg:block">
                Masuk sebagai{" "}
                <span className="font-bold text-[var(--text-primary)]">
                  {user.name}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <ThemeSwitch />
                <div className="lg:hidden">
                  <LogoutButton />
                </div>
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>
        </div>
      </div>

      {/* Drawer Seluler */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi dashboard"
          id="dashboard-mobile-drawer"
          className="fixed inset-0 z-50 flex bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setDrawerOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <div className="flex h-full w-72 max-w-[85vw] flex-col justify-between overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-extrabold text-[var(--text-primary)]">
                  Menu Dashboard
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    triggerRef.current?.focus();
                  }}
                  aria-label="Tutup menu dashboard"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] text-[var(--text-primary)]"
                >
                  <CloseIcon className="h-5 w-5" />
                </button>
              </div>
              <nav aria-label="Menu seluler dashboard" className="mt-6">
                {renderNavLinks(() => setDrawerOpen(false))}
              </nav>
            </div>

            <div className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)]"
              >
                Lihat Website Utama
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
