import { getSupabaseAdmin } from "../supabase";
import { logActivity } from "./activity-log";
import type { MemberCard, MemberProfile, MemberType } from "./types";

export interface MemberProfileWithCard {
  profile: MemberProfile;
  card: MemberCard | null;
}

/**
 * Calls rpc_create_member_profile to atomically assign a unique
 * LIB-M###### member number and active member card.
 * If the profile already exists, returns the existing profile and card.
 */
export async function ensureMemberProfile(
  userId: string,
  options?: {
    phone?: string;
    address?: string;
    memberType?: MemberType;
  }
): Promise<MemberProfileWithCard> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc("rpc_create_member_profile", {
    p_user_id: userId,
    p_phone: options?.phone ?? "",
    p_address: options?.address ?? "",
    p_member_type: options?.memberType ?? "umum",
  });

  if (error) {
    throw new Error(`Gagal membuat profil anggota: ${error.message}`);
  }

  const result = data as { profile: MemberProfile; card: MemberCard | null };
  return {
    profile: result.profile,
    card: result.card ?? null,
  };
}

export async function getMemberProfileWithCard(
  userId: string
): Promise<MemberProfileWithCard | null> {
  const supabase = getSupabaseAdmin();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memuat profil anggota: ${error.message}`);
  }

  if (!profile) return null;

  const { data: card } = await supabase
    .from("member_cards")
    .select("*")
    .eq("profile_id", profile.id)
    .eq("status", "active")
    .maybeSingle();

  return {
    profile: profile as MemberProfile,
    card: (card as MemberCard | null) ?? null,
  };
}

/**
 * Updates editable member profile fields.
 * Never allows updating member_number, membership_status, or user_id.
 */
export async function updateOwnMemberProfile(
  userId: string,
  input: {
    name?: string;
    phone: string;
    address: string;
    member_type: MemberType;
  }
): Promise<MemberProfileWithCard> {
  const supabase = getSupabaseAdmin();

  // Ensure profile exists first
  const existing = await ensureMemberProfile(userId, {
    phone: input.phone,
    address: input.address,
    memberType: input.member_type,
  });

  if (input.name) {
    const { error: userErr } = await supabase
      .from("users")
      .update({ name: input.name, updated_at: new Date().toISOString() })
      .eq("id", userId);
    if (userErr) {
      throw new Error(`Gagal memperbarui nama: ${userErr.message}`);
    }
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({
      phone: input.phone,
      address: input.address,
      member_type: input.member_type,
    })
    .eq("id", existing.profile.id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal memperbarui profil anggota: ${error.message}`);
  }

  await logActivity({
    actorId: userId,
    action: "member.profile_updated",
    entityType: "profile",
    entityId: existing.profile.id,
    metadata: { member_type: input.member_type },
  });

  return {
    profile: updated as MemberProfile,
    card: existing.card,
  };
}
