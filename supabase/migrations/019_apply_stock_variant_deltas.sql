-- Ajuste de stock: soportar talles (product_variants) además del stock del producto.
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
