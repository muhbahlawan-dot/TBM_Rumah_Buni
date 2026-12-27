import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getVerifiedSessionUser, isStaffRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getVerifiedSessionUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  if (!isStaffRole(user.roleName)) {
    redirect("/");
  }

  return (
    <DashboardShell
      user={{
        name: user.name,
        email: user.email,
        roleName: user.roleName,
      }}
    >
      {children}
    </DashboardShell>
  );
}
