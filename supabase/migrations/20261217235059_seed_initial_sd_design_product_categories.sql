INSERT INTO public.categories (name, slug, description, sort_order, is_active)
VALUES
 ('Stiker & Label','stiker-label','Identitas produk yang menempel kuat.',1,true),
 ('Kemasan & Packaging','kemasan-packaging','Kemasan yang membuat produk menonjol.',2,true),
 ('Kartu Nama','kartu-nama','Kesan profesional dalam genggaman.',3,true),
 ('Brosur & Flyer','brosur-flyer','Promosi yang mudah dibagikan.',4,true),
 ('Banner & Media Promosi','banner-media-promosi','Komunikasi visual untuk ruang Anda.',5,true),
 ('Buku & Agenda','buku-agenda','Cetakan untuk ide dan aktivitas.',6,true),
 ('Merchandise','merchandise','Produk custom untuk brand Anda.',7,true)
ON CONFLICT (slug) DO NOTHING;
