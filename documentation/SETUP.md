# Panduan Setup Database Supabase - Rumah Buni

Website Rumah Buni kini menggunakan **Supabase (PostgreSQL)** sebagai database utama dan **Supabase Storage** untuk menyimpan gambar berita secara permanen di cloud (siap untuk Vercel).

---

## 1. Melengkapi `.env.local` ("Brankas Kunci Rahasia")

Sebagian besar nilai di `.env.local` sudah terisi otomatis (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SESSION_SECRET`).

Anda hanya perlu menambahkan **1 kunci rahasia** (`SUPABASE_SERVICE_ROLE_KEY`):
1. Buka halaman [API Keys Proyek Rumah Buni di Supabase](https://supabase.com/dashboard/project/kvxcemurftagxprrvhjd/settings/api-keys).
2. Pada bagian **Secret keys** (atau `service_role`), klik ikon salin untuk menyalin **Secret key** (`sb_secret_...`).
3. Buka file `.env.local` di editor ini, tempel kunci tersebut setelah `SUPABASE_SERVICE_ROLE_KEY=`, lalu simpan (`Ctrl + S`).

> **Penting:** Jangan pernah membagikan `SUPABASE_SERVICE_ROLE_KEY` ke pihak lain atau mengunggah `.env.local` ke GitHub (sudah dilindungi oleh `.gitignore`).

---

## 2. Tabel & Storage yang Sudah Dibuat di Supabase

Tabel berikut sudah dibuatkan otomatis di proyek Supabase `rumah-buni`:
- `public.roles` (berisi role bawaan `admin` dan `user`)
- `public.users` (berisi akun admin awal `admin@gmail.com` dengan kata sandi terenkripsi)
- `public.news` (berisi artikel berita & kegiatan)
- Bucket Storage `media` (untuk menyimpan thumbnail berita JPG/PNG/WEBP maksimal 2 MB)

---

## 3. Peringatan Keamanan Akun Admin Awal

Akun admin awal yang tersedia:
- **Email:** `admin@gmail.com`
- **Password:** `123456`

**Wajib:** Segera login ke `http://localhost:3000/login`, buka **Dashboard > Profil & Ganti Kata Sandi**, dan ganti kata sandi ini sebelum website dipublikasikan ke internet.

---

## 4. Menjalankan Lokal

```powershell
npm run dev
```

Lalu buka `http://localhost:3000`.
