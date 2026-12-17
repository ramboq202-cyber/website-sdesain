# SDESAIN Percetakan Website — Design Specification

**Tanggal:** 2026-12-18  
**Repository:** `ramboq202-cyber/website-sdesain`  
**Branch kerja:** `feat/sdesain-website-foundation`

## Intent
Membangun website toko percetakan online SDESAIN yang siap dikembangkan menjadi layanan pemesanan nyata. Pengunjung dapat menemukan produk, memahami pilihan cetak, melihat portofolio, dan memulai pemesanan. Admin nantinya mengelola katalog, pesanan, dan konten secara privat.

## Referensi visual
Gambar showcase yang diberikan pengguna menjadi acuan utama: header putih ringkas; hero lebar dengan komposisi teks di kiri dan foto produk cetak di kanan; trust strip; kategori; promosi; portfolio; area keunggulan dan konsultasi; footer navy. Halaman katalog menggunakan kategori/filter dan grid kartu; detail produk memakai galeri dan panel opsi; admin memakai sidebar gelap, statistik, grafik, dan tabel. Layout harus responsif pada desktop, tablet, dan ponsel.

## Brand constraints
- Warna: `#0B1028`, `#1E2A78`, `#2DE2E6`, `#B7F7F8`, `#F4FEFF`.
- Gunakan file logo asli yang diberikan pengguna; jangan menggambar ulang, recolor, crop, stretch, atau mengubah proporsinya.
- Logo horizontal untuk header/footer; logo bulat untuk favicon/avatar.
- Bahasa antarmuka: Bahasa Indonesia.
- Hindari foto stok yang tidak relevan; gunakan aset percetakan yang sesuai dan tandai konten contoh sebagai data demo.

## Stack yang diminta
React, Vite, TypeScript, Supabase/PostgreSQL, Framer Motion, Lucide icons. Repository saat ini sudah memakai React 19, Vite 7, TypeScript 5.9, React Router 7, Supabase JS 2, Framer Motion 12, dan lucide-react. Pertahankan stack yang sudah ada kecuali ada alasan teknis yang terbukti.

## Pendekatan yang dipilih
1. **Bangun semua fitur sekaligus:** ditolak karena checkout, pembayaran, otorisasi, database, dan admin saling bergantung; risiko membuat placeholder yang tampak aktif tetapi tidak aman.
2. **Bangun frontend statis dahulu tanpa arsitektur data:** cepat untuk visual, tetapi berisiko mengunci model produk/varian yang tidak memadai.
3. **Bangun bertahap dengan kontrak data dan status fitur yang jujur (dipilih):** mulai dari fondasi visual dan storefront; lanjutkan varian/keranjang/checkout; kemudian integrasi Supabase, auth/RLS, admin, dan QA. Tiap fase menghasilkan bagian yang dapat diuji, tanpa mengklaim integrasi belum tersedia.

## Goals
- Tampilan dekat dengan referensi dan konsisten dengan identitas SDESAIN.
- Navigasi seluruh halaman jelas; tidak ada tautan atau tombol palsu.
- Produk mendukung galeri dan model varian/kombinasi yang dapat diperluas.
- Harga, stok, order, dan hak akses tidak hanya dipercaya dari frontend.
- Admin privat dengan role dan RLS yang benar.
- Status pengujian dinyatakan LULUS, GAGAL, atau BELUM DAPAT DIUJI berdasarkan bukti.

## Non-goals / anti-goals
- Tidak mengaktifkan payment gateway, WhatsApp API, email, atau shipping API tanpa kredensial dan konfigurasi yang sah.
- Tidak mengisi data bisnis resmi, harga final, alamat outlet, nomor telepon, atau email dengan tebakan.
- Tidak menampilkan kontrol admin sebagai fitur aktif sebelum auth dan otorisasi server-side tersedia.
- Tidak menghapus schema Supabase atau source yang ada tanpa audit dan persetujuan.
- Tidak mengubah logo dan tidak menyalin identitas website referensi pihak lain.

## Current repository findings
- Repository telah memiliki fondasi React/Vite/TypeScript dan rute dasar.
- Header dan footer masih memakai wordmark teks, bukan aset logo asli.
- Halaman Home menggunakan ilustrasi CSS generik; katalog dan detail produk menggunakan data contoh lokal.
- Rute tambahan sebagian besar memakai ContentPage generik.
- Admin saat ini hanya layar persiapan, bukan dashboard CRUD atau autentikasi.
- Supabase client memakai `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`; belum ada bukti schema/migrations atau RLS yang dapat diaudit.
- CI workflow menjalankan npm install, typecheck, dan build. Perlu periksa hasil Actions sebelum mengandalkan statusnya.

## Architecture decisions
- Pertahankan struktur React/Vite yang ada dan refactor secara bertahap.
- Pisahkan komponen layout, halaman, data demo, domain produk/varian, dan adapter Supabase.
- Tandai data contoh secara eksplisit; data demo tidak boleh dianggap sebagai harga/stok produksi.
- Gunakan route-specific pages untuk halaman utama, katalog, detail, portfolio, blog, outlet, FAQ, kontak, akun, checkout, tracking, dan admin.
- Model varian harus mendukung beberapa atribut, kombinasi, SKU, stok, minimum order, dan harga; kombinasi menjadi identitas baris keranjang yang berbeda.
- Checkout dan pembayaran hanya dianggap aktif setelah validasi server-side, penyimpanan order, dan alur status diuji.
- Semua tabel publik yang terekspos melalui Supabase harus dilindungi RLS; admin actions divalidasi di server/database.
- Simpan aset brand di `public/assets/brand/` dengan nama `logo-horizontal.webp` dan `logo-bulat.webp` setelah file biner berhasil ditambahkan.

## Phases
1. **Visual foundation & storefront:** logo, header/footer, home, katalog, detail produk, responsivitas, aksesibilitas dasar.
2. **Product configurator & cart:** galeri, opsi/varian, kombinasi harga, minimum order, quantity, cart persistence, wishlist.
3. **Supabase data & customer flow:** verifikasi schema, migrations, RLS, storage, auth, checkout/order/tracking; payment integration only when credentials exist.
4. **Admin CMS & operations:** protected auth/roles, CRUD produk/kategori/varian/media, pesanan, pembayaran, produksi/pengiriman, konten, laporan, audit log.
5. **QA & release:** tests, responsive checks, security review, build, deployment configuration, handover.

## Acceptance criteria
- Brand assets displayed without distortion.
- Home and primary storefront pages visually follow the supplied reference at desktop and mobile breakpoints.
- All visible links lead to relevant implemented routes or are clearly disabled with an explanation.
- Product variant selection updates the chosen combination and price; distinct combinations remain distinct cart lines.
- No secrets in client bundle or repository.
- Supabase RLS and admin access tests pass before admin is declared operational.
- Production build and available automated tests pass; untestable integrations are explicitly reported.
