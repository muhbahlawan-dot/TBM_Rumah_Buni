# Progres Proyek - Rumah Buni

Terakhir diperbarui: 26 Desember 2026
Posisi saat ini: **Step 4 - Persiapan Deploy & Maintenance (Step 2 selesai, Step 3 opsional/dilewati)**

## Checklist
- [x] Inisiasi (data usaha & desain terkumpul)
- [x] STEP 1 - Landing page
  - [x] Hero
  - [x] About
  - [x] Service
  - [x] Berita/Post
  - [x] Contact + Google Maps (ikon berwarna brand)
  - [x] Section saklar lampu Light/Dark Mode di bawah kontak
  - [x] Animasi AOS & transisi halus UI
  - [x] Dikonfirmasi pengguna
- [x] STEP 2 - User management & dashboard (Supabase)
  - [x] Skema PostgreSQL (`roles`, `users`, `news`, `services`) + bucket Storage `media` di Supabase
  - [x] Login & register (fix autofill & `color-scheme`)
  - [x] Role admin & user + proteksi server (`proxy.ts` & server check)
  - [x] Dashboard: manajemen user, CRUD berita, CRUD layanan (terhubung ke beranda)
  - [x] Dropdown profil di Navbar (hover/klik-kunci) + tombol Keluar merah
  - [x] Upload media ke Supabase Storage (`src/lib/storage.ts`)
  - [x] Pembersihan kode mati (`i18n.tsx`, `apps-script.ts`, `RolesManager`, `ChangePasswordForm`)
  - [x] TypeScript check (`tsc --noEmit`) lulus (setelah exclude `context-mode`)
- [ ] STEP 3 - Pemesanan (opsional / dilewati kecuali diminta)
- [ ] STEP 4 - Deploy & maintenance
  - [ ] Bersihkan lock `.next` / jalankan `npm run build` di lokal tanpa `next dev` berjalan
  - [ ] Inisialisasi Git & push ke GitHub (pastikan `.env.local` & `context-mode/` tidak ikut jika tidak perlu)
  - [ ] Deploy ke Vercel + isi environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`)
  - [ ] Dikonfirmasi pengguna

## Catatan & Keputusan
- Stack dipilih: Next.js 16 (App Router, `src/proxy.ts`) + Tailwind CSS v4 (ramah Vercel).
- Password di-hash di server menggunakan `bcryptjs`; sesi memakai cookie `httpOnly` bertanda tangan JWT (`jose`).
- `code.gs`, `setup.gs`, `.env*`, dan `public/uploads/*` masuk ke `.gitignore`.
- Database beralih dari Google Spreadsheet ke **Supabase (PostgreSQL + Storage)** atas permintaan pengguna agar performa jauh lebih cepat dan penyimpanan gambar langsung siap untuk Vercel.
- Peringatan keamanan: akun admin awal (`admin@gmail.com` / `123456`) wajib segera diganti kata sandinya melalui Dashboard sebelum website dipublikasikan.

## Cara Menjalankan
1. Lengkapi `.env.local` dan setup Google Spreadsheet sesuai `documentation/SETUP.md`.
2. Jalankan `npm run dev` lalu buka `http://localhost:3000`.
3. Untuk cek build produksi: `npm run build`.
