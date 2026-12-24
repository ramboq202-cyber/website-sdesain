-- SDESAIN Percetakan: Scoped table privileges, private storage buckets,
-- blog categories, safe public settings policy, coupon validation & order tracking RPCs.
-- Preserves all existing tables, RLS policies, and data.

-- 1. Tighten default anon privileges (no TRUNCATE, TRIGGER, REFERENCES on public tables)
do $$
declare
  r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('revoke truncate, trigger, references on table public.%I from anon', r.tablename);
  end loop;
end $$;

-- 2. Scoped table privileges for authenticated role (row visibility remains enforced by RLS)
grant select, insert, update, delete on table
  public.products,
  public.categories,
  public.product_categories,
  public.product_images,
  public.product_variants,
  public.product_options,
  public.product_option_values,
  public.pricing_rules,
  public.pricing_rule_versions,
  public.customer_addresses,
  public.carts,
  public.cart_items,
  public.wishlists,
  public.orders,
  public.order_items,
  public.order_status_history,
  public.payments,
  public.payment_events,
  public.refunds,
  public.shipments,
  public.production_jobs,
  public.design_files,
  public.design_approvals,
  public.pages,
  public.page_sections,
  public.blog_posts,
  public.portfolio_projects,
  public.faqs,
  public.outlets,
  public.banners,
  public.reviews,
  public.complaints,
  public.inventory,
  public.stock_movements,
  public.promotions,
  public.coupons,
  public.notifications,
  public.activity_logs,
  public.system_settings,
  public.profiles
to authenticated;

grant select, insert, update, delete on table public.admin_users to authenticated;

-- Public read grants for catalog and published CMS tables (RLS filters rows)
grant select on table
  public.products,
  public.categories,
  public.product_categories,
  public.product_images,
  public.product_variants,
  public.product_options,
  public.product_option_values,
  public.pages,
  public.page_sections,
  public.blog_posts,
  public.portfolio_projects,
  public.faqs,
  public.outlets,
  public.banners,
  public.reviews,
  public.system_settings
to anon;

-- 3. Harden admin_users RLS so only owners can insert/update/delete admin roles
drop policy if exists admin_all on public.admin_users;
drop policy if exists admin_users_self_or_admin_select on public.admin_users;
drop policy if exists admin_users_owner_write on public.admin_users;
drop policy if exists admin_users_owner_update on public.admin_users;
drop policy if exists admin_users_owner_delete on public.admin_users;

create policy admin_users_self_or_admin_select
on public.admin_users for select
to authenticated
using (user_id = (select auth.uid()) or private.is_admin());

create policy admin_users_owner_write
on public.admin_users for insert
to authenticated
with check (private.is_owner());

create policy admin_users_owner_update
on public.admin_users for update
to authenticated
using (private.is_owner())
with check (private.is_owner());

create policy admin_users_owner_delete
on public.admin_users for delete
to authenticated
using (private.is_owner());

-- 4. Allow public read of strictly non-sensitive system_settings keys only
drop policy if exists public_read_safe_system_settings on public.system_settings;
create policy public_read_safe_system_settings
on public.system_settings for select
to anon, authenticated
using (
  key = any (array[
    'announcement_bar',
    'homepage_config',
    'contact_public',
    'navigation_config',
    'calculator_config',
    'payment_instructions_public',
    'shipping_config',
    'seo_config',
    'site_general'
  ])
);

-- 5. Additive blog_categories table + optional FK on blog_posts
create table if not exists public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.blog_categories enable row level security;

drop trigger if exists trg_blog_categories_updated_at on public.blog_categories;
create trigger trg_blog_categories_updated_at
before update on public.blog_categories
for each row execute function public.set_updated_at();

alter table public.blog_posts
  add column if not exists category_id uuid references public.blog_categories(id) on delete set null;

drop policy if exists admin_all on public.blog_categories;
create policy admin_all on public.blog_categories for all
to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists public_read_blog_categories on public.blog_categories;
create policy public_read_blog_categories on public.blog_categories for select
to anon, authenticated using (is_active = true);

grant select on table public.blog_categories to anon;
grant select, insert, update, delete on table public.blog_categories to authenticated;

