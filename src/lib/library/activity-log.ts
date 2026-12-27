import { getSupabaseAdmin } from "../supabase";

export async function logActivity(params: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from("activity_logs").insert({
      actor_id: params.actorId,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId || "",
      metadata: params.metadata || {},
    });
  } catch {
    // Logging must not block core operations
  }
}
