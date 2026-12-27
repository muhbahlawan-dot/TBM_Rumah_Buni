export type ServiceCategory = "semua" | "baca" | "anak" | "komunitas";

export interface ServiceItem {
  id: string;
  category: Exclude<ServiceCategory, "semua">;
  categoryLabel: string;
  title: string;
  summary: string;
  detail: string;
  icon: "book" | "spark" | "community" | "guide" | "share";
  featured?: boolean;
}

export interface OperatingHour {
  id: string;
  label: string;
  hoursLabel: string;
  /** 0 = Minggu, 1 = Senin, ..., 6 = Sabtu */
  days: number[];
  openHour: number | null;
  closeHour: number | null;
}

export interface NewsPost {
  id: string;
  slug: string;
  title: string;
  publishedAt: string;
  category: string;
  excerpt: string;
  content: string;
  thumbnailPath: string;
  thumbnailAlt: string;
  isSample?: boolean;
}

export const siteConfig = {
  name: "Rumah Buni",
  fullName: "Taman Baca Masyarakat Rumah Buni",
  field: "Taman Baca Masyarakat",
  foundedYear: "2024",
  founder: "Arifani Ayu Budiati",
  tagline: "Baca. Tumbuh. Bersama.",
  heroHeadline: "Pusat literasi warga untuk belajar, membaca, dan berdaya bersama.",
  heroDescription:
    "Didirikan sejak tahun 2024 oleh Arifani Ayu Budiati, Rumah Buni menghadirkan akses bacaan yang mudah dan menyenangkan, pembinaan budaya literasi, serta ruang tumbuh bagi komunitas di Aceh Barat.",
  logoPath: "/images/logo-rumah-buni.jpg",
  assets: {
    heroImage: "/images/hero-ruang-baca.svg",
    aboutImage: "/images/about-literasi.svg",
  },
  about: {
    title: "Berakar pada literasi, terbuka untuk semua.",
    story:
      "Berdiri sejak tahun 2024 oleh Arifani Ayu Budiati, Taman Baca Masyarakat Rumah Buni hadir sebagai ruang yang hangat bagi anak-anak, pelajar, dan masyarakat umum untuk mengakses bacaan bermutu tanpa biaya.",
    vision:
      "Menjadi pusat literasi, informasi, dan pemberdayaan yang menumbuhkan masyarakat cerdas, berkarakter, serta gemar membaca secara berkelanjutan.",
    missions: [
      "Menyediakan akses bacaan yang mudah dan menyenangkan bagi seluruh lapisan masyarakat.",
      "Membina budaya literasi melalui kegiatan membaca, belajar, dan berkarya secara rutin.",
      "Menguatkan peran komunitas dan jejaring agar masyarakat semakin mandiri dan berdaya.",
    ],
    quote: "Membaca hari ini, membangun masa depan.",
  },
  location: {
    address:
      "Jl. Ujong Beurasok, Lapang, Kec. Johan Pahlawan, Kabupaten Aceh Barat, Aceh 23618",
    mapsShortUrl: "https://maps.app.goo.gl/AzjqgRGMj31j36ei6",
    mapsEmbedUrl:
      "https://maps.google.com/maps?q=4.1810162,96.1348781+(Rumah%20Buni)&t=&z=16&ie=UTF8&iwloc=&output=embed",
  },
  contact: {
    whatsappNumberDisplay: "0811-6725-966",
    whatsappUrl: "https://wa.me/628116725966",
    instagramHandle: "@rumah_buni",
    instagramUrl: "https://www.instagram.com/rumah_buni/",
    email: "rumahbuni@gmail.com",
    emailUrl: "mailto:rumahbuni@gmail.com",
  },
  navLinks: [
    { label: "Tentang", href: "/#tentang" },
    { label: "Layanan", href: "/#layanan" },
    { label: "Katalog", href: "/katalog" },
    { label: "Jam Buka", href: "/#jam-buka" },
    { label: "Kegiatan", href: "/#berita" },
    { label: "Kontak", href: "/#kontak" },
  ],
  services: [
    {
      id: "ruang-baca",
      category: "baca",
      categoryLabel: "Baca & Pinjam",
      title: "Ruang Baca & Peminjaman Buku",
      summary:
        "Koleksi bacaan anak, remaja, hingga pengetahuan umum yang dapat dibaca di tempat atau dipinjam pulang secara gratis.",
      detail:
        "Pengunjung cukup mendaftar di lokasi bersama pengelola untuk meminjam buku. Durasi pinjam fleksibel untuk mendukung kebiasaan membaca di rumah.",
      icon: "book",
      featured: true,
    },
    {
      id: "literasi-anak",
      category: "anak",
      categoryLabel: "Anak & Remaja",
      title: "Kelas Mendongeng & Kreativitas",
      summary:
        "Kegiatan rutin akhir pekan seperti membaca nyaring, mendongeng, dan lokakarya motorik halus untuk anak.",
      detail:
        "Dirancang agar anak mengenal buku lewat cara yang ceria, interaktif, dan aman bersama relawan Rumah Buni.",
      icon: "spark",
    },
    {
      id: "ruang-komunitas",
      category: "komunitas",
      categoryLabel: "Komunitas",
      title: "Pojok Diskusi & Belajar Bersama",
      summary:
        "Area berkumpul bagi pelajar, kelompok belajar, dan pegiat warga untuk berdiskusi serta menyusun kegiatan positif.",
      detail:
        "Terbuka untuk diskusi kelompok maupun kelas komunitas lokal dengan koordinasi jadwal terlebih dahulu melalui WhatsApp.",
      icon: "community",
    },
    {
      id: "pendampingan-baca",
      category: "baca",
      categoryLabel: "Baca & Pinjam",
      title: "Pendampingan Minat Baca",
      summary:
        "Bantuan memilih bahan bacaan yang sesuai usia, minat, dan kebutuhan belajar bagi pengunjung baru.",
      detail:
        "Pengelola dan relawan siap merekomendasikan bacaan pendamping tugas sekolah maupun literasi keluarga.",
      icon: "guide",
    },
    {
      id: "jejaring-donasi",
      category: "komunitas",
      categoryLabel: "Komunitas",
      title: "Kolaborasi Jejaring & Donasi Buku",
      summary:
        "Menghubungkan donatur, relawan, dan komunitas lokal untuk memperluas akses bacaan yang layak bagi warga.",
      detail:
        "Kami menerima donasi buku bacaan layak pakai untuk anak dan umum. Hubungi pengelola melalui WhatsApp untuk serah terima.",
      icon: "share",
    },
  ] satisfies ServiceItem[],
  operatingHours: [
    {
      id: "weekday",
      label: "Senin - Jumat",
      hoursLabel: "08.00 - 20.00 WIB",
      days: [1, 2, 3, 4, 5],
      openHour: 8,
      closeHour: 20,
    },
    {
      id: "saturday",
      label: "Sabtu",
      hoursLabel: "09.00 - 17.00 WIB",
      days: [6],
      openHour: 9,
      closeHour: 17,
    },
    {
      id: "sunday",
      label: "Minggu",
      hoursLabel: "09.00 - 15.00 WIB",
      days: [0],
      openHour: 9,
      closeHour: 15,
    },
    {
      id: "holiday",
      label: "Hari Libur Nasional",
      hoursLabel: "Tutup",
      days: [],
      openHour: null,
      closeHour: null,
    },
  ] satisfies OperatingHour[],
  dummyNewsPosts: [
    {
      id: "post-1",
      slug: "kelas-kreativitas-anak-membuat-slime",
      title: "Kelas Kreativitas Anak: Melatih Motorik Lewat Eksperimen Sederhana",
      publishedAt: "Contoh Artikel 1",
      category: "Kegiatan Anak",
      excerpt:
        "Anak-anak belajar menyelaraskan pengamatan visual dan gerak tangan saat meracik bahan kreatif bersama pendamping.",
      content:
        "Kegiatan akhir pekan di Rumah Buni mengajak anak-anak berlatih fokus, kerja sama, dan motorik halus melalui aktivitas membuat slime yang aman. Setelah sesi praktik, peserta diajak membaca buku cerita bergambar bersama di ruang baca.\n\n(Catatan: Artikel ini adalah data contoh yang akan terhubung ke panel admin berita pada tahap berikutnya.)",
      thumbnailPath: "/images/berita-slime.svg",
      thumbnailAlt: "Ilustrasi kegiatan kelas kreativitas anak di Rumah Buni",
      isSample: true,
    },
    {
      id: "post-2",
      slug: "sesi-mendongeng-sabtu-pagi",
      title: "Sesi Mendongeng Akhir Pekan untuk Menumbuhkan Kebiasaan Membaca",
      publishedAt: "Contoh Artikel 2",
      category: "Budaya Literasi",
      excerpt:
        "Cerita interaktif membantu anak mengenal kosakata baru dan berani menyampaikan pendapatnya di hadapan teman sebaya.",
      content:
        "Setiap akhir pekan, relawan Rumah Buni membacakan dongeng bertema kejujuran, empati, dan lingkungan. Anak-anak didorong untuk bertanya dan menceritakan kembali bagian cerita yang paling mereka sukai.\n\n(Catatan: Artikel ini adalah data contoh yang akan terhubung ke panel admin berita pada tahap berikutnya.)",
      thumbnailPath: "/images/berita-mendongeng.svg",
      thumbnailAlt: "Ilustrasi kegiatan mendongeng anak di Rumah Buni",
      isSample: true,
    },
    {
      id: "post-3",
      slug: "gerakan-berbagi-buku-komunitas",
      title: "Kolaborasi Jejaring Komunitas untuk Memperkaya Koleksi Bacaan",
      publishedAt: "Contoh Artikel 3",
      category: "Komunitas",
      excerpt:
        "Dukungan warga dan relawan membuka akses buku cerita anak hingga pengetahuan umum yang lebih beragam di Rumah Buni.",
      content:
        "Penguatan peran komunitas merupakan bagian penting dari misi Rumah Buni. Melalui kerja sama dengan warga dan jejaring literasi setempat, koleksi bacaan terus dirawat dan disusun agar mudah dijangkau pembaca dari berbagai usia.\n\n(Catatan: Artikel ini adalah data contoh yang akan terhubung ke panel admin berita pada tahap berikutnya.)",
      thumbnailPath: "/images/berita-donasi-buku.svg",
      thumbnailAlt: "Ilustrasi tumpukan buku hasil kolaborasi komunitas",
      isSample: true,
    },
  ] satisfies NewsPost[],
  seo: {
    title: "Rumah Buni | Taman Baca Masyarakat Aceh Barat",
    description:
      "Taman Baca Masyarakat Rumah Buni didirikan tahun 2024 oleh Arifani Ayu Budiati di Aceh Barat. Pusat literasi, informasi, dan pemberdayaan masyarakat.",
  },
} as const;
