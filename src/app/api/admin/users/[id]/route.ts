import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-guard";
import {
  deleteRow,
  findById,
  listTable,
  updateRow,
  type RoleRecord,
  type UserRecord,
} from "@/lib/db";

function countActiveAdmins(users: UserRecord[], roles: RoleRecord[]): number {
  const adminRoleIds = new Set(
    roles.filter((r) => r.name.toLowerCase() === "admin").map((r) => r.id)
  );
  return users.filter(
    (u) => u.status === "active" && adminRoleIds.has(u.role_id)
  ).length;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      role_id?: string;
      status?: string;
    };

    const [users, roles] = await Promise.all([
      listTable<UserRecord>("Users"),
      listTable<RoleRecord>("Roles"),
    ]);

    const target = users.find((u) => u.id === id);
    if (!target) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    const adminRoleIds = new Set(
      roles.filter((r) => r.name.toLowerCase() === "admin").map((r) => r.id)
    );
    const targetIsAdmin = adminRoleIds.has(target.role_id);
    const activeAdmins = countActiveAdmins(users, roles);

    const nextRoleId = body.role_id ?? target.role_id;
    const nextStatus = body.status ?? target.status;

    if (body.role_id !== undefined && !roles.some((r) => r.id === nextRoleId)) {
      return NextResponse.json(
        { error: "Role yang dipilih tidak valid." },
        { status: 400 }
      );
    }

    if (
      body.status !== undefined &&
      nextStatus !== "active" &&
      nextStatus !== "inactive"
    ) {
      return NextResponse.json(
        { error: "Status harus 'active' atau 'inactive'." },
        { status: 400 }
      );
    }

    if (target.id === auth.user.userId) {
      if (nextStatus !== "active") {
        return NextResponse.json(
          { error: "Anda tidak dapat menonaktifkan akun Anda sendiri." },
          { status: 400 }
        );
      }
      if (!adminRoleIds.has(nextRoleId)) {
        return NextResponse.json(
          { error: "Anda tidak dapat menurunkan role admin milik Anda sendiri." },
          { status: 400 }
        );
      }
    }

    const losesAdminAccess =
      targetIsAdmin &&
      target.status === "active" &&
      (!adminRoleIds.has(nextRoleId) || nextStatus !== "active");

    if (losesAdminAccess && activeAdmins <= 1) {
      return NextResponse.json(
        { error: "Tidak dapat mengubah akun ini karena merupakan admin aktif terakhir." },
        { status: 400 }
      );
    }

    const updated = await updateRow<UserRecord>("Users", id, {
      role_id: nextRoleId,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    });

    const updatedRole = roles.find((r) => r.id === updated.role_id);
    return NextResponse.json({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role_id: updated.role_id,
        role_name: updatedRole?.name || "user",
        status: updated.status,
        created_at: updated.created_at,
        updated_at: updated.updated_at,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui pengguna.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (id === auth.user.userId) {
      return NextResponse.json(
        { error: "Anda tidak dapat menghapus akun Anda sendiri." },
        { status: 400 }
      );
    }

    const target = await findById<UserRecord>("Users", id);
    if (!target) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    const [users, roles] = await Promise.all([
      listTable<UserRecord>("Users"),
      listTable<RoleRecord>("Roles"),
    ]);

    const adminRoleIds = new Set(
      roles.filter((r) => r.name.toLowerCase() === "admin").map((r) => r.id)
    );
    if (
      adminRoleIds.has(target.role_id) &&
      target.status === "active" &&
      countActiveAdmins(users, roles) <= 1
    ) {
      return NextResponse.json(
        { error: "Admin aktif terakhir tidak boleh dihapus." },
        { status: 400 }
      );
    }

    await deleteRow("Users", id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghapus pengguna.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
