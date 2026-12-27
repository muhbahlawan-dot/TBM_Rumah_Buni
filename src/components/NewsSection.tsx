"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { NewsPost } from "@/config/site";
import { CloseIcon } from "./Icons";

interface NewsSectionProps {
  posts: NewsPost[];
  source: "spreadsheet" | "sample";
}

export function NewsSection({ posts, source }: NewsSectionProps) {
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!selectedPost) return;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedPost(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPost]);

  function closeModal() {
    setSelectedPost(null);
    triggerRef.current?.focus();
  }

  return (
    <section id="berita" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div data-aos="fade-up" className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-[var(--accent-text)] uppercase">
              Kegiatan &amp; Berita
            </p>
            <h2 className="mt-2 text-[clamp(1.6rem,3.2vw,2.35rem)] leading-tight font-extrabold text-[var(--text-primary)]">
              Catatan kegiatan literasi Rumah Buni.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
            {source === "spreadsheet"
              ? "Artikel terbaru yang diterbitkan langsung oleh pengelola Rumah Buni."
              : "Menampilkan contoh artikel awal karena koneksi database belum dihubungkan."}
          </p>
        </div>

        {posts.length === 0 ? (
          <div className="surface-card mt-8 rounded-[20px] p-8 text-center">
            <p className="text-base font-semibold text-[var(--text-primary)]">
              Belum ada berita yang diterbitkan saat ini.
            </p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Admin dapat menambahkan dan menerbitkan artikel melalui Dashboard Berita.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <article
                key={post.id}
                className="surface-card flex flex-col overflow-hidden rounded-[20px] transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="overflow-hidden border-b border-[var(--border-subtle)] bg-[#041207]">
                  <Image
                    src={post.thumbnailPath}
                    alt={post.thumbnailAlt}
                    width={800}
                    height={500}
                    loading="lazy"
                    className="aspect-[16/10] h-auto w-full object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span className="text-[var(--accent-text)]">{post.category}</span>
                      <span className="text-[var(--text-muted)]">{post.publishedAt}</span>
                    </div>

                    <h3 className="mt-2.5 text-lg leading-snug font-bold text-[var(--text-primary)]">
                      {post.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={(event) => {
                        triggerRef.current = event.currentTarget;
                        setSelectedPost(post);
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-4 py-2 text-sm font-semibold text-[var(--accent-text)] transition-colors hover:border-[var(--accent)]"
                    >
                      Baca ringkasan
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-modal-title"
          className="animate-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="animate-pop surface-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[20px] p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[var(--accent-text)]">
                  {selectedPost.category} · {selectedPost.publishedAt}
                </p>
                <h3
                  id="news-modal-title"
                  className="mt-1.5 text-xl leading-snug font-extrabold text-[var(--text-primary)] sm:text-2xl"
                >
                  {selectedPost.title}
                </h3>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeModal}
                aria-label="Tutup pratinjau artikel"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-inset)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#041207]">
              <Image
                src={selectedPost.thumbnailPath}
                alt={selectedPost.thumbnailAlt}
                width={800}
                height={500}
                className="aspect-[16/10] h-auto w-full object-cover"
              />
            </div>

            <div className="mt-5 space-y-3 text-base leading-relaxed whitespace-pre-line text-[var(--text-primary)]">
              {selectedPost.content}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[44px] rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
