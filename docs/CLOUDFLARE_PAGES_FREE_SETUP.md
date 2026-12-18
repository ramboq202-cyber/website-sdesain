# Deploy SDESAIN ke Cloudflare Pages (Free)

Panduan sementara menggunakan alamat gratis `*.pages.dev`. Domain sendiri dapat disambungkan nanti.

## Status dan batasan

- Repository: `ramboq202-cyber/website-sdesain`
- Branch pengembangan: `feat/sdesain-commerce-readiness`
- Framework: React + Vite + TypeScript
- Build command: `npm run build`
- Build output: `dist`
- Node.js: gunakan versi 20 atau 22 LTS pada pengaturan build.
- CI terakhir yang diverifikasi pada persiapan Cloudflare: workflow deployment fallback lulus. Setiap commit baru tetap harus menunggu CI-nya sendiri.

## Buat project Cloudflare Pages

1. Masuk ke https://dash.cloudflare.com/ dan buka **Workers & Pages**.
2. Pilih **Create application** → **Pages** → **Connect to Git**.
3. Hubungkan GitHub dan pilih repository `ramboq202-cyber/website-sdesain`.
4. Untuk publikasi awal dari branch yang sudah diuji, set Production branch menjadi `feat/sdesain-commerce-readiness`. Jangan pilih `main` karena perubahan belum digabung ke sana.
5. Framework preset: **Vite**.
6. Build command: `npm run build`.
7. Build output directory: `dist`.
8. Root directory: kosongkan (root repository).
9. Simpan konfigurasi lalu deploy.

Cloudflare Pages akan membuat URL sementara seperti `nama-project.pages.dev`. Simpan URL itu untuk konfigurasi Turnstile dan pengujian.

## Environment variables

Tambahkan pada **Settings → Environment variables → Production** dan Preview jika dibutuhkan. Jalankan ulang deployment setelah mengubah variabel.

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://nbhgdyhcjcblbrzeyqiy.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key dari Supabase Dashboard → Project Settings → API Keys |
| `VITE_WHATSAPP_NUMBER` | `6285721779589` |
| `VITE_TURNSTILE_SITE_KEY` | Kosongkan sementara sampai Turnstile dibuat |

Nilai dengan prefix `VITE_` masuk ke bundle browser. Hanya masukkan URL dan publishable/anon key yang memang dirancang untuk penggunaan publik. **Jangan masukkan** service role key, database password, Turnstile secret, atau password admin ke Cloudflare Pages frontend variables.

## Checkout sementara

Jika `VITE_TURNSTILE_SITE_KEY` kosong, checkout tetap meneruskan rincian permintaan ke WhatsApp. Halaman memberi tahu pelanggan bahwa permintaan belum tersimpan di dashboard Admin. Jangan klaim bahwa order sudah masuk ke database.

Agar checkout menyimpan pesanan:
- Buat widget Cloudflare Turnstile dan masukkan Site Key ke `VITE_TURNSTILE_SITE_KEY`.
- Deploy Supabase Edge Function `create-guest-order`.
- Set Edge Function secrets `ALLOWED_ORIGIN` dengan origin Pages tepat (mis. `https://nama-project.pages.dev`) dan `TURNSTILE_SECRET_KEY`.
- Pastikan runtime Supabase memiliki `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`.
- Terapkan migration guest order setelah meninjau drift database dan melakukan backup.
- Terapkan migration katalog setelah verifikasi isi dan foto produk.
- Uji pesanan sampai muncul di Admin Orders.

**Catatan:** migration katalog menyiapkan produk sebagai draft (tidak dipublikasikan) sampai foto asli dan informasi produk siap. Gambar contoh yang diunggah di chat belum otomatis masuk ke GitHub repository.

## Tes sebelum mengumumkan website

- Buka beranda dan semua menu pada desktop serta ponsel.
- Buka langsung `/produk`, `/keranjang`, `/checkout`, dan `/admin`, lalu refresh.
- Pastikan logo dan gambar tidak 404.
- Pastikan katalog memuat data yang benar dari Supabase.
- Uji login Admin dan hak akses.
- Uji checkout WhatsApp dan pastikan pesan berisi detail yang benar.
- Jika checkout tersimpan diaktifkan, lakukan pesanan percobaan dan cek Admin Orders.
- Periksa browser console dan network untuk error.
- Aktifkan SSL (otomatis pada pages.dev).

## Catatan rilis

Deployment dari Git branch dapat berjalan otomatis setelah koneksi Git dibuat. Sebelum memilih production branch dan menekan Save/Deploy, pastikan Anda memang ingin branch pengembangan ini menjadi situs yang terlihat publik. Jangan aktifkan checkout database sampai migration, Edge Function, dan secrets selesai diuji.
