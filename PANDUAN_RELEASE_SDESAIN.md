# SDESAIN Percetakan — Panduan Pemeriksaan & Hosting

## Menjalankan di Windows

1. Pastikan Node.js LTS terpasang (Node 20 atau lebih baru direkomendasikan).
2. Buka folder proyek ini di Antigravity / VS Code.
3. Salin `.env.example` menjadi `.env` jika belum ada.
4. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dari project Supabase SDESAIN-CMS. Isi hanya nilai browser-safe. Jangan pernah menaruh `service_role` atau secret key di sini.
5. Jalankan `MULAI_SDESAIN_WINDOWS.bat`, atau melalui terminal:

   ```powershell
   npm install
   npm run dev
   ```

6. Buka alamat `http://localhost:5173` yang ditampilkan Vite.

## Pemeriksaan sebelum hosting

Jalankan:

```powershell
npm run typecheck
npm test
npm run build
```

Build produksi berada di folder `dist/`. Upload **isi** folder `dist/`, bukan source project, ke `public_html` pada hosting Apache/cPanel. Pastikan file tersembunyi `.htaccess` ikut terunggah agar URL React Router dapat di-refresh.

## Konfigurasi yang wajib sebelum toko menerima pesanan

- Isi nama usaha, alamat, email, jam operasional, nomor WhatsApp, tautan sosial, dan rekening resmi di Admin > CMS & Konten.
- Masukkan gambar produk, spesifikasi, harga, minimum order, dan publikasikan produk setelah diverifikasi.
- Atur seluruh tarif sticker dan large format. Aktifkan `pricing_confirmed` hanya setelah tarif benar-benar disahkan.
- Konfirmasi ongkir dan metode pengiriman. Jangan menganggap ongkir nol sebagai tarif final.
- Uji pesanan percobaan, unggah desain, status pesanan, dan pelacakan sebelum menerima pelanggan.
- Checkout online yang menyimpan pesanan membutuhkan Turnstile dan Supabase Edge Function `create-guest-order` yang dikonfigurasi di server. Sampai itu siap, gunakan alur konsultasi/WhatsApp yang ditampilkan aplikasi; jangan mengiklankan pembayaran gateway aktif.
- Integrasi pembayaran Midtrans/Xendit belum boleh dianggap aktif sampai backend callback/webhook diverifikasi.
- Aktifkan leaked password protection di Supabase Auth dan pastikan admin_users berisi akun admin yang benar.

## Keamanan

- `.env` sudah diabaikan oleh Git. Jangan menghapus aturan ini.
- `VITE_*` akan terlihat oleh browser; hanya masukkan URL dan publishable/anon key.
- Simpan `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, dan credential gateway hanya sebagai secrets server-side / Edge Function.
- Jangan pernah membagikan ZIP proyek yang berisi `.env`.
- Buat backup database dan simpan salinan source sebelum rilis.

## Catatan status

Paket source tidak menyertakan `.env`, `node_modules`, atau `.git`. Instal dependensi dan masukkan konfigurasi environment milik Anda sebelum menjalankan build. Fitur yang memerlukan konfigurasi eksternal (domain, Turnstile, gateway, kontak dan tarif resmi) harus diuji pada akun layanan pemilik sebelum dinyatakan siap menerima transaksi.
