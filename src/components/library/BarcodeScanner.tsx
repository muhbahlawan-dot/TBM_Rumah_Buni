"use client";

import type { CameraDevice, Html5Qrcode } from "html5-qrcode";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { normalizeScannedCode } from "@/lib/library/barcode";

interface BarcodeScannerProps {
  label: string;
  placeholder?: string;
  onScan: (code: string) => void;
  disabled?: boolean;
}

const DUPLICATE_COOLDOWN_MS = 2000;

export function BarcodeScanner({
  label,
  placeholder = "Scan barcode USB atau ketik kode lalu Enter...",
  onScan,
  disabled = false,
}: BarcodeScannerProps) {
  const inputId = useId();
  const readerId = `qr-reader-${inputId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const onScanRef = useRef(onScan);

  const [manualCode, setManualCode] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  function emitCode(raw: string) {
    const code = normalizeScannedCode(raw);
    if (!code) return;

    const now = Date.now();
    if (
      lastScanRef.current.code === code &&
      now - lastScanRef.current.at < DUPLICATE_COOLDOWN_MS
    ) {
      return;
    }

    lastScanRef.current = { code, at: now };
    onScanRef.current(code);
  }

  async function stopCamera() {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        instance.clear();
      } catch {
        // Ignore cleanup errors when camera is already stopped
      }
    }
    setCameraOpen(false);
  }

  async function startCamera(preferredCameraId?: string) {
    setCameraError(null);
    setStarting(true);

    try {
      const { Html5Qrcode: Html5QrcodeClass } = await import("html5-qrcode");
      await stopCamera();

      const availableCameras = await Html5QrcodeClass.getCameras();
      setCameras(availableCameras);

      if (availableCameras.length === 0) {
        setCameraError("Tidak ada kamera yang terdeteksi pada perangkat ini.");
        return;
      }

      const chosenId =
        preferredCameraId ||
        selectedCameraId ||
        availableCameras[availableCameras.length - 1].id;
      setSelectedCameraId(chosenId);

      const instance = new Html5QrcodeClass(readerId);
      scannerRef.current = instance;
      setCameraOpen(true);

      await instance.start(
        chosenId,
        { fps: 10, qrbox: { width: 240, height: 140 } },
        (decodedText) => {
          emitCode(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
    } catch {
      setCameraError(
        "Izin kamera ditolak atau kamera gagal dibuka. Gunakan input scanner USB/manual."
      );
      setCameraOpen(false);
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => {
    return () => {
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        void instance
          .stop()
          .then(() => instance.clear())
          .catch(() => undefined);
      }
    };
  }, []);

  function handleManualSubmit(event: FormEvent) {
    event.preventDefault();
    if (!manualCode.trim() || disabled) return;
    emitCode(manualCode);
    setManualCode("");
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-sm font-bold text-[var(--text-primary)]"
        >
          {label}
        </label>

        <button
          type="button"
          disabled={disabled || starting}
          onClick={() => {
            if (cameraOpen) void stopCamera();
            else void startCamera();
          }}
          className={`inline-flex min-h-[38px] items-center rounded-full border px-4 text-xs font-bold transition-colors disabled:opacity-50 ${
            cameraOpen
              ? "border-red-500 bg-red-600 text-white hover:bg-red-700"
              : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent-text)] hover:border-[var(--accent)]"
          }`}
        >
          {starting
            ? "Membuka kamera..."
            : cameraOpen
              ? "Tutup Kamera"
              : "Pindai via Kamera"}
        </button>
      </div>

      {/* USB Barcode Scanner / manual input */}
      <form onSubmit={handleManualSubmit} className="flex gap-2">
        <input
          id={inputId}
          type="text"
          disabled={disabled}
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-sm text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)]/70"
        />
        <button
          type="submit"
          disabled={disabled || !manualCode.trim()}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          Cek
        </button>
      </form>

      {cameraError && (
        <p
          role="alert"
          className="rounded-xl border border-[#d94d38] bg-[#d94d38]/12 px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
        >
          {cameraError}
        </p>
      )}

      {cameraOpen && cameras.length > 1 && (
        <select
          aria-label="Pilih kamera"
          value={selectedCameraId}
          onChange={(e) => {
            const nextId = e.target.value;
            setSelectedCameraId(nextId);
            void startCamera(nextId);
          }}
          className="min-h-[38px] w-full rounded-xl border border-[var(--border-interactive)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]"
        >
          {cameras.map((cam, idx) => (
            <option key={cam.id} value={cam.id}>
              {cam.label || `Kamera ${idx + 1}`}
            </option>
          ))}
        </select>
      )}

      <div
        id={readerId}
        className={
          cameraOpen
            ? "mx-auto w-full max-w-sm overflow-hidden rounded-xl border border-[var(--border-strong)] bg-black"
            : "hidden"
        }
      />
    </div>
  );
}
