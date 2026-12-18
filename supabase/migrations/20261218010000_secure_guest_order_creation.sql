-- Guest checkout: order creation is only callable by the trusted Edge Function service role.
create or replace function public.create_guest_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_notes text,
  p_items jsonb
) returns table(order_id uuid, order_number text, order_total numeric)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric := 0;
  v_line_total numeric;
  v_unit_price numeric;
  v_product record;
  v_item jsonb;
  v_option record;
  v_selected text;
  v_delta numeric;
  v_quantity integer;
  v_specs jsonb;
  v_variant text;
begin
  if length(trim(coalesce(p_customer_name,''))) not between 2 and 100 then
    raise exception 'Nama pelanggan tidak valid';
  end if;
  if length(regexp_replace(coalesce(p_customer_phone,''), '[^0-9+]', '', 'g')) not between 8 and 24 then
    raise exception 'Nomor WhatsApp tidak valid';
  end if;
  if p_customer_email is not null and length(p_customer_email) > 150 then
    raise exception 'Email terlalu panjang';
  end if;
  if p_customer_notes is not null and length(p_customer_notes) > 1000 then
    raise exception 'Catatan terlalu panjang';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'Isi keranjang tidak valid';
  end if;

  v_order_id := gen_random_uuid();
  v_order_number := 'SD-' || to_char(clock_timestamp() at time zone 'Asia/Jakarta', 'YYMMDDHH24MISS') || '-' || upper(substr(replace(v_order_id::text,'-',''),1,6));

  insert into public.orders(
    id,order_number,customer_name,customer_phone,customer_email,customer_notes,
    status,payment_status,fulfillment_type,shipping_address,shipping_cost,
    subtotal,discount_total,total,currency
  ) values (
    v_order_id,v_order_number,trim(p_customer_name),regexp_replace(trim(p_customer_phone),'[^0-9+]', '', 'g'),
    nullif(trim(coalesce(p_customer_email,'')),''),nullif(trim(coalesce(p_customer_notes,'')),''),
    'admin_review','unpaid','courier','{}'::jsonb,0,0,0,0,'IDR'
  );

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if coalesce(v_item->>'product_id','') = '' then raise exception 'Produk tidak valid'; end if;
    begin
      v_quantity := (v_item->>'quantity')::integer;
    exception when others then
      raise exception 'Jumlah produk tidak valid';
    end;
    if v_quantity < 1 or v_quantity > 100000 then raise exception 'Jumlah produk di luar batas'; end if;

    select p.id,p.name,p.pricing_type,p.availability,p.min_order_qty,p.starting_price
      into v_product
      from public.products p
      where p.id = (v_item->>'product_id')::uuid
        and p.is_published = true
        and p.availability <> 'unavailable';
    if not found then raise exception 'Produk tidak tersedia'; end if;
    if v_quantity < v_product.min_order_qty then raise exception 'Jumlah di bawah minimum pemesanan untuk %',v_product.name; end if;

    v_specs := coalesce(v_item->'options','{}'::jsonb);
    if jsonb_typeof(v_specs) <> 'object' then raise exception 'Pilihan produk tidak valid'; end if;
    v_delta := 0;
    for v_option in
      select o.id,o.name,o.is_required
      from public.product_options o where o.product_id = v_product.id
    loop
      v_selected := v_specs->>v_option.name;
      if v_option.is_required and coalesce(v_selected,'') = '' then
        raise exception 'Pilihan % wajib diisi untuk %',v_option.name,v_product.name;
      end if;
      if coalesce(v_selected,'') <> '' then
        select ov.price_delta into v_line_total
        from public.product_option_values ov
        where ov.option_id = v_option.id and ov.is_active = true
          and (ov.label = v_selected or ov.value = v_selected)
        limit 1;
        if not found then raise exception 'Pilihan % tidak valid untuk %',v_option.name,v_product.name; end if;
        v_delta := v_delta + coalesce(v_line_total,0);
      end if;
    end loop;

    if v_product.pricing_type = 'quote' or v_product.starting_price is null then
      v_unit_price := 0;
    else
      v_unit_price := greatest(0, v_product.starting_price + v_delta);
    end if;
    v_line_total := v_unit_price * v_quantity;
    v_subtotal := v_subtotal + v_line_total;
    v_variant := nullif((select string_agg(key || ': ' || value, ', ' order by key) from jsonb_each_text(v_specs)),'');

    insert into public.order_items(
      order_id,product_id,product_name_snapshot,variant_name_snapshot,
      specifications_snapshot,pricing_snapshot,quantity,unit_price,line_total
    ) values (
      v_order_id,v_product.id,v_product.name,v_variant,v_specs,
      jsonb_build_object('pricing_type',v_product.pricing_type,'starting_price',v_product.starting_price,'option_delta',v_delta,'server_calculated',true),
      v_quantity,v_unit_price,v_line_total
    );
  end loop;

  update public.orders set subtotal=v_subtotal,total=v_subtotal,updated_at=now() where id=v_order_id;
  return query select v_order_id,v_order_number,v_subtotal;
end;
$$;

revoke all on function public.create_guest_order(text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.create_guest_order(text,text,text,text,jsonb) to service_role;
