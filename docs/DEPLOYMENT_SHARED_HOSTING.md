# Deployment SDESAIN Percetakan — Shared Hosting / cPanel

Dokumen ini menyiapkan deployment untuk hosting statis berbasis Apache/cPanel. Belum ada deployment atau perubahan production yang dilakukan.

## Build aplikasi

- Framework: React + Vite + TypeScript.
- Perintah build: `npm ci` lalu `npm run build`.
- Folder hasil build: `dist/`.
- Folder yang diunggah ke hosting: **isi folder `dist/`**, bukan folder source repository.
- Entry SPA: `index.html`.
- File `public/.htaccess` akan disalin Vite ke `dist/.htaccess` untuk fallback route React Router di Apache.
- File `public/_redirects` disediakan untuk platform statis yang mendukung format redirect tersebut.

## Variabel build

Atur sebelum menjalankan build. Vite memasukkan nilai `VITE_*` ke bundle browser; hanya isi dengan nilai yang memang aman untuk publik.

- `VITE_SUPABASE_URL`: URL project Supabase.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: publishable key Supabase (atau legacy anon key jika project masih memakainya).
- `VITE_WHATSAPP_NUMBER`: nomor WhatsApp bisnis dalam format internasional angka saja, tanpa tanda +.
- `VITE_TURNSTILE_SITE_KEY`: Site Key Turnstile untuk checkout tersimpan. Kosong berarti checkout hanya meneruskan permintaan melalui WhatsApp.

**Jangan pernah memasukkan** `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, password admin, token, atau secret lain ke variabel `VITE_*`, file frontend, atau repository.

## Upload ke cPanel / Apache

1. Jalankan build dari root repository pada versi branch/release yang sudah diuji.
2. Buka folder `dist/` dan pastikan ada `index.html`, `assets/`, serta `.htaccess`.
3. Upload **isi** folder `dist/` ke document root domain (umumnya `public_html/`).
4. Pastikan file tersembunyi `.htaccess` ikut terunggah. Aktifkan mod_rewrite pada Apache jika fallback route tidak bekerja.
5. Aktifkan SSL/HTTPS pada domain.
6. Uji halaman Beranda, Katalog, Detail Produk, Keranjang, Checkout, login Admin, dan refresh langsung pada URL seperti `/produk` serta `/admin`.

## Supabase dan checkout

Konfigurasi frontend Supabase saja tidak mengaktifkan pemesanan tersimpan. Sebelum mengaktifkannya:

1. Review drift migration database dan backup database.
2. Terapkan migration guest checkout dan katalog pada project yang benar setelah persetujuan pemilik.
3. Deploy Edge Function `create-guest-order` dengan JWT verification sesuai rancangan fungsi (verifikasi Turnstile dilakukan di dalam fungsi).
4. Set secret Edge Function: `ALLOWED_ORIGIN` tepat sama dengan origin HTTPS website, `TURNSTILE_SECRET_KEY`, dan pastikan Supabase menyediakan `SUPABASE_URL` serta `SUPABASE_SERVICE_ROLE_KEY` untuk runtime.
5. Daftarkan domain website di Cloudflare Turnstile dan gunakan Site Key sebagai `VITE_TURNSTILE_SITE_KEY` saat build.
6. Uji pesanan percobaan dan verifikasi pesanan muncul di Admin Orders.

Saat checkout online belum diaktifkan, tombol checkout tetap mengirim rincian melalui WhatsApp dan memberi tahu pelanggan bahwa permintaan belum tersimpan di dashboard Admin. Jangan mengiklankan alur ini sebagai pembayaran online.

## Release gate

- [ ] Build `npm ci && npm run build` berhasil.
- [ ] Tidak ada secret di source atau bundle.
- [ ] Environment produksi sudah diisi.
- [ ] Gambar produk dan logo ada pada lokasi yang benar.
- [ ] Supabase Auth/Admin diuji pada domain produksi.
- [ ] Katalog dan detail produk diuji di perangkat desktop dan ponsel.
- [ ] Checkout WhatsApp diuji; checkout tersimpan diuji jika diaktifkan.
- [ ] Fallback route bekerja setelah refresh langsung.
- [ ] HTTPS aktif dan tidak ada mixed content.
- [ ] Backup dan rollback versi sebelumnya tersedia.

## Status saat dokumen dibuat

CI pada branch `feat/sdesain-commerce-readiness` berhasil. Namun migrasi katalog/guest checkout dan Edge Function belum diterapkan ke Supabase production. Gambar yang diunggah dalam percakapan sudah disiapkan sebagai paket aset terpisah; aset harus dimasukkan ke `public/assets/products/` sebelum publikasi katalog dengan gambar tersebut.
