import { siteConfig } from "@/config/site";

export interface OpenStatus {
  isOpen: boolean;
  dayIndex: number;
  message: string;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function subscribeMinute(onStoreChange: () => void): () => void {
  const timer = setInterval(onStoreChange, 60_000);
  return () => clearInterval(timer);
}

export function getClientMinuteBucket(): number {
  return Math.floor(Date.now() / 60_000);
}

export function getServerMinuteBucket(): null {
  return null;
}

export function getJakartaOpenStatus(now = new Date()): OpenStatus {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(now);

  const values: Record<string, string> = {};
  for (const part of parts) {
    values[part.type] = part.value;
  }

  const dayIndex = WEEKDAY_MAP[values.weekday] ?? 1;
  const hour = Number(values.hour ?? 0) % 24;
  const minute = Number(values.minute ?? 0);
  const currentDecimal = hour + minute / 60;

  const todayRule = siteConfig.operatingHours.find((item) =>
    item.days.some((d) => d === dayIndex)
  );

  if (
    !todayRule ||
    todayRule.openHour === null ||
    todayRule.closeHour === null
  ) {
    return {
      isOpen: false,
      dayIndex,
      message: "Tutup hari ini. Cek jadwal buka di bawah.",
    };
  }

  const isOpen =
    currentDecimal >= todayRule.openHour && currentDecimal < todayRule.closeHour;
  const closeFormatted = `${String(todayRule.closeHour).padStart(2, "0")}.00 WIB`;
  const openFormatted = `${String(todayRule.openHour).padStart(2, "0")}.00 WIB`;

  return {
    isOpen,
    dayIndex,
    message: isOpen
      ? `Buka sekarang, tutup pukul ${closeFormatted}`
      : `Sedang tutup. Jam buka hari ini mulai ${openFormatted}`,
  };
}
