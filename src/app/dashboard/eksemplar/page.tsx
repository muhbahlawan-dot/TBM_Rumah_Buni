import { Suspense } from "react";
import { CopiesManager } from "@/components/library/CopiesManager";

export const dynamic = "force-dynamic";

export default function DashboardCopiesPage() {
  return (
    <Suspense
      fallback={
        <p className="p-6 text-sm text-[var(--text-muted)]">
          Memuat halaman eksemplar...
        </p>
      }
    >
      <CopiesManager />
    </Suspense>
  );
}
