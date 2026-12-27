import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-guard";
import { listTable, type RoleRecord } from "@/lib/db";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const roles = await listTable<RoleRecord>("Roles");
    return NextResponse.json({ roles });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat daftar role.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
