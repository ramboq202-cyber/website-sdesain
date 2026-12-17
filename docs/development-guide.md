# Panduan Pengembangan SDESAIN Percetakan

## Tujuan
Melanjutkan website yang sudah ada secara aman. Fokus utama: storefront, katalog, pemesanan, integrasi Supabase, dan dashboard admin.

## Aturan perubahan
- Audit dulu; jangan langsung mengganti struktur proyek.
- Jangan menghapus fitur atau data yang sudah ada.
- Buat backup/branch sebelum perubahan besar.
- Satu perubahan memiliki satu tujuan dan bukti pengujian.
- Jangan commit file `.env`, credential, PIN admin, atau data pelanggan.
- Jangan menyatakan selesai sebelum build/test yang relevan benar-benar dijalankan.

## Alur kerja standar
1. Baca README, manifest, source, konfigurasi hosting, dan migrations.
2. Buat peta halaman, komponen, tabel, auth, storage, dan integrasi.
3. Catat baseline: fitur yang berjalan, bug, dan risiko.
4. Ajukan rencana perubahan untuk persetujuan.
5. Implementasikan perubahan sekecil mungkin pada branch terpisah.
6. Jalankan lint, build, unit, dan browser tests yang tersedia.
7. Tinjau diff, aksesibilitas, keamanan, dan tampilan mobile.
8. Buat PR atau ringkasan commit dengan daftar perubahan dan hasil tes.

## Prioritas produk
- Storefront dan katalog produk.
- Kalkulator harga stiker dan large format.
- Upload desain / permintaan desain.
- Alur order dan status pesanan.
- CMS blog, halaman, galeri/testimoni, dan announcement bar.
- Admin privat dengan autentikasi dan otorisasi server-side.
- Notifikasi sukses/gagal ketika menyimpan atau publish.

## Informasi yang harus ditemukan dari repo
- Framework dan versi runtime.
- Package manager dan scripts.
- Entry point dan route map.
- Cara konfigurasi environment.
- Supabase client, schema/migrations, RLS, storage.
- Hosting/deployment target.
- Test framework yang sudah ada.

## Catatan desain
Gunakan palet brand sebagai referensi, bukan alasan untuk merombak halaman tanpa persetujuan: `#0B1028`, `#1E2A78`, `#2DE2E6`, `#B7F7F8`, `#F4FEFF`. Logo resmi harus dipakai apa adanya.