export const DEFAULT_WA_TEMPLATE = [
  "Halo Admin {storeName}, saya sudah melakukan pembayaran via QRIS.",
  "",
  "*Detail Pesanan*",
  "Invoice: {invoiceCode}",
  "Nama: {customerName}",
  "No. WA: {customerPhone}",
  "Email: {customerEmail}",
  "",
  "*Produk*",
  "{itemsList}",
  "",
  "Total Bayar: *{totalAmount}*",
  "Waktu Konfirmasi: {confirmedAt}",
  "",
  "Mohon dicek dan diproses ya, terima kasih!",
].join("\n");

export const SAMPLE_CATEGORIES = [
  {
    name: "Template",
    slug: "template",
    tagline: "Template siap edit untuk kerja, bisnis, dan konten lebih cepat.",
    sortOrder: 1,
  },
  {
    name: "E-Book & Panduan",
    slug: "ebook-panduan",
    tagline: "Panduan praktis langkah demi langkah langsung siap dipraktikkan.",
    sortOrder: 2,
  },
  {
    name: "Source Code",
    slug: "source-code",
    tagline: "Kode bersih dan responsif, siap dikembangkan atau langsung deploy.",
    sortOrder: 3,
  },
  {
    name: "Voucher & Lisensi",
    slug: "voucher-lisensi",
    tagline: "Akses resmi dan lisensi pilihan dengan proses aktivasi cepat.",
    sortOrder: 4,
  },
];

export const SAMPLE_PRODUCTS = [
  {
    title: "Template Notion Manajemen Keuangan Pribadi",
    slug: "template-notion-keuangan-pribadi",
    categorySlug: "template",
    price: 39000,
    stock: null,
    isFeatured: true,
    imageUrl: "/catalog/dendenshop-notion-keuangan-thumb.svg",
    galleryImages: [
      "/catalog/dendenshop-notion-keuangan-cat1.svg",
      "/catalog/dendenshop-notion-keuangan-cat2.svg",
    ],
    catalogVideos: ["/catalog/dendenshop-notion-keuangan-preview.mp4"],
    deliveryInfo: "Link duplikasi Notion dikirim via WhatsApp setelah pembayaran dikonfirmasi.",
    description:
      "Dashboard Notion siap pakai untuk mencatat pemasukan, pengeluaran harian, tabungan target, dan ringkasan arus kas bulanan.\n\nYang Anda dapatkan:\n- Halaman utama ringkasan bulanan otomatis\n- Kategori pengeluaran & dompet multi-akun\n- Tracker tagihan rutin & dana darurat\n- Panduan pemakaian singkat Bahasa Indonesia",
  },
  {
    title: "Kit Slide Presentasi Pitch Deck Minimalis (40+ Slide)",
    slug: "kit-slide-pitch-deck-minimalis",
    categorySlug: "template",
    price: 55000,
    stock: null,
    isFeatured: true,
    imageUrl: "/catalog/dendenshop-pitch-deck-thumb.svg",
    galleryImages: [
      "/catalog/dendenshop-pitch-deck-cat1.svg",
      "/catalog/dendenshop-pitch-deck-cat2.svg",
    ],
    catalogVideos: ["/catalog/dendenshop-pitch-deck-preview.mp4"],
    deliveryInfo: "File .PPTX & link Canva/Figma dikirim via WhatsApp.",
    description:
      "Koleksi lebih dari 40 layout slide bersih untuk presentasi bisnis, proposal klien, dan laporan proyek.\n\nTermasuk:\n- Format PowerPoint (.PPTX), Canva, dan Figma\n- Rasio layar 16:9 siap pakai\n- Grafik data, tabel harga, dan timeline yang mudah diedit",
  },
  {
    title: "E-Book Praktis Optimasi Toko Online dari Nol",
    slug: "ebook-optimasi-toko-online",
    categorySlug: "ebook-panduan",
    price: 49000,
    stock: null,
    isFeatured: false,
    imageUrl: "/catalog/dendenshop-ebook-toko-thumb.svg",
    galleryImages: [
      "/catalog/dendenshop-ebook-toko-cat1.svg",
      "/catalog/dendenshop-ebook-toko-cat2.svg",
    ],
    catalogVideos: ["/catalog/dendenshop-ebook-toko-preview.mp4"],
    deliveryInfo: "File PDF resolusi tinggi dikirim langsung via WhatsApp.",
    description:
      "Panduan 90 halaman berisi langkah terstruktur membangun katalog produk digital, menulis deskripsi yang meyakinkan, dan alur follow-up pembeli lewat WhatsApp tanpa spam.",
  },
  {
    title: "Starter Kit Landing Page UMKM (Next.js + Tailwind)",
    slug: "starter-kit-landing-page-umkm",
    categorySlug: "source-code",
    price: 129000,
    stock: 15,
    isFeatured: true,
    imageUrl: "/catalog/dendenshop-starter-umkm-thumb.svg",
    galleryImages: [
      "/catalog/dendenshop-starter-umkm-cat1.svg",
      "/catalog/dendenshop-starter-umkm-cat2.svg",
    ],
    catalogVideos: ["/catalog/dendenshop-starter-umkm-preview.mp4"],
    deliveryInfo: "Akses file ZIP source code dikirim via WhatsApp setelah verifikasi.",
    description:
      "Source code landing page responsif lengkap dengan section katalog, testimoni, FAQ, dan tombol CTA WhatsApp.\n\nSpesifikasi teknis:\n- Next.js App Router & TypeScript\n- Tailwind CSS responsif HP & desktop\n- Struktur folder rapi siap deploy dengan Docker atau VPS",
  },
  {
    title: "Voucher Canva Pro 1 Bulan (Slot Terbatas)",
    slug: "voucher-canva-pro-1-bulan",
    categorySlug: "voucher-lisensi",
    price: 15000,
    stock: 8,
    isFeatured: true,
    imageUrl: "/catalog/dendenshop-voucher-canva-thumb.svg",
    galleryImages: [
      "/catalog/dendenshop-voucher-canva-cat1.svg",
      "/catalog/dendenshop-voucher-canva-cat2.svg",
    ],
    catalogVideos: ["/catalog/dendenshop-voucher-canva-preview.mp4"],
    deliveryInfo: "Undangan tim/kode aktivasi dikirim ke WhatsApp pembeli.",
    description:
      "Akses fitur Canva Pro selama 30 hari untuk kebutuhan desain konten, hapus background otomatis, dan ekspor ukuran khusus. Stok slot terbatas.",
  },
  {
    title: "Paket Icon & Ilustrasi Vektor UI (250+ Aset SVG)",
    slug: "paket-icon-ilustrasi-ui-svg",
    categorySlug: "template",
    price: 45000,
    stock: 20,
    isFeatured: false,
    imageUrl: "/catalog/dendenshop-icons-ui-thumb.jpg",
    galleryImages: [
      "/catalog/dendenshop-icons-ui-cat1.svg",
      "/catalog/dendenshop-icons-ui-cat2.svg",
    ],
    catalogVideos: ["/catalog/dendenshop-icons-ui-preview.mp4"],
    deliveryInfo: "Link unduhan ZIP (SVG & PNG transparan) dikirim via WhatsApp.",
    description:
      "Kumpulan ikon dan ilustrasi bergaya garis rapi yang cocok untuk aplikasi web, presentasi, maupun materi promosi digital. Lisensi penggunaan proyek pribadi dan komersial klien.",
  },
];
