# Sistem Desain & Catatan Aset - Rumah Buni

## Design Read
> Reading this as: Community literacy center company profile for local residents, students, and partner organizations in Aceh Barat, with dual dark/light themes matching the Rumah Buni visual identity, dial ENERGY 2 / RHYTHM 2 / MOTION 1.

## Palet Warna Ganda & Kontras (WCAG AA Terverifikasi)

### Dark Mode (Default)
- **Background Utama (`--bg-base`):** `#020a04`
- **Surface Kartu (`--bg-surface`):** `#071a0b`
- **Surface Sorotan (`--bg-elevated`):** `#0d2912`
- **Aksen Utama (`--accent`):** `#62f03c`
- **Teks Utama (`--text-primary`):** `#f3f8f0` (18.61:1 di `#020a04`, 16.78:1 di `#071a0b`)
- **Teks Sekunder (`--text-muted`):** `#b9c9b5` (11.53:1 di `#020a04`, 10.40:1 di `#071a0b`)
- **Teks di atas Aksen (`--text-on-accent`):** `#031205` (12.86:1 di `#62f03c`)

### Light Mode (Palet Adobe Color Pilihan Pengguna)
Sumber palet: `#64BF39`, `#9CD971`, `#F2F2F2`, `#A6A6A6`, `#595756`.
- **Background Utama (`--bg-base`):** `#f2f2f2`
- **Surface Kartu (`--bg-surface`):** `#ffffff`
- **Surface Sorotan (`--bg-elevated`):** `#e3f4d8`
- **Aksen Utama (`--accent`) & Aksen Lembut (`--accent-soft`):** `#64bf39` & `#9cd971` (untuk tombol, switch, dan sorotan elemen)
- **Teks Aksen (`--accent-text`):** `#2d6a12` (dipakai untuk teks aksen kecil agar lolos WCAG AA: 5.90:1 di `#f2f2f2` dan 6.61:1 di `#ffffff`, sementara `#64bf39` mentah sebagai teks hanya 2.07:1)
- **Teks Utama (`--text-primary`):** `#1c2419` (14.26:1 di `#f2f2f2`, 15.96:1 di `#ffffff`)
- **Teks Sekunder (`--text-muted`):** `#595756` (6.42:1 di `#f2f2f2`, 7.19:1 di `#ffffff`)
- **Teks di atas Aksen (`--text-on-accent`):** `#102108` (7.28:1 di `#64bf39`, 10.12:1 di `#9cd971`)
- **Border Kontainer & Kontrol:** `#c8cbc6` untuk garis kartu lembut dan `#767676` untuk kontrol interaktif agar kontras non-teks >= 3:1.

## Tipografi & Ritme
- **Font:** `Plus Jakarta Sans` (400, 500, 600, 700, 800) melalui `next/font/google`, dipilih karena memiliki keterbacaan tinggi untuk teks panjang berbahasa Indonesia serta karakter geometris yang ramah untuk audiens pelajar hingga komunitas.
- **Radius:** Hirarki terukur (`20px` untuk banner/kartu utama, `14px` untuk item dalam dan form, `999px` hanya untuk tombol CTA, switch tema, dan tab filter).
- **Glassmorphism:** Dibatasi hanya pada navbar mengambang dan backdrop modal agar hierarki foreground tetap tegas.

## Daftar Gambar Dummy (`public/images/`)
Ganti file di bawah ini dengan foto asli Rumah Buni (gunakan nama file yang sama atau perbarui path di `src/config/site.ts`):

| File | Kegunaan | Ukuran Ideal | Rasio |
|---|---|---|---|
| `logo-rumah-buni.jpg` | Logo resmi di navbar, footer, dan favicon | `512 x 512 px` (atau PNG transparan) | `1:1` |
| `hero-ruang-baca.svg` | Visual utama di Hero (suasana ruang baca / rak buku) | `1200 x 800 px` | `3:2` |
| `about-literasi.svg` | Latar panel Tentang Kami (koleksi buku & diskusi) | `1400 x 700 px` | `2:1` |
| `berita-slime.svg` | Thumbnail artikel contoh: Kelas Kreativitas Anak | `800 x 500 px` | `16:10` |
| `berita-mendongeng.svg` | Thumbnail artikel contoh: Kelas Mendongeng | `800 x 500 px` | `16:10` |
| `berita-donasi-buku.svg` | Thumbnail artikel contoh: Kolaborasi & Donasi Buku | `800 x 500 px` | `16:10` |
