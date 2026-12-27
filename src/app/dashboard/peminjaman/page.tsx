import { Suspense } from "react";
import { LoanCheckoutManager } from "@/components/library/LoanCheckoutManager";

export const dynamic = "force-dynamic";

export default function DashboardLoansPage() {
  return (
    <Suspense
      fallback={
        <p className="p-6 text-sm text-[var(--text-muted)]">
          Memuat halaman peminjaman...
        </p>
      }
    >
      <LoanCheckoutManager />
    </Suspense>
  );
}
