import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MEDIA_BUCKET = "media";
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function matchesImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

/**
 * Menyimpan gambar ke Supabase Storage (cloud permanen & ramah Vercel),
 * atau ke public/uploads/ jika Supabase Storage belum dikonfigurasi.
 */
export async function saveFile(file: File, folder = ""): Promise<string> {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    throw new Error("Tipe file harus JPG, PNG, atau WEBP.");
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("Ukuran gambar maksimal 2 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!matchesImageSignature(buffer, file.type)) {
    throw new Error("Isi file tidak sesuai format gambar JPG, PNG, atau WEBP.");
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, "");
  const fileName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const safeName = safeFolder ? `${safeFolder}/${fileName}` : fileName;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(safeName, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      throw new Error(`Gagal mengunggah ke Supabase Storage: ${error.message}`);
    }

    const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(safeName);
    return data.publicUrl;
  }

  const targetDir = safeFolder ? path.join(UPLOAD_DIR, safeFolder) : UPLOAD_DIR;
  await fs.mkdir(targetDir, { recursive: true });
  const fullPath = path.join(targetDir, fileName);
  await fs.writeFile(fullPath, buffer);
  return safeFolder ? `/uploads/${safeFolder}/${fileName}` : `/uploads/${fileName}`;
}

export async function deleteFile(pathOrUrl: string): Promise<void> {
  if (!pathOrUrl) return;

  const bucketMarker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  if (pathOrUrl.includes(bucketMarker) && isSupabaseConfigured()) {
    const objectName = pathOrUrl.split(bucketMarker)[1]?.split("?")[0];
    if (objectName) {
      const supabase = getSupabaseAdmin();
      await supabase.storage.from(MEDIA_BUCKET).remove([objectName]);
    }
    return;
  }

  if (!pathOrUrl.startsWith("/uploads/")) return;

  const fileName = path.basename(pathOrUrl);
  if (!fileName || fileName === ".gitkeep") return;

  const targetPath = path.join(UPLOAD_DIR, fileName);
  try {
    await fs.unlink(targetPath);
  } catch {
    // Abaikan jika file sudah tidak ada
  }
}