-- 6. Private Storage Buckets for customer design uploads & payment proofs
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'design-files',
    'design-files',
    false,
    26214400,
    array['image/jpeg','image/png','image/webp','application/pdf','application/postscript','image/svg+xml','application/zip','application/x-zip-compressed']
  ),
  (
    'payment-proofs',
    'payment-proofs',
    false,
    5242880,
    array['image/jpeg','image/png','image/webp','application/pdf']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS for design-files (admins full access; authenticated users manage own folder)
drop policy if exists "Admins manage design files" on storage.objects;
create policy "Admins manage design files" on storage.objects
for all to authenticated
using (bucket_id = 'design-files' and private.is_admin())
with check (bucket_id = 'design-files' and private.is_admin());

drop policy if exists "Users upload own design files" on storage.objects;
create policy "Users upload own design files" on storage.objects
for insert to authenticated
with check (bucket_id = 'design-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users read own design files" on storage.objects;
create policy "Users read own design files" on storage.objects
for select to authenticated
using (bucket_id = 'design-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Storage RLS for payment-proofs (admins full access; authenticated users upload/read own folder)
drop policy if exists "Admins manage payment proofs" on storage.objects;
create policy "Admins manage payment proofs" on storage.objects
for all to authenticated
using (bucket_id = 'payment-proofs' and private.is_admin())
with check (bucket_id = 'payment-proofs' and private.is_admin());

drop policy if exists "Users upload own payment proofs" on storage.objects;
create policy "Users upload own payment proofs" on storage.objects
for insert to authenticated
with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users read own payment proofs" on storage.objects;
create policy "Users read own payment proofs" on storage.objects
for select to authenticated
using (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 7. Useful query performance indexes
create index if not exists idx_orders_customer_id on public.orders(customer_id);
create index if not exists idx_orders_created_at_desc on public.orders(created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_payments_order_id on public.payments(order_id);
create index if not exists idx_shipments_order_id on public.shipments(order_id);
create index if not exists idx_blog_posts_status_pub on public.blog_posts(status, published_at desc);
create index if not exists idx_blog_posts_category_id on public.blog_posts(category_id);
create index if not exists idx_product_images_product_id on public.product_images(product_id);
create index if not exists idx_activity_logs_created_at_desc on public.activity_logs(created_at desc);

-- 8. Safe guest order tracking RPC (requires exact order number + last 4 digits of customer phone)
create or replace function public.track_order_public(
  p_order_number text,
  p_phone_last4 text
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_clean_number text := upper(trim(coalesce(p_order_number, '')));
  v_clean_last4 text := regexp_replace(coalesce(p_phone_last4, ''), '[^0-9]', '', 'g');
  v_order record;
  v_items jsonb;
  v_shipment record;
  v_history jsonb;
begin
  if length(v_clean_number) < 5 or length(v_clean_last4) <> 4 then
    return jsonb_build_object('found', false, 'error', 'Masukkan nomor pesanan dan 4 digit terakhir nomor WhatsApp.');
  end if;

  select o.id, o.order_number, o.status, o.payment_status, o.fulfillment_type,
         o.shipping_method, o.shipping_cost, o.subtotal, o.discount_total, o.total,
         o.currency, o.created_at, o.updated_at,
         right(regexp_replace(o.customer_phone, '[^0-9]', '', 'g'), 4) as phone_last4
    into v_order
    from public.orders o
   where upper(o.order_number) = v_clean_number
   limit 1;

  if not found or v_order.phone_last4 <> v_clean_last4 then
    return jsonb_build_object('found', false, 'error', 'Pesanan tidak ditemukan atau 4 digit WhatsApp tidak cocok.');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'name', oi.product_name_snapshot,
    'variant', oi.variant_name_snapshot,
    'quantity', oi.quantity,
    'line_total', oi.line_total
  ) order by oi.created_at), '[]'::jsonb)
    into v_items
    from public.order_items oi
   where oi.order_id = v_order.id;

  select s.courier, s.service_name, s.tracking_number, s.shipping_status, s.shipped_at, s.delivered_at
    into v_shipment
    from public.shipments s
   where s.order_id = v_order.id
   order by s.created_at desc
   limit 1;

  select coalesce(jsonb_agg(jsonb_build_object(
    'status', h.new_status,
    'note', h.note,
    'created_at', h.created_at
  ) order by h.created_at asc), '[]'::jsonb)
    into v_history
    from public.order_status_history h
   where h.order_id = v_order.id;

  return jsonb_build_object(
    'found', true,
    'order_number', v_order.order_number,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'fulfillment_type', v_order.fulfillment_type,
    'shipping_method', v_order.shipping_method,
    'shipping_cost', v_order.shipping_cost,
    'subtotal', v_order.subtotal,
    'discount_total', v_order.discount_total,
    'total', v_order.total,
    'currency', v_order.currency,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'items', v_items,
    'shipment', case when v_shipment is null then null else jsonb_build_object(
      'courier', v_shipment.courier,
      'service_name', v_shipment.service_name,
      'tracking_number', v_shipment.tracking_number,
      'shipping_status', v_shipment.shipping_status,
      'shipped_at', v_shipment.shipped_at,
      'delivered_at', v_shipment.delivered_at
    ) end,
    'history', v_history
  );
end;
$$;

revoke all on function public.track_order_public(text, text) from public;
grant execute on function public.track_order_public(text, text) to anon, authenticated;

-- 9. Safe coupon validation RPC (checks a single code without exposing all coupons)
create or replace function public.validate_coupon_public(
  p_code text,
  p_subtotal numeric
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_subtotal numeric := greatest(0, coalesce(p_subtotal, 0));
  v_row record;
  v_discount numeric := 0;
begin
  if v_code = '' then
    return jsonb_build_object('valid', false, 'error', 'Kode kupon wajib diisi.');
  end if;

  select c.id, c.code, c.usage_limit, c.usage_count, c.is_active as coupon_active,
         p.name, p.discount_type, p.discount_value, p.minimum_purchase,
         p.starts_at, p.ends_at, p.is_active as promo_active
    into v_row
    from public.coupons c
    join public.promotions p on p.id = c.promotion_id
   where upper(c.code) = v_code
   limit 1;

  if not found or not v_row.coupon_active or not v_row.promo_active then
    return jsonb_build_object('valid', false, 'error', 'Kode kupon tidak ditemukan atau sudah tidak aktif.');
  end if;
  if v_row.starts_at is not null and v_row.starts_at > now() then
    return jsonb_build_object('valid', false, 'error', 'Kupon belum mulai berlaku.');
  end if;
  if v_row.ends_at is not null and v_row.ends_at < now() then
    return jsonb_build_object('valid', false, 'error', 'Kupon sudah kedaluwarsa.');
  end if;
  if v_row.usage_limit is not null and v_row.usage_count >= v_row.usage_limit then
    return jsonb_build_object('valid', false, 'error', 'Kuota penggunaan kupon telah habis.');
  end if;
  if v_subtotal < v_row.minimum_purchase then
    return jsonb_build_object('valid', false, 'error', format('Minimal belanja untuk kupon ini adalah Rp %s.', trim(to_char(v_row.minimum_purchase, 'FM999,999,999'))));
  end if;

  if v_row.discount_type = 'percentage' then
    v_discount := least(v_subtotal, round(v_subtotal * (least(100, v_row.discount_value) / 100.0)));
  else
    v_discount := least(v_subtotal, v_row.discount_value);
  end if;

  return jsonb_build_object(
    'valid', true,
    'code', v_row.code,
    'name', v_row.name,
    'discount_type', v_row.discount_type,
    'discount_value', v_row.discount_value,
    'discount_amount', v_discount
  );
end;
$$;

revoke all on function public.validate_coupon_public(text, numeric) from public;
grant execute on function public.validate_coupon_public(text, numeric) to anon, authenticated;

-- 10. Seed non-sensitive configurable defaults (no invented final commercial prices or private contacts)
insert into public.system_settings (key, value)
values
  ('announcement_bar', jsonb_build_object(
    'enabled', true,
    'text', 'Solusi cetak lengkap untuk kebutuhan bisnis Anda • Konsultasi spesifikasi & desain bersama tim SDESAIN',
    'link_label', 'Mulai Pesan',
    'link_url', '/custom'
  )),
  ('contact_public', jsonb_build_object(
    'whatsapp_number', '',
    'email', '',
    'phone', '',
    'address', '',
    'opening_hours', '',
    'instagram_url', '',
    'facebook_url', '',
    'youtube_url', '',
    'tiktok_url', ''
  )),
  ('site_general', jsonb_build_object(
    'brand_name', 'SDESAIN Percetakan',
    'tagline', 'Solusi Cetak Lengkap untuk Bisnis, Event, dan Kebutuhan Anda',
    'currency', 'IDR',
    'allow_guest_checkout', true,
    'maintenance_mode', false
  )),
  ('seo_config', jsonb_build_object(
    'default_title', 'SDESAIN Percetakan — Platform Cetak Custom & E-Commerce',
    'default_description', 'SDESAIN Percetakan melayani cetak stiker custom, label kemasan, kartu nama, brosur, banner large format, dan merchandise bisnis.',
    'canonical_base_url', 'https://sdesainpercetakan.com'
  )),
  ('navigation_config', jsonb_build_object(
    'links', jsonb_build_array(
      jsonb_build_object('label', 'Home', 'path', '/'),
      jsonb_build_object('label', 'Produk', 'path', '/produk'),
      jsonb_build_object('label', 'Kalkulator', 'path', '/custom'),
      jsonb_build_object('label', 'Portfolio', 'path', '/portfolio'),
      jsonb_build_object('label', 'Blog', 'path', '/blog'),
      jsonb_build_object('label', 'Tentang Kami', 'path', '/tentang-kami'),
      jsonb_build_object('label', 'FAQ', 'path', '/faq'),
      jsonb_build_object('label', 'Kontak', 'path', '/kontak')
    )
  )),
  ('homepage_config', jsonb_build_object(
    'hero_eyebrow', 'SDESAIN PERCETAKAN',
    'hero_title', 'Buat Brand Lebih Berkesan Lewat Hasil Cetak.',
    'hero_subtitle', 'Dari stiker dan label hingga kemasan serta media promosi large format, wujudkan kebutuhan cetak bisnis Anda secara presisi.',
    'primary_cta_label', 'START YOUR ORDER',
    'primary_cta_url', '/produk',
    'secondary_cta_label', 'Kalkulator Harga',
    'secondary_cta_url', '/custom',
    'promo_title', 'Punya kebutuhan cetak khusus?',
    'promo_subtitle', 'Gunakan kalkulator estimasi atau diskusikan ukuran, bahan, finishing, dan jumlah pesanan bersama tim SDESAIN.',
    'slides', jsonb_build_array(
      jsonb_build_object(
        'eyebrow', 'STICKER & LABEL STUDIO',
        'title', 'Stiker Die Cut & Label Kemasan Presisi',
        'subtitle', 'Pilihan vinyl, anti air, transparan, hingga chrome dengan finishing laminasi profesional.',
        'cta_label', 'START YOUR ORDER',
        'cta_url', '/custom?tab=sticker',
        'image_url', 'https://images.unsplash.com/photo-1614036634955-ae5e4b7a6b3b?auto=format&fit=crop&w=1200&q=85',
        'badge', 'STICKER & LABEL'
      ),
      jsonb_build_object(
        'eyebrow', 'LARGE FORMAT PRINTING',
        'title', 'Banner, Flexi, Vinyl & Backlit Skala Besar',
        'subtitle', 'Hitung luas m² dan estimasi biaya cetak outdoor/indoor secara instan sesuai aturan harga admin.',
        'cta_label', 'Hitung Large Format',
        'cta_url', '/custom?tab=large-format',
        'image_url', 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=1200&q=85',
        'badge', 'LARGE FORMAT'
      ),
      jsonb_build_object(
        'eyebrow', 'PACKAGING & BUSINESS PRINT',
        'title', 'Kemasan Custom & Identitas Bisnis Premium',
        'subtitle', 'Box kemasan, kartu nama, brosur, agenda, dan merchandise custom untuk memperkuat brand Anda.',
        'cta_label', 'Jelajahi Katalog',
        'cta_url', '/produk',
        'image_url', 'https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&w=1200&q=85',
        'badge', 'PACKAGING'
      )
    )
  )),
  ('shipping_config', jsonb_build_object(
    'methods', jsonb_build_array(
      jsonb_build_object('id', 'pickup', 'label', 'Ambil di Outlet', 'description', 'Ambil langsung setelah produksi selesai', 'base_cost', 0, 'is_active', true),
      jsonb_build_object('id', 'instant_courier', 'label', 'Kurir Instan (GoSend / Grab)', 'description', 'Ongkir dikonfirmasi sesuai jarak', 'base_cost', 0, 'is_active', true),
      jsonb_build_object('id', 'courier', 'label', 'Ekspedisi Reguler (JNE / J&T / SiCepat)', 'description', 'Ongkir final dihitung berdasarkan berat & tujuan', 'base_cost', 0, 'is_active', true)
    )
  )),
  ('payment_instructions_public', jsonb_build_object(
    'manual_transfer_enabled', true,
    'banks', jsonb_build_array(),
    'gateway_ready', false,
    'gateway_provider', 'midtrans_or_xendit',
    'note', 'Jangan melakukan transfer sebelum menerima konfirmasi total akhir dan instruksi resmi dari admin SDESAIN.'
  )),
  ('calculator_config', jsonb_build_object(
    'pricing_confirmed', false,
    'notice', 'Tarif awal pada kalkulator bersifat konfigurasi sementara (draft) yang dapat diubah sepenuhnya oleh admin tanpa mengubah kode.',
    'sticker', jsonb_build_object(
      'sheet_width_cm', 30,
      'sheet_height_cm', 45,
      'margin_cm', 1,
      'min_order_qty', 50,
      'types', jsonb_build_array(
        jsonb_build_object('id', 'die-cut', 'label', 'Die Cut (Putus)', 'multiplier', 1.15),
        jsonb_build_object('id', 'kiss-cut', 'label', 'Kiss Cut (Lembaran)', 'multiplier', 1.0),
        jsonb_build_object('id', 'roll', 'label', 'Label Roll', 'multiplier', 1.25)
      ),
      'materials', jsonb_build_array(
        jsonb_build_object('id', 'chromo', 'label', 'Chromo', 'price_per_sheet', 0, 'price_per_piece', 0),
        jsonb_build_object('id', 'vinyl-glossy', 'label', 'Vinyl Glossy', 'price_per_sheet', 0, 'price_per_piece', 0),
        jsonb_build_object('id', 'vinyl-matte', 'label', 'Vinyl Matte / Anti Air', 'price_per_sheet', 0, 'price_per_piece', 0),
        jsonb_build_object('id', 'transparent', 'label', 'Transparan', 'price_per_sheet', 0, 'price_per_piece', 0),
        jsonb_build_object('id', 'chrome', 'label', 'Chrome / Metallic', 'price_per_sheet', 0, 'price_per_piece', 0)
      ),
      'finishing', jsonb_build_array(
        jsonb_build_object('id', 'none', 'label', 'Tanpa Laminasi', 'extra_per_sheet', 0, 'extra_per_piece', 0),
        jsonb_build_object('id', 'laminasi-doff', 'label', 'Laminasi Doff', 'extra_per_sheet', 0, 'extra_per_piece', 0),
        jsonb_build_object('id', 'laminasi-glossy', 'label', 'Laminasi Glossy', 'extra_per_sheet', 0, 'extra_per_piece', 0)
      ),
      'cutting', jsonb_build_array(
        jsonb_build_object('id', 'kotak', 'label', 'Kotak / Persegi', 'extra_percent', 0),
        jsonb_build_object('id', 'bulat', 'label', 'Bulat / Oval', 'extra_percent', 0),
        jsonb_build_object('id', 'custom-shape', 'label', 'Mengikuti Pola Desain', 'extra_percent', 10)
      ),
      'print_modes', jsonb_build_array(
        jsonb_build_object('id', 'full-color', 'label', 'Full Color CMYK', 'extra_percent', 0),
        jsonb_build_object('id', 'white-ink', 'label', 'CMYK + Tinta Putih', 'extra_percent', 25)
      ),
      'volume_discounts', jsonb_build_array(
        jsonb_build_object('min_qty', 250, 'discount_percent', 5),
        jsonb_build_object('min_qty', 500, 'discount_percent', 10),
        jsonb_build_object('min_qty', 1000, 'discount_percent', 15)
      )
    ),
    'large_format', jsonb_build_object(
      'min_area_sqm', 1,
      'materials', jsonb_build_array(
        jsonb_build_object('id', 'flexi-280', 'label', 'Banner Flexi 280 gsm', 'price_per_sqm', 0),
        jsonb_build_object('id', 'flexi-340', 'label', 'Banner Flexi 340 gsm', 'price_per_sqm', 0),
        jsonb_build_object('id', 'flexi-440', 'label', 'Banner Flexi Korea 440 gsm', 'price_per_sqm', 0),
        jsonb_build_object('id', 'sticker-meteran', 'label', 'Sticker Vinyl Meteran', 'price_per_sqm', 0),
        jsonb_build_object('id', 'vinyl-outdoor', 'label', 'Vinyl Outdoor UV', 'price_per_sqm', 0),
        jsonb_build_object('id', 'backlit', 'label', 'Backlit / Neon Box', 'price_per_sqm', 0)
      ),
      'finishing', jsonb_build_array(
        jsonb_build_object('id', 'potong-rapi', 'label', 'Potong Rapi', 'extra_flat', 0, 'extra_per_sqm', 0),
        jsonb_build_object('id', 'mata-ayam', 'label', 'Mata Ayam (Ring)', 'extra_flat', 0, 'extra_per_sqm', 0),
        jsonb_build_object('id', 'selongsong', 'label', 'Selongsong / Lipat Pinggir', 'extra_flat', 0, 'extra_per_sqm', 0),
        jsonb_build_object('id', 'laminasi', 'label', 'Laminasi Outdoor', 'extra_flat', 0, 'extra_per_sqm', 0)
      ),
      'volume_discounts', jsonb_build_array(
        jsonb_build_object('min_area', 10, 'discount_percent', 5),
        jsonb_build_object('min_area', 25, 'discount_percent', 10),
        jsonb_build_object('min_area', 50, 'discount_percent', 15)
      )
    )
  ))
on conflict (key) do nothing;
