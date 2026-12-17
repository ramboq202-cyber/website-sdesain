# Checklist Keamanan Supabase

- [ ] Tidak ada service-role key, DB password, token, atau admin PIN di repository.
- [ ] Environment variables didokumentasikan dengan nama dan tujuan, tanpa nilai rahasia.
- [ ] RLS aktif pada tabel yang dapat diakses melalui client API.
- [ ] Policy diuji untuk anon, user biasa, dan admin.
- [ ] Aksi admin diverifikasi server-side.
- [ ] Draft CMS tidak dapat dibaca publik.
- [ ] Storage bucket dan object policy membatasi upload/read sesuai kebutuhan.
- [ ] Upload membatasi MIME type, ukuran, kepemilikan, dan nama file.
- [ ] Input dan konten HTML dirender dengan aman.
- [ ] Error tidak membocorkan credential atau detail internal.
- [ ] Audit log tidak menyimpan secret atau data sensitif yang tidak diperlukan.
- [ ] Migrasi memiliki backup dan rencana rollback.