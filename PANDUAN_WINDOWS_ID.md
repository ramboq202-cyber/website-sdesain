# Panduan Menjalankan SDESAIN Percetakan di Windows

## 1. Persiapan
- Instal Node.js versi LTS (disarankan Node.js 22 LTS).
- Buka folder `website-sdesain` di Antigravity IDE.
- Buka Terminal → New Terminal (PowerShell).

## 2. Siapkan konfigurasi Supabase
Salin `.env.example` menjadi `.env`, lalu isi nilai dari proyek Supabase SDESAIN-CMS:

```env
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_WHATSAPP_NUMBER=
VITE_TURNSTILE_SITE_KEY=
```

Gunakan URL dan publishable/anon key yang memang disediakan untuk frontend. Jangan pernah menaruh `service_role` key, password database, atau secret Edge Function di variabel `VITE_`.

Jika `.env` lama sudah ada di folder proyek lokal, jangan menimpanya. Simpan salinan cadangan secara privat.

## 3. Instal dependensi
Jalankan dari folder yang berisi `package.json`:

```powershell
npm install
```

Tunggu sampai selesai. Folder `node_modules` dibuat ulang secara lokal dan tidak perlu dikirim ke ZIP atau GitHub.

## 4. Jalankan website

```powershell
npm run dev
```

Buka alamat `Local` yang muncul di terminal, biasanya `http://localhost:5173`.
Jangan tutup terminal selama server digunakan.

## 5. Pemeriksaan sebelum rilis

```powershell
npm run typecheck
npm test
npm run build
```

Hasil produksi dibuat di folder `dist/`. Untuk melihat hasil build secara lokal:

```powershell
npm run preview
```

## 6. Catatan penting
- Jangan menghapus atau mereset database Supabase untuk mengatasi error aplikasi.
- Jangan mengaktifkan produk atau tarif sebelum harga komersial SDESAIN dikonfirmasi.
- Integrasi pembayaran gateway belum aktif hanya karena pilihan pembayaran tampil di checkout. Aktifkan setelah backend dan webhook gateway disiapkan serta diuji.
- Checkout tamu otomatis memerlukan konfigurasi Cloudflare Turnstile dan Supabase Edge Function sesuai `docs/GUEST_CHECKOUT_SETUP.md`.
- Sebelum upload ke hosting, pastikan domain, environment variables produksi, redirect SPA, dan kebijakan Storage/RLS sudah diperiksa.
