import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";

export type DbTable = "Roles" | "Users" | "News" | "Services";

export interface RoleRecord {
  id: string;
  name: string;
  description: string;
  permissions: string;
  is_system: string;
  created_at: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role_id: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface NewsRecord {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  thumbnail_path: string;
  status: string;
  author_id: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceRecord {
  id: string;
  category: string;
  category_label: string;
  title: string;
  summary: string;
  detail: string;
  icon: string;
  featured: string;
  sort_order: string;
  created_at: string;
  updated_at: string;
}

const TABLE_MAP: Record<DbTable, string> = {
  Roles: "roles",
  Users: "users",
  News: "news",
  Services: "services",
};

function normalizeRow<T>(table: DbTable, row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (
      (table === "Roles" && k === "is_system") ||
      (table === "Services" && k === "featured")
    ) {
      out[k] = v ? "true" : "false";
    } else if (v === null || v === undefined) {
      out[k] = "";
    } else {
      out[k] = String(v);
    }
  }
  return out as T;
}

function preparePayload(
  table: DbTable,
  data: Record<string, string | undefined>
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    if (
      (table === "Roles" && k === "is_system") ||
      (table === "Services" && k === "featured")
    ) {
      payload[k] = v === "true";
    } else if (table === "Services" && k === "sort_order") {
      payload[k] = Number(v) || 0;
    } else if (table === "News" && k === "author_id" && v === "") {
      payload[k] = null;
    } else {
      payload[k] = v;
    }
  }
  return payload;
}

export function isDatabaseConfigured(): boolean {
  return isSupabaseConfigured();
}

export async function listTable<T>(table: DbTable): Promise<T[]> {
  const supabase = getSupabaseAdmin();
  const pgTable = TABLE_MAP[table];
  const { data, error } = await supabase.from(pgTable).select("*");

  if (error) {
    throw new Error(`Gagal membaca tabel ${pgTable}: ${error.message}`);
  }

  return (data || []).map((row) =>
    normalizeRow<T>(table, row as Record<string, unknown>)
  );
}

export async function findById<T>(
  table: DbTable,
  id: string
): Promise<T | null> {
  const supabase = getSupabaseAdmin();
  const pgTable = TABLE_MAP[table];
  const { data, error } = await supabase
    .from(pgTable)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal mencari data di ${pgTable}: ${error.message}`);
  }

  return data ? normalizeRow<T>(table, data as Record<string, unknown>) : null;
}

export async function findOne<T>(
  table: DbTable,
  field: string,
  value: string
): Promise<T | null> {
  const supabase = getSupabaseAdmin();
  const pgTable = TABLE_MAP[table];
  const { data, error } = await supabase
    .from(pgTable)
    .select("*")
    .ilike(field, value)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal mencari data di ${pgTable}: ${error.message}`);
  }

  return data ? normalizeRow<T>(table, data as Record<string, unknown>) : null;
}

export async function insertRow<T extends Record<string, string>>(
  table: DbTable,
  data: T
): Promise<T> {
  const supabase = getSupabaseAdmin();
  const pgTable = TABLE_MAP[table];
  const payload = preparePayload(table, data);

  const { data: inserted, error } = await supabase
    .from(pgTable)
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal menyimpan data ke ${pgTable}: ${error.message}`);
  }

  return normalizeRow<T>(table, inserted as Record<string, unknown>);
}

export async function updateRow<T>(
  table: DbTable,
  id: string,
  data: Partial<Record<string, string>>
): Promise<T> {
  const supabase = getSupabaseAdmin();
  const pgTable = TABLE_MAP[table];
  const payload = preparePayload(table, data);

  const { data: updated, error } = await supabase
    .from(pgTable)
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Gagal memperbarui data di ${pgTable}: ${error.message}`);
  }

  return normalizeRow<T>(table, updated as Record<string, unknown>);
}

export async function deleteRow(
  table: DbTable,
  id: string
): Promise<{ id: string }> {
  const supabase = getSupabaseAdmin();
  const pgTable = TABLE_MAP[table];

  const { error } = await supabase.from(pgTable).delete().eq("id", id);

  if (error) {
    throw new Error(`Gagal menghapus data di ${pgTable}: ${error.message}`);
  }

  return { id };
}
