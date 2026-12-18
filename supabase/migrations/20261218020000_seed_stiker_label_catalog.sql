-- Seed the first SDESAIN custom label catalog from the customer-provided catalog sheets.
-- Prices and minimum production quantities are intentionally not invented.
-- Images are stored in the public product-images bucket under the paths below.
-- Upload the matching WebP files before enabling the products on the live site.

with category as (
  select id from public.categories where slug = 'stiker-label' limit 1
), seeded as (
  insert into public.products
    (name, slug, short_description, description, pricing_type, availability, stock_type,
     min_order_qty, starting_price, cover_image_path, is_featured, is_published)
  values
    ('Stiker Label Custom – Desain Label', 'stiker-label-desain-label',
     'Stiker label custom untuk identitas toko, kemasan, dan produk. Pilih salah satu dari 24 referensi desain label.',
     'Contoh desain pada katalog: S1 sampai S24. Pelanggan dapat memilih kode desain dan mengirim nama toko, kontak, serta materi yang ingin dicantumkan. Desain dapat disesuaikan. Harga dan spesifikasi cetak dikonfirmasi oleh admin.',
     'quote', 'available', 'made_to_order', 1, null, 'catalog/stiker-label-custom.webp', true, true),
    ('Stiker Label Custom – Desain Koki', 'stiker-label-desain-koki',
     'Stiker label dengan pilihan ilustrasi karakter koki Sk1 sampai Sk20.',
     'Pilih kode karakter koki Sk1–Sk20 dari lembar katalog. Pelanggan dapat meminta perubahan gambar dan penyesuaian identitas toko. Harga dan spesifikasi cetak dikonfirmasi oleh admin.',
     'quote', 'available', 'made_to_order', 1, null, 'catalog/desain-koki-sk1-sk20.webp', false, true),
    ('Stiker Label Custom – Desain Snack', 'stiker-label-desain-snack',
     'Stiker label untuk produk makanan dan camilan dengan 16 referensi ilustrasi.',
     'Pilih kode desain snack 01–16 dari lembar katalog. Nama desain mengikuti gambar referensi, termasuk varian makanan yang ditampilkan. Harga dan spesifikasi cetak dikonfirmasi oleh admin.',
     'quote', 'available', 'made_to_order', 1, null, 'catalog/desain-snack-01-16.webp', false, true)
  on conflict (slug) do update set
    name = excluded.name,
    short_description = excluded.short_description,
    description = excluded.description,
    pricing_type = 'quote',
    starting_price = null,
    cover_image_path = excluded.cover_image_path,
    is_featured = excluded.is_featured,
    is_published = true,
    updated_at = now()
  returning id, slug
), linked as (
  insert into public.product_categories (product_id, category_id)
  select s.id, c.id from seeded s cross join category c
  on conflict (product_id, category_id) do nothing
  returning product_id
), option_groups as (
  select p.id as product_id, v.option_name, v.sort_order
  from public.products p
  join (values
    ('stiker-label-desain-label', 'Pilihan desain label', 1),
    ('stiker-label-desain-koki', 'Pilihan karakter koki', 1),
    ('stiker-label-desain-snack', 'Pilihan desain snack', 1)
  ) as v(slug, option_name, sort_order) on v.slug = p.slug
), inserted_options as (
  insert into public.product_options (product_id, name, option_type, is_required, sort_order)
  select g.product_id, g.option_name, 'select', true, g.sort_order
  from option_groups g
  where not exists (
    select 1 from public.product_options po
    where po.product_id = g.product_id and po.name = g.option_name
  )
  returning id, product_id
)
insert into public.product_option_values (option_id, label, value, price_delta, sort_order, is_active)
select po.id, x.label, lower(regexp_replace(x.label, '[^a-zA-Z0-9]+', '-', 'g')), 0, x.sort_order, true
from public.product_options po
join public.products p on p.id = po.product_id
cross join lateral (
  select 'S' || lpad(n::text, 0, '0') as label, n as sort_order
  from generate_series(1,24) n where p.slug = 'stiker-label-desain-label'
  union all
  select 'Sk' || n::text, n from generate_series(1,20) n where p.slug = 'stiker-label-desain-koki'
  union all
  select lpad(n::text, 2, '0'), n from generate_series(1,16) n where p.slug = 'stiker-label-desain-snack'
) x
where po.name in ('Pilihan desain label','Pilihan karakter koki','Pilihan desain snack')
and not exists (
  select 1 from public.product_option_values v
  where v.option_id = po.id and v.value = lower(regexp_replace(x.label, '[^a-zA-Z0-9]+', '-', 'g'))
);
