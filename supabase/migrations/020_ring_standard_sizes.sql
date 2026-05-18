-- Anillos: asegurar talles 15–22 (los que no existen se crean con stock 0).
-- Ajuste de stock: permitir crear/actualizar por product_id + size_label.

create or replace function public.ensure_ring_standard_variants()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  em text;
  inserted_count int := 0;
  sizes text[] := array['15', '16', '17', '18', '19', '20', '21', '22'];
  sz text;
  p record;
begin
  em := coalesce(auth.jwt() ->> 'email', '');
  if not exists (select 1 from public.admin_users au where au.email = em) then
    raise exception 'forbidden';
  end if;

  for p in
    select distinct pr.id as product_id
    from public.products pr
    join public.subcategories s on s.id = pr.subcategory_id
    join public.categories c on c.id = s.category_id
    where upper(trim(c.name)) = 'ANILLOS'
  loop
    foreach sz in array sizes
    loop
      if not exists (
        select 1
        from public.product_variants pv
        where pv.product_id = p.product_id
          and regexp_replace(pv.size_label, '[^0-9]', '', 'g') = sz
      ) then
        insert into public.product_variants (product_id, size_label, stock_quantity, sort_order, active)
        values (
          p.product_id,
          sz,
          0,
          (sz::int - 14),
          true
        );
        inserted_count := inserted_count + 1;
      end if;
    end loop;

    update public.products p2
    set stock_quantity = coalesce(
      (
        select sum(greatest(0, pv.stock_quantity))
        from public.product_variants pv
        where pv.product_id = p.product_id
      ),
      0
    )
    where p2.id = p.product_id;
  end loop;

  return jsonb_build_object('ok', true, 'inserted', inserted_count);
end;
$$;

grant execute on function public.ensure_ring_standard_variants() to authenticated;

create or replace function public.apply_stock_deltas(deltas jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  em text;
  st int;
  new_st int;
  pid uuid;
  vid uuid;
  sz text;
begin
  em := coalesce(auth.jwt() ->> 'email', '');
  if not exists (select 1 from public.admin_users au where au.email = em) then
    raise exception 'forbidden';
  end if;

  for r in
    select *
    from jsonb_to_recordset(deltas) as t(
      product_id uuid,
      variant_id uuid,
      size_label text,
      delta int
    )
  loop
    if r.delta is null or r.delta = 0 then
      continue;
    end if;

    if r.variant_id is not null then
      select pv.stock_quantity, pv.product_id
        into st, pid
      from public.product_variants pv
      where pv.id = r.variant_id
      for update;

      if st is null then
        raise exception 'variant not found';
      end if;

      new_st := st + r.delta;
      if new_st < 0 then
        raise exception 'stock would be negative for variant %', r.variant_id::text;
      end if;

      update public.product_variants
      set stock_quantity = new_st
      where id = r.variant_id;

      update public.products p
      set stock_quantity = coalesce(
        (
          select sum(greatest(0, pv.stock_quantity))
          from public.product_variants pv
          where pv.product_id = pid
        ),
        0
      )
      where p.id = pid;

      continue;
    end if;

    if r.product_id is not null and r.size_label is not null and trim(r.size_label) <> '' then
      pid := r.product_id;
      sz := regexp_replace(trim(r.size_label), '[^0-9]', '', 'g');
      if sz = '' then
        continue;
      end if;

      select pv.id, pv.stock_quantity
        into vid, st
      from public.product_variants pv
      where pv.product_id = pid
        and regexp_replace(pv.size_label, '[^0-9]', '', 'g') = sz
      for update;

      if vid is null then
        insert into public.product_variants (product_id, size_label, stock_quantity, sort_order, active)
        values (pid, sz, greatest(0, r.delta), (sz::int - 14), true)
        returning id into vid;
      else
        new_st := st + r.delta;
        if new_st < 0 then
          raise exception 'stock would be negative for variant size %', sz;
        end if;
        update public.product_variants
        set stock_quantity = new_st
        where id = vid;
      end if;

      update public.products p
      set stock_quantity = coalesce(
        (
          select sum(greatest(0, pv.stock_quantity))
          from public.product_variants pv
          where pv.product_id = pid
        ),
        0
      )
      where p.id = pid;

      continue;
    end if;

    if r.product_id is null then
      continue;
    end if;

    select p.stock_quantity into st
    from public.products p
    where p.id = r.product_id
    for update;

    if st is null then
      raise exception 'product not found';
    end if;

    new_st := st + r.delta;
    if new_st < 0 then
      raise exception 'stock would be negative for product %', r.product_id::text;
    end if;

    update public.products
    set stock_quantity = new_st
    where id = r.product_id;
  end loop;
end;
$$;
