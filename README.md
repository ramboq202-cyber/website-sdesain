# SDESAIN Percetakan — Development Toolkit

Toolkit dokumentasi dan agent skills untuk melanjutkan website SDESAIN yang sudah ada.
**Toolkit ini tidak membangun ulang website dan tidak mengubah kode aplikasi.**

## Prinsip kerja
1. Audit repository dan seluruh file sebelum mengubah apa pun.
2. Pertahankan fitur, konten, struktur, dan tampilan yang sudah berjalan kecuali ada persetujuan.
3. Jangan menebak stack, schema database, environment variable, atau perilaku aplikasi.
4. Perubahan kecil, terukur, mudah diuji, dan mudah di-rollback.
5. Jangan pernah memasukkan secret, service-role key, PIN admin, token, atau kredensial ke Git.
6. Jangan mengubah logo resmi SDESAIN: gunakan `logo-horizontal.webp` dan `logo-bulat.webp` apa adanya jika tersedia.

## Isi toolkit
- `.github/skills/frontend-design/SKILL.md`
- `.github/skills/supabase-development/SKILL.md`
- `.github/skills/code-review/SKILL.md`
- `.github/skills/website-testing/SKILL.md`
- `docs/development-guide.md`
- `docs/architecture/project-baseline.md`
- `docs/security/supabase-security-checklist.md`
- `docs/quality/release-checklist.md`

## Cara memasang
Ekstrak ZIP ke folder root repository `website-sdesain`, lalu commit dan push.
Jika GitHub web editor digunakan, unggah struktur folder dan file sesuai path di atas.

## Yang sengaja belum disertakan
Belum ada `package.json`, framework, workflow CI, konfigurasi Playwright, atau deployment workflow karena isi repository masih kosong dan stack website yang benar belum diaudit. Menambahkan konfigurasi tersebut sekarang berisiko memilih teknologi yang salah atau menimpa project yang sebenarnya.