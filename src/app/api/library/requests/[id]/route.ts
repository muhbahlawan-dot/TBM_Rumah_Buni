import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/admin-guard";
import { logActivity } from "@/lib/library/activity-log";
import { getSupabaseAdmin } from "@/lib/supabase";

const VALID_ACTIONS = new Set(["approve", "reject", "expire"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      action?: string;
      pickup_deadline?: string;
      reject_reason?: string;
    };

    const action = (body.action || "").trim().toLowerCase();
    if (!VALID_ACTIONS.has(action)) {
      return NextResponse.json(
        { error: "Aksi harus approve, reject, atau expire." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: current, error: findErr } = await supabase
      .from("borrow_requests")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findErr) throw new Error(findErr.message);
    if (!current) {
      return NextResponse.json(
        { error: "Permintaan peminjaman tidak ditemukan." },
        { status: 404 }
      );
    }

    if (action === "approve" && current.status !== "pending") {
      return NextResponse.json(
        { error: "Hanya permintaan berstatus pending yang dapat disetujui." },
        { status: 400 }
      );
    }

    if (action === "reject" && current.status !== "pending") {
      return NextResponse.json(
        { error: "Hanya permintaan berstatus pending yang dapat ditolak." },
        { status: 400 }
      );
    }

    let updatePayload: Record<string, unknown> = {
      reviewed_by: auth.user.userId,
      reviewed_at: new Date().toISOString(),
    };

    if (action === "approve") {
      const deadline = body.pickup_deadline
        ? new Date(body.pickup_deadline)
        : new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      if (Number.isNaN(deadline.getTime())) {
        return NextResponse.json(
          { error: "Tanggal batas pengambilan tidak valid." },
          { status: 400 }
        );
      }
      updatePayload = {
        ...updatePayload,
        status: "approved",
        pickup_deadline: deadline.toISOString(),
      };
    } else if (action === "reject") {
      updatePayload = {
        ...updatePayload,
        status: "rejected",
        reject_reason: (body.reject_reason || "").trim(),
      };
    } else {
      updatePayload = {
        ...updatePayload,
        status: "expired",
      };
    }

    const { data: updated, error } = await supabase
      .from("borrow_requests")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    await logActivity({
      actorId: auth.user.userId,
      action: `borrow_request.${action}d`,
      entityType: "borrow_request",
      entityId: id,
      metadata: {
        request_code: updated.request_code,
        status: updated.status,
      },
    });

    return NextResponse.json({ request: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses permintaan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
