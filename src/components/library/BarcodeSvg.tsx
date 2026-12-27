"use client";

import JsBarcode from "jsbarcode";
import { useEffect, useRef } from "react";
import { downloadSvgElementAsPng } from "@/lib/library/barcode";

interface BarcodeSvgProps {
  value: string;
  height?: number;
  width?: number;
  displayValue?: boolean;
  showDownload?: boolean;
  className?: string;
}

export function BarcodeSvg({
  value,
  height = 56,
  width = 2,
  displayValue = true,
  showDownload = false,
  className = "",
}: BarcodeSvgProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: "CODE128",
        lineColor: "#031205",
        background: "#ffffff",
        width,
        height,
        displayValue,
        fontSize: 13,
        fontOptions: "bold",
        margin: 8,
      });
    } catch {
      // Invalid barcode string ignored
    }
  }, [value, height, width, displayValue]);

  function handleDownload() {
    if (!svgRef.current) return;
    downloadSvgElementAsPng(svgRef.current, `barcode-${value}.png`, 3);
  }

  return (
    <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
      <svg
        ref={svgRef}
        aria-label={`Barcode CODE128 ${value}`}
        className="max-w-full rounded bg-white"
      />
      {showDownload && (
        <button
          type="button"
          onClick={handleDownload}
          className="print-hide inline-flex min-h-[34px] items-center rounded-full border border-[var(--border-interactive)] bg-[var(--bg-inset)] px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          Unduh PNG
        </button>
      )}
    </div>
  );
}
