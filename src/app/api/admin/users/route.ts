import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-guard";
import {
  listTable,
  type RoleRecord,
  type UserRecord,
} from "@/lib/db";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const [users, roles] = await Promise.all([
      listTable<UserRecord>("Users"),
      listTable<RoleRecord>("Roles"),
    ]);

    const roleById = new Map(roles.map((r) => [r.id, r]));

    const sanitized = users
      .map((u) => {
        const role = roleById.get(u.role_id);
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          role_id: u.role_id,
          role_name: role?.name || "user",
          status: u.status || "active",
          created_at: u.created_at,
          updated_at: u.updated_at,
        };
      })
      .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));

    return NextResponse.json({ users: sanitized });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat daftar pengguna.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
