# Security Hardening & Operations — DenDenShop

Dokumen ini merangkum kontrol keamanan yang diterapkan pada DenDenShop serta checklist wajib saat deploy ke produksi publik.

## Kontrol Keamanan yang Aktif

1. **HTTP Security Headers & CSP (`next.config.ts`)**
   - `poweredByHeader: false` (menyembunyikan header `X-Powered-By`).
   - `Content-Security-Policy`: `default-src 'self'`, `script-src 'self' 'unsafe-inline'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self' https://wa.me`.
   - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `X-DNS-Prefetch-Control: off`.
   - `X-Robots-Tag: noindex, nofollow, noarchive` dan `Cache-Control: no-store` pada `/admin/*` dan `/bayar/*`.
   - `Strict-Transport-Security` aktif otomatis jika `FORCE_HSTS=true` (aktifkan saat berada di balik HTTPS).

2. **Autentikasi, Sesi & Proteksi Brute-Force**
   - Cookie sesi `HttpOnly`, `SameSite=Lax`, `Secure` otomatis pada HTTPS (`x-forwarded-proto: https`).
   - JWT `HS256` dengan validasi `issuer`, `audience`, dan `algorithms: ["HS256"]`.
   - Perbandingan password dummy `bcrypt` saat email admin tidak ditemukan (mengurangi risiko timing enumeration).
   - Rate limit login: maksimal **5 percobaan / 15 menit** per IP+email dan **12 / 15 menit** per IP (`429 Too Many Requests` + `Retry-After`).
   - Proteksi open-redirect pada parameter `?next=` lewat `sanitizeAdminNextPath`.

3. **Proteksi CSRF & Validasi Batas Input**
   - `assertSameOrigin` dijalankan di `src/proxy.ts` dan handler sensitif untuk seluruh request mutasi `/api/*` (`POST`, `PUT`, `PATCH`, `DELETE`), memblokir `Sec-Fetch-Site: cross-site` dan header `Origin`/`Referer` lintas domain (`403`).
   - Batas ukuran body JSON (`readJsonWithLimit`: 4 KB untuk login, 16 KB untuk order) menolak payload berlebih (`413`).
   - Seluruh input divalidasi dengan `zod` v4; harga dan total QRIS selalu dihitung ulang di server dari database.
   - Pengurangan stok atomik bersyarat (`stock: { gte: qty }`) mencegah overselling.

4. **Upload Gambar Aman & Anti-XSS**
   - Upload admin dibatasi rate limit (20 / 10 menit), ukuran maks. 3 MB/file, dan maks. 8 file/request.
   - Pemeriksaan **magic bytes** (`detectImageTypeFromBytes`) memverifikasi header file biner PNG, JPEG, GIF, atau WebP dan menolak spoof ekstensi/MIME (termasuk SVG/HTML yang menyamar).
   - File upload disimpan di luar `public/` dan disajikan lewat `/api/uploads/[filename]` dengan validasi basename, cek path traversal, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`, dan `Content-Security-Policy: default-src 'none'; img-src 'self'; sandbox`.
   - URL gambar eksternal menolak skema non-HTTP(S), karakter kontrol, dan kredensial tertanam (`user:pass@`).

5. **Perlindungan Privasi Invoice & Rate Limit Publik**
   - Kode invoice memakai 8 karakter kriptografis (`DDS-YYYYMMDD-XXXXXXXX`).
   - Endpoint publik `GET /api/orders/[invoiceCode]` menyamarkan nomor WhatsApp dan email pembeli (`maskPhone`, `maskEmail`), serta dibatasi **30 req/menit/IP**.
   - Pembuatan order (`POST /api/orders`) dibatasi **10 order / 10 menit / IP** dan konfirmasi WA dibatasi **10 req / 5 menit / IP**.

6. **Container Hardening (`docker-compose.yml`)**
   - Berjalan sebagai user non-root (`nextjs`), `security_opt: no-new-privileges:true`, `cap_drop: [ALL]`, `read_only: true`, `pids_limit: 200`, dan `tmpfs` terbatas (`noexec,nosuid,nodev`).
   - Hanya volume persisten `/app/data` yang writable.

## Checklist Produksi Publik

- [ ] Pasang reverse proxy HTTPS (Caddy / Nginx / Cloudflare Tunnel) dan set `FORCE_HSTS=true` serta `APP_ORIGIN=https://domain-anda.com`.
- [ ] Pastikan `SESSION_SECRET` acak minimal 32 byte (`openssl rand -hex 32`).
- [ ] Ganti `ADMIN_EMAIL` dan `ADMIN_PASSWORD` dengan password kuat & unik.
- [ ] Batasi port host container (`127.0.0.1:3000:3000`) bila memakai reverse proxy lokal.
- [ ] Jadwalkan backup berkala volume Docker `dendenshop_data` (`/app/data/dendenshop.db` dan `/app/data/uploads`).
- [ ] Jangan pernah meng-commit `.env` ke Git (sudah ada di `.gitignore`).
