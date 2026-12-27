import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-guard";
import { saveFile } from "@/lib/storage";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    const savedPath = await saveFile(file);
    return NextResponse.json({ path: savedPath }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengunggah gambar.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
