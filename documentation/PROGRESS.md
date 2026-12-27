# Progres Proyek - Rumah Buni

Terakhir diperbarui: 27 Desember 2026
Posisi saat ini: **Sistem Manajemen Perpustakaan Tahap 1–11 Selesai (siap uji browser & deploy Vercel)**

## Checklist
- [x] Inisiasi (data usaha & desain terkumpul)
- [x] STEP 1 - Landing page (utuh, tidak dirombak)
  - [x] Hero, About, Service, Berita/Post, Contact + Google Maps
  - [x] Section saklar lampu Light/Dark Mode di bawah kontak
  - [x] Animasi AOS & transisi halus UI
- [x] STEP 2 - User management & dashboard (Supabase)
  - [x] Login, register, role `admin`/`petugas`/`user` + proteksi server (`proxy.ts`)
  - [x] Dashboard: manajemen user, CRUD berita, CRUD layanan (terhubung ke beranda)
  - [x] Upload media ke Supabase Storage (`src/lib/storage.ts`)
- [x] SISTEM PERPUSTAKAAN (Tahap 1–11)
  - [x] Tahap 1: Audit proyek & arsitektur
  - [x] Tahap 2: Migration SQL Supabase (12 tabel baru, 4 sequence, 4 RPC atomik, RLS deny-all)
  - [x] Tahap 3: Profil anggota & nomor anggota otomatis (`LIB-M######`)
  - [x] Tahap 4: Kartu anggota digital + QR Code & barcode CODE128 + cetak
  - [x] Tahap 5: Manajemen buku, kategori, dan eksemplar fisik (`LIB-######`)
  - [x] Tahap 6: Barcode buku CODE128 + cetak satuan & massal
  - [x] Tahap 7: Katalog publik (`/katalog`) & pengajuan peminjaman online (`/anggota/peminjaman`)
  - [x] Tahap 8: Persetujuan permintaan & transaksi peminjaman dengan scanner kamera/USB
  - [x] Tahap 9: Pengembalian buku dengan scanner + update status otomatis (`available`/`maintenance`/`lost`) + denda
  - [x] Tahap 10: Dashboard perpustakaan, data anggota, riwayat transaksi/log, dan laporan
  - [x] Tahap 11: Pemeriksaan `tsc --noEmit`, `eslint src`, dan audit kebocoran secret
- [ ] STEP 4 - Deploy & maintenance
  - [ ] Commit & push perubahan sistem perpustakaan ke GitHub
  - [ ] Jalankan `npm run build` lokal (tanpa `next dev` berjalan) & uji alur di browser
  - [ ] Deploy ke Vercel + isi environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`)
  - [ ] Ganti kata sandi akun admin bawaan sebelum publikasi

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
