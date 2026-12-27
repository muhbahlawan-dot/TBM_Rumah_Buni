"use client";

import JsBarcode from "jsbarcode";
import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { formatMemberTypeLabel } from "@/lib/library/barcode";
import type { MembershipStatus, MemberType } from "@/lib/library/types";

interface MemberCardViewProps {
  name: string;
  memberNumber: string;
  memberType: MemberType;
  membershipStatus: MembershipStatus;
  cardCode: string;
  issuedAt: string;
}

function formatDateId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function MemberCardView({
  name,
  memberNumber,
  memberType,
  membershipStatus,
  cardCode,
  issuedAt,
}: MemberCardViewProps) {
  const barcodeRef = useRef<SVGSVGElement>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    QRCode.toDataURL(cardCode, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#031205", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setError("Gagal membuat QR Code anggota.");
      });

    if (barcodeRef.current) {
      try {
        JsBarcode(barcodeRef.current, cardCode, {
          format: "CODE128",
          lineColor: "#031205",
          background: "#ffffff",
          width: 2,
          height: 52,
          displayValue: false,
          margin: 6,
        });
      } catch {
        queueMicrotask(() => {
          if (active) setError("Gagal membuat barcode CODE128 anggota.");
        });
      }
    }

    return () => {
      active = false;
    };
  }, [cardCode]);

  function handleDownloadQr() {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `qr-${memberNumber}.png`;
    link.click();
  }

  const isActive = membershipStatus === "aktif";

  return (
    <div className="space-y-5">
      {error && (
        <div
          role="alert"
          className="print-hide rounded-xl border border-[#d94d38] bg-[#d94d38]/12 px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          {error}
        </div>
      )}

      {/* Printable digital member card */}
      <article className="print-card mx-auto w-full max-w-[440px] overflow-hidden rounded-[22px] border border-[var(--border-strong)] bg-white text-[#031205] shadow-xl">
        <div className="flex items-center justify-between gap-3 bg-[#071a0b] px-5 py-4 text-[#f3f8f0]">
          <div className="flex items-center gap-3">
            <Image
              src={siteConfig.logoPath}
              alt={`Logo ${siteConfig.fullName}`}
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl border border-[#28592d] object-cover"
            />
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#62f03c] uppercase">
                Kartu Anggota Perpustakaan
              </p>
              <p className="text-sm font-extrabold leading-tight">
                {siteConfig.fullName}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase ${
              isActive
                ? "bg-[#62f03c] text-[#031205]"
                : "bg-red-500 text-white"
            }`}
          >
            {membershipStatus}
          </span>
        </div>

        <div className="grid grid-cols-[1fr_auto] items-center gap-4 p-5">
          <div className="min-w-0 space-y-2.5">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Nama Anggota
              </p>
              <p className="truncate text-lg font-extrabold text-[#031205]">
                {name}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Nomor Anggota
              </p>
              <p className="font-mono text-base font-extrabold tracking-wider text-[#1a5210]">
                {memberNumber}
              </p>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                  Jenis
                </p>
                <p className="text-xs font-bold text-[#031205]">
                  {formatMemberTypeLabel(memberType)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                  Diterbitkan
                </p>
                <p className="text-xs font-bold text-[#031205]">
                  {formatDateId(issuedAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code anggota ${memberNumber}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-[10px] text-slate-400">Memuat QR...</span>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-center">
          <svg
            ref={barcodeRef}
            aria-label={`Barcode anggota ${cardCode}`}
            className="mx-auto max-w-full"
          />
          <p className="mt-1 font-mono text-[11px] font-bold tracking-[0.2em] text-slate-700">
            {cardCode}
          </p>
        </div>
      </article>

      <div className="print-hide flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          Cetak Kartu Anggota
        </button>
        <button
          type="button"
          onClick={handleDownloadQr}
          disabled={!qrDataUrl}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] disabled:opacity-60"
        >
          Unduh QR Code
        </button>
      </div>
    </div>
  );
}
