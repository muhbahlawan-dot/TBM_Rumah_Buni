import type { MemberType } from "./types";

const VALID_MEMBER_TYPES = new Set<MemberType>(["umum", "pelajar", "mahasiswa"]);

export function isValidMemberType(value: unknown): value is MemberType {
  return typeof value === "string" && VALID_MEMBER_TYPES.has(value.trim().toLowerCase() as MemberType);
}

export function normalizeMemberType(value: unknown): MemberType {
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase() as MemberType;
    if (VALID_MEMBER_TYPES.has(lower)) return lower;
  }
  return "umum";
}

export function validatePhone(raw: string): string | null {
  const cleaned = raw.trim();
  if (!cleaned) return "";
  if (!/^[0-9+\-\s()]{8,20}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export function validateMemberProfileInput(body: {
  name?: unknown;
  phone?: unknown;
  address?: unknown;
  member_type?: unknown;
}):
  | {
      ok: true;
      data: {
        name?: string;
        phone: string;
        address: string;
        member_type: MemberType;
      };
    }
  | { ok: false; error: string } {
  const rawName = typeof body.name === "string" ? body.name.trim() : undefined;
  if (rawName !== undefined && rawName.length < 2) {
    return { ok: false, error: "Nama lengkap minimal 2 karakter." };
  }

  const rawPhone = typeof body.phone === "string" ? body.phone : "";
  const phone = validatePhone(rawPhone);
  if (phone === null) {
    return { ok: false, error: "Format nomor telepon tidak valid (8-20 karakter angka)." };
  }

  const address = typeof body.address === "string" ? body.address.trim() : "";
  if (address.length > 300) {
    return { ok: false, error: "Alamat maksimal 300 karakter." };
  }

  if (body.member_type !== undefined && !isValidMemberType(body.member_type)) {
    return { ok: false, error: "Jenis anggota harus umum, pelajar, atau mahasiswa." };
  }

  return {
    ok: true,
    data: {
      name: rawName,
      phone,
      address,
      member_type: normalizeMemberType(body.member_type),
    },
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function validateCategoryInput(body: {
  name?: unknown;
  description?: unknown;
}):
  | { ok: true; data: { name: string; slug: string; description: string } }
  | { ok: false; error: string } {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 60) {
    return { ok: false, error: "Nama kategori harus 2-60 karakter." };
  }

  const slug = slugify(name);
  if (!slug) {
    return { ok: false, error: "Nama kategori harus mengandung huruf atau angka." };
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (description.length > 250) {
    return { ok: false, error: "Deskripsi kategori maksimal 250 karakter." };
  }

  return { ok: true, data: { name, slug, description } };
}

export function validateBookInput(body: {
  title?: unknown;
  isbn?: unknown;
  author?: unknown;
  publisher?: unknown;
  publish_year?: unknown;
  category_id?: unknown;
  description?: unknown;
  cover_url?: unknown;
}):
  | {
      ok: true;
      data: {
        title: string;
        isbn: string;
        author: string;
        publisher: string;
        publish_year: number | null;
        category_id: string | null;
        description: string;
        cover_url: string;
      };
    }
  | { ok: false; error: string } {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 2 || title.length > 200) {
    return { ok: false, error: "Judul buku harus 2-200 karakter." };
  }

  const author = typeof body.author === "string" ? body.author.trim() : "";
  if (author.length < 2 || author.length > 120) {
    return { ok: false, error: "Nama penulis harus 2-120 karakter." };
  }

  const isbn = typeof body.isbn === "string" ? body.isbn.trim() : "";
  if (isbn.length > 32) {
    return { ok: false, error: "ISBN maksimal 32 karakter." };
  }

  const publisher =
    typeof body.publisher === "string" ? body.publisher.trim() : "";
  if (publisher.length > 120) {
    return { ok: false, error: "Nama penerbit maksimal 120 karakter." };
  }

  let publishYear: number | null = null;
  if (body.publish_year !== undefined && body.publish_year !== null && body.publish_year !== "") {
    const parsed = Number(body.publish_year);
    if (!Number.isInteger(parsed) || parsed < 1400 || parsed > 2100) {
      return { ok: false, error: "Tahun terbit harus antara 1400 sampai 2100." };
    }
    publishYear = parsed;
  }

  const categoryId =
    typeof body.category_id === "string" && body.category_id.trim() !== ""
      ? body.category_id.trim()
      : null;

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (description.length > 2000) {
    return { ok: false, error: "Deskripsi buku maksimal 2000 karakter." };
  }

  const coverUrl =
    typeof body.cover_url === "string" ? body.cover_url.trim() : "";
  if (
    coverUrl &&
    !coverUrl.startsWith("/") &&
    !coverUrl.startsWith("https://") &&
    !coverUrl.startsWith("http://")
  ) {
    return { ok: false, error: "URL cover buku tidak valid." };
  }

  return {
    ok: true,
    data: {
      title,
      isbn,
      author,
      publisher,
      publish_year: publishYear,
      category_id: categoryId,
      description,
      cover_url: coverUrl,
    },
  };
}
