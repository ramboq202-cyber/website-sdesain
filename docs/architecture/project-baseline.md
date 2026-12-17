# SDESAIN — Project Baseline

## Status awal yang diketahui
- Repository: `ramboq202-cyber/website-sdesain`
- Default branch: `main`
- Saat terakhir diperiksa, repository kosong (size 0; file README/package/index tidak ditemukan).
- Karena itu framework, struktur source, scripts, dan test runner belum dapat dipastikan.

## Riwayat konteks (wajib diverifikasi)
- Website publik: Sdesain Percetakan.
- Produk utama: stiker dan layanan percetakan.
- Fitur yang pernah direncanakan: katalog, kalkulator harga, upload desain, permintaan desain, checkout/order, CMS blog/halaman, galeri/testimoni, announcement bar, admin privat.
- Supabase project pernah disebut `SDESAIN-CMS`.
- Tabel yang pernah dibahas: `cms_activity_logs`, `cms_blog_categories`, `cms_blog_posts`, `cms_pages`; function `cms_is_admin`.
- Referensi tersebut bukan bukti bahwa schema live saat ini sama.

## Keputusan yang belum boleh diasumsikan
- Framework / bahasa / bundler.
- Bentuk database terkini dan RLS.
- Mekanisme autentikasi admin.
- Payment gateway dan metode pembayaran aktif.
- Hosting dan pipeline deployment.
- Ketersediaan source website terbaru di luar repository.

## Langkah baseline berikutnya
1. Temukan source website terbaru yang benar.
2. Masukkan source ke repo tanpa menghapus versi kerja.
3. Audit struktur dan dokumentasikan stack.
4. Cocokkan schema Supabase dan migrasi.
5. Baru pilih konfigurasi lint, build, Playwright, dan CI yang sesuai.