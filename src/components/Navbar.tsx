"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { CloseIcon, MenuIcon } from "./Icons";
import { LogoutButton } from "./LogoutButton";

interface NavbarProps {
  sessionUser?: {
    name: string;
    email?: string;
    roleName: string;
    avatarUrl?: string;
  } | null;
}

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : "U";
}

export function Navbar({ sessionUser = null }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileHovered, setProfileHovered] = useState(false);
  const [profilePinned, setProfilePinned] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const isAdmin = sessionUser?.roleName?.toLowerCase() === "admin";
  const profileOpen = profilePinned || profileHovered;

  function closeProfile() {
    setProfilePinned(false);
    setProfileHovered(false);
  }

  useEffect(() => {
    if (!menuOpen && !profileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (profileOpen) closeProfile();
        if (menuOpen) {
          setMenuOpen(false);
          toggleRef.current?.focus();
        }
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        profileOpen &&
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        closeProfile();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen, profileOpen]);

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="mx-auto max-w-6xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--nav-bg)] px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <a
            href="#konten-utama"
            className="flex min-h-[44px] items-center gap-3 rounded-xl pr-2 focus-visible:outline-offset-2"
          >
            <Image
              src={siteConfig.logoPath}
              alt={`Logo ${siteConfig.fullName}`}
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl border border-[var(--border-subtle)] object-cover"
            />
            <span className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-[var(--text-primary)] sm:text-lg">
                Rumah <span className="text-[var(--accent-text)]">Buni</span>
              </span>
              <span className="hidden text-xs font-medium text-[var(--text-muted)] sm:block">
                {siteConfig.field}
              </span>
            </span>
          </a>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
            {siteConfig.navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[44px] items-center rounded-xl px-3.5 py-2 text-sm font-semibold text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {sessionUser ? (
              <div
                ref={profileRef}
                className="relative"
                onMouseEnter={() => setProfileHovered(true)}
                onMouseLeave={() => setProfileHovered(false)}
              >
                <button
                  type="button"
                  onClick={() => {
                    setProfilePinned((prev) => {
                      const next = !prev;
                      if (!next) setProfileHovered(false);
                      return next;
                    });
                  }}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  aria-label={`Menu akun ${sessionUser.name}`}
                  className={`inline-flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 bg-[var(--accent)] text-sm font-extrabold text-[var(--text-on-accent)] transition-colors hover:border-[var(--accent)] ${
                    profilePinned ? "border-[var(--accent)]" : "border-[var(--border-interactive)]"
                  }`}
                >
                  {sessionUser.avatarUrl ? (
                    <img
                      src={sessionUser.avatarUrl}
                      alt={sessionUser.name}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span>{getInitial(sessionUser.name)}</span>
                  )}
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full pt-2">
                    <div
                      role="menu"
                      className="animate-pop w-60 origin-top-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-xl"
                    >
                      <div className="border-b border-[var(--border-subtle)] px-2 pb-2.5">
                        <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                          {sessionUser.name}
                        </p>
                        {sessionUser.email && (
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {sessionUser.email}
                          </p>
                        )}
                      </div>

                      <div className="mt-2 space-y-1.5">
                        {isAdmin && (
                          <Link
                            role="menuitem"
                            href="/dashboard"
                            onClick={closeProfile}
                            className="flex min-h-[42px] w-full items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                          >
                            Dashboard
                          </Link>
                        )}
                        <Link
                          role="menuitem"
                          href="/anggota"
                          onClick={closeProfile}
                          className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                        >
                          Area Anggota
                        </Link>
                        <Link
                          role="menuitem"
                          href="/anggota/kartu"
                          onClick={closeProfile}
                          className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                        >
                          Kartu Anggota
                        </Link>
                        <Link
                          role="menuitem"
                          href="/profil"
                          onClick={closeProfile}
                          className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                        >
                          Profil
                        </Link>
                        <LogoutButton className="w-full" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden min-h-[44px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] sm:inline-flex"
              >
                Masuk
              </Link>
            )}

            <button
              ref={toggleRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-panel"
              aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] lg:hidden"
            >
              {menuOpen ? (
                <CloseIcon className="h-5 w-5" />
              ) : (
                <MenuIcon className="h-5 w-5" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-nav-panel"
            aria-label="Navigasi seluler"
            className="animate-reveal mt-3 border-t border-[var(--border-subtle)] pt-3 lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {siteConfig.navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-base font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}

              {!sessionUser && (
                <li className="mt-2 border-t border-[var(--border-subtle)] pt-2">
                  <div className="flex gap-2">
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--text-on-accent)]"
                    >
                      Masuk
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)]"
                    >
                      Daftar
                    </Link>
                  </div>
                </li>
              )}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
