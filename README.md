# DenDenShop

Web toko produk digital fullstack (Next.js 16 App Router + React 19 + TypeScript + Tailwind CSS v4 + Prisma 6 + **MySQL 8**) dengan:
- **Keranjang multi-produk** (`localStorage`) + validasi harga ulang di server.
- **QRIS Dinamis EMVCo tanpa payment gateway** — mengubah string QRIS statis milik admin menjadi QRIS dinamis sesuai nominal pas (Tag `01=12`, Tag `54`, CRC16-CCITT Tag `63`).
- **Manajemen stok atomik** (`Unlimited` atau stok terbatas) dengan restock otomatis idempoten saat pesanan dibatalkan atau kedaluwarsa.
- **Thumbnail, gambar katalog & katalog video lintas browser** (MP4 H.264 `faststart`, WebM, YouTube/Vimeo + HTTP `206 Partial Content` range streaming).
- **Contact Admin UX** di setiap kartu produk, Quick View, halaman produk (dengan preview pesan WA), footer, dan tombol mengambang.
- **Konfirmasi pembayaran ke `wa.me`** berisi detail invoice, daftar item, dan total bayar.
- **Keamanan berlapis** (CSP, security headers, CSRF origin check, rate limit login/order/upload, magic-byte validation, PII masking, read-only Docker container). Lihat [SECURITY.md](SECURITY.md).

## Menjalankan dengan Docker + MySQL

### Persiapan Awal
```bash
cp .env.example .env
```
Isi `SESSION_SECRET` (gunakan `openssl rand -hex 32`), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan `ADMIN_WHATSAPP` di `.env`.

---

### Mode 1: Konek ke MySQL Host / Eksternal / VPS (Port 3306)
1. Buat database kosong di MySQL Anda:
   ```sql
   CREATE DATABASE dendenshop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Set `DATABASE_URL` di `.env`:
   ```env
   DATABASE_URL="mysql://user:password@host.docker.internal:3306/dendenshop"
   ```
   *(Untuk MySQL remote/VPS, ganti `host.docker.internal` dengan hostname/IP server MySQL.)*
3. Jalankan:
   ```bash
   docker compose up -d --build
   ```

### Mode 2: Konek ke Container MySQL yang Sudah Jalan (mis. `laravel_mysql`)
1. Pastikan database `dendenshop` sudah dibuat di container tersebut (bisa lewat phpMyAdmin, contoh `http://localhost:8081`).
2. Set di `.env`:
   ```env
   DATABASE_URL="mysql://user:password@laravel_mysql:3306/dendenshop"
   MYSQL_DOCKER_NETWORK="ticketapp_laravel_network"
   ```
3. Jalankan:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.external-mysql.yml up -d --build
   ```

### Mode 3: Jalankan Container MySQL 8.0 Sendiri (Terisolasi)
Cocok jika tidak ingin memakai MySQL lain; tidak membuka port `3306` host sehingga tidak bentrok dengan container MySQL lain.
1. Set di `.env`:
   ```env
   DATABASE_URL="mysql://dendenshop:password-mysql-kuat@mysql:3306/dendenshop"
   MYSQL_ROOT_PASSWORD="password-root-kuat"
   MYSQL_DATABASE="dendenshop"
   MYSQL_USER="dendenshop"
   MYSQL_PASSWORD="password-mysql-kuat"
   ```
2. Jalankan:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.mysql.yml up -d --build
   ```

---

### Akses Aplikasi
- **Storefront:** `http://localhost:3000`
- **Admin Panel:** `http://localhost:3000/admin/login`

Masuk ke **Admin → Pengaturan & QRIS**, tempel string QRIS statis merchant (`000201...`), klik **Uji QRIS**, lalu klik **Simpan Semua Pengaturan**.

> Data upload gambar & video (`/app/data/uploads`) disimpan di named volume `dendenshop_data`. Pada Mode 3, database MySQL disimpan di named volume `dendenshop_mysql_data`.

## Mode Development Docker (Hot Reload tanpa Rebuild)

Cocok saat aktif mengubah kode di macOS maupun Linux VPS (sudah termasuk `ffmpeg` & UID `1001` yang sama dengan produksi sehingga volume upload `dendenshop_data` aman saat pindah dev ↔ prod):

```bash
npm run docker:dev        # Mode 1: MySQL host/eksternal
npm run docker:dev:ext    # Mode 2: Container MySQL lain (mis. laravel_mysql)
npm run docker:dev:mysql  # Mode 3: Container MySQL 8 terisolasi
npm run docker:logs       # Lihat log container
npm run docker:down       # Hentikan container dev
```

Rebuild hanya diperlukan saat `package.json`, `package-lock.json`, atau `Dockerfile.dev` berubah:
```bash
npm run docker:dev:build
```

> Untuk server produksi publik di VPS, selalu gunakan `docker-compose.yml` (`npm run docker:prod` atau override MySQL yang sesuai), bukan mode dev.

## Development Lokal

```bash
cp .env.example .env
# Set DATABASE_URL="mysql://user:password@127.0.0.1:3306/dendenshop"
npm install
npm run db:setup
npm run dev
```

## Pengujian & Build

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
