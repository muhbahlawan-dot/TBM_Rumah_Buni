import Image from "next/image";
import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-footer)] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <Image
              src={siteConfig.logoPath}
              alt={`Logo ${siteConfig.fullName}`}
              width={44}
              height={44}
              loading="lazy"
              className="h-11 w-11 rounded-xl border border-[var(--border-subtle)] object-cover"
            />
            <div>
              <p className="text-base font-extrabold text-[var(--text-primary)]">
                {siteConfig.fullName}
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                {siteConfig.about.quote}
              </p>
            </div>
          </div>

          <nav aria-label="Navigasi footer" className="flex flex-wrap gap-x-5 gap-y-2">
            {siteConfig.navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--accent-text)]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)] sm:flex sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {siteConfig.fullName}. Didirikan sejak{" "}
            {siteConfig.foundedYear} oleh {siteConfig.founder}.
          </p>
          <p className="mt-1 sm:mt-0">Aceh Barat, Indonesia</p>
        </div>
      </div>
    </footer>
  );
}
