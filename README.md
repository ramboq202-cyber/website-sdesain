# SDESAIN Percetakan — E-Commerce & CMS Platform

Platform e-commerce percetakan full-stack untuk **SDESAIN Percetakan** (`sdesainpercetakan.com`) menggunakan React, TypeScript, Vite, React Router, Framer Motion, dan Supabase (`sdesainpercetakan`).

## Fitur Utama

### Website Publik
- **Homepage Futuristik** (`/`): Announcement bar CMS, hero carousel dinamis dengan CTA `START YOUR ORDER`, trust strip, kategori produk, layanan percetakan, produk pilihan, alur proses produksi, keunggulan SDESAIN, portfolio, testimoni, artikel blog terbaru, FAQ accordion, dan CTA kontak.
- **Katalog Produk** (`/produk`): Pencarian, filter kategori (mendukung URL query `?kategori=...`), urutan, badge produk, dan tautan kalkulator custom.
- **Detail Produk** (`/produk/:id`): Galeri multi-foto (`product_images`), varian/ukuran/bahan/finishing, estimasi harga real-time, unggah file desain (privat ke Supabase Storage `design-files` untuk akun login, maks 25 MB), opsi minta bantuan desain, produk terkait, tombol Tambah ke Keranjang & Pesan Sekarang.
- **Kalkulator Cetak Custom** (`/custom`):
  - **Kalkulator Stiker & Label**: Mode per lembar / per pcs, kalkulasi otomatis kapasitas lembar dengan rotasi terbaik, jenis stiker (die cut / kiss cut / roll), bahan, opsi cetak, finishing, cutting, MOQ, dan diskon volume.
  - **Kalkulator Large Format**: Banner flexi, sticker meteran, vinyl outdoor, backlit, luas otomatis (m²), minimum area, finishing, dan diskon volume.
  - Tarif awal bersifat **konfigurasi sementara (draft / Rp 0)** sehingga tidak mengarang harga komersial; seluruh tarif dapat diperbarui langsung oleh admin melalui Dashboard tanpa mengubah kode.
- **Keranjang Belanja** (`/keranjang`): Edit jumlah dengan batas minimum order, catatan desain, validasi kode kupon via RPC `validate_coupon_public`.
- **Checkout** (`/checkout`): Informasi pelanggan, alamat pengiriman, pilihan kurir (`shipping_config`), pilihan pembayaran (Transfer Manual / QRIS / Bayar di Outlet — siap integrasi Midtrans/Xendit tanpa simulasi lunas), integrasi opsional Turnstile + Edge Function `create-guest-order`, serta ringkasan WhatsApp **hanya jika** nomor resmi telah dikonfigurasi.
- **Lacak Pesanan** (`/lacak-pesanan`): Verifikasi nomor pesanan + 4 digit terakhir WhatsApp via RPC aman `track_order_public`.
- **Akun Pelanggan** (`/akun`): Supabase Auth login/daftar, edit profil, riwayat pesanan pribadi, unggah bukti pembayaran ke bucket privat `payment-proofs`.
- **Halaman CMS & Legal**: `/portfolio`, `/blog`, `/blog/:slug`, `/tentang-kami`, `/outlet`, `/faq`, `/kontak`, `/pembayaran`, `/ulasan-komplain`, `/wishlist`, `/privasi`, `/syarat-ketentuan`.

### Dashboard Admin (`/admin`)
Diproteksi oleh Supabase Auth dan verifikasi role aktif di tabel `public.admin_users` (`owner`, `admin`, `staff`) serta PostgreSQL RLS:
- **Dashboard**: Pendapatan terverifikasi (hanya `payment_status = 'paid'`), total pesanan, menunggu pembayaran, dalam produksi, selesai, grafik status pesanan, dan transaksi terbaru.
- **Produk & Kategori**: CRUD penuh, unggah foto ke `product-images`, varian & tambahan harga, publish/draft.
- **Kalkulator & Harga**: Editor langsung `calculator_config` (ukuran lembar, bahan, harga/lembar, harga/pcs, harga/m², finishing, status konfirmasi tarif).
- **Pesanan**: Pencarian, filter status, update status produksi & pembayaran manual, input kurir/nomor resi (`shipments`), riwayat status (`order_status_history`), log aktivitas, ekspor CSV.
- **Pelanggan**: Ringkasan data pelanggan dari pesanan.
- **Pembayaran & Ongkir**: Kelola rekening transfer manual, kesiapan Midtrans/Xendit, dan metode pengiriman.
- **Promo & Kupon**: CRUD promosi persentase/nominal dan kode kupon.
- **CMS & Konten**: Announcement bar, hero & carousel, kontak/WhatsApp resmi, umum & SEO, blog, portfolio, FAQ, moderasi testimoni, dan outlet.
- **User & Log**: Daftar admin aktif & 50 log aktivitas terbaru (`activity_logs`).

## Aset Brand Resmi
Disimpan tanpa modifikasi di `public/assets/brand/`:
- `logo-horizontal.webp` — header & footer
- `logo-bulat.webp` — favicon, apple-touch-icon, dan avatar

Diperiksa otomatis saat `npm run build` oleh `scripts/verify-brand-assets.mjs`.

## Environment Variables
Salin `.env.example` ke `.env` (jangan pernah commit `.env` ke GitHub atau menaruh `service_role` key):

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<sb_publishable_...>
VITE_WHATSAPP_NUMBER=
VITE_TURNSTILE_SITE_KEY=
```

## Perintah Pengembangan

```bash
npm install
npm run dev        # Jalankan server lokal
npm run typecheck  # Validasi TypeScript
npm test           # Jalankan unit test (Vitest)
npm run build      # Build produksi + verifikasi aset logo
```

## Status Database & Migrasi Supabase
Project: `sdesainpercetakan` (`nbhgdyhcjcblbrzeyqiy`)

Migrasi yang diterapkan:
- `20261218010000_secure_guest_order_creation.sql`
- `20261218020000_seed_stiker_label_catalog.sql` (draft, tanpa harga fiktif)
- `20261223010000_platform_grants_storage_and_helpers.sql` (`blog_categories`, bucket privat `design-files` & `payment-proofs`, scoped `GRANT`, `public_read_safe_system_settings`, RPC `track_order_public` & `validate_coupon_public`, indeks performa, default `system_settings`)

## Catatan Deployment (`sdesainpercetakan.com`)
- Build output: `dist/`
- SPA fallback tersedia di `public/.htaccess` (Apache/Hostinger) dan `public/_redirects` (Cloudflare Pages).
- Panduan tambahan tersedia di `docs/CLOUDFLARE_PAGES_FREE_SETUP.md`, `docs/DEPLOYMENT_SHARED_HOSTING.md`, dan `docs/GUEST_CHECKOUT_SETUP.md`.
- Pastikan **Leaked Password Protection** diaktifkan pada Supabase Dashboard → Authentication → Settings.

## Release & Hosting
Lihat `PANDUAN_RELEASE_SDESAIN.md` untuk menjalankan proyek di Windows, pemeriksaan sebelum rilis, konfigurasi operasional wajib, dan upload folder `dist/` ke Hostinger/cPanel. File `.env` tidak disertakan dalam paket source; buat dari `.env.example` dan isi hanya konfigurasi browser-safe.
