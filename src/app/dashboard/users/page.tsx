import { redirect } from "next/navigation";
import { UsersManager } from "@/components/dashboard/UsersManager";
import { getVerifiedSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardUsersPage() {
  const user = await getVerifiedSessionUser();
  if (!user) redirect("/login?next=/dashboard/users");

  return <UsersManager currentUserId={user.userId} />;
}
