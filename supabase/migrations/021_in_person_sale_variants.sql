-- Ventas en persona: registrar talle (variante) en líneas de venta.

alter table public.in_person_sale_lines
  add column if not exists variant_id uuid references public.product_variants (id) on delete set null;

alter table public.in_person_sale_lines
  add column if not exists size_label text;

create index if not exists idx_sale_lines_variant on public.in_person_sale_lines (variant_id);

create or replace function public.register_in_person_sale(lines jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_sale_id uuid;
  r record;
  em text;
  dn text;
  vid uuid;
  sz text;
  pid uuid;
  st int;
begin
  em := coalesce(auth.jwt() ->> 'email', '');
  if not exists (select 1 from public.admin_users au where au.email = em) then
    raise exception 'forbidden';
  end if;

  select nullif(trim(coalesce(au.display_name, '')), '')
    into dn
  from public.admin_users au
  where au.email = em;

  if dn is null then
    dn := em;
  end if;

  insert into public.in_person_sales (sold_by, notes, sold_by_email, sold_by_display_name)
  values (auth.uid(), null, em, dn)
  returning id into new_sale_id;

  for r in
    select *
    from jsonb_to_recordset(lines) as t(
      product_id uuid,
      variant_id uuid,
      size_label text,
      quantity int,
      unit_price numeric
    )
  loop
    if not exists (select 1 from public.products p where p.id = r.product_id) then
      raise exception 'product not found';
    end if;

    pid := r.product_id;
    vid := r.variant_id;
    sz := nullif(trim(coalesce(r.size_label, '')), '');

    if vid is not null then
      select pv.product_id, pv.size_label, pv.stock_quantity
        into pid, sz, st
      from public.product_variants pv
      where pv.id = vid
      for update;

      if st is null then
        raise exception 'variant not found';
      end if;
      if pid <> r.product_id then
        raise exception 'variant does not belong to product';
      end if;

      insert into public.in_person_sale_lines (
        sale_id,
        product_id,
        variant_id,
        size_label,
        quantity,
        unit_price
      )
      values (new_sale_id, r.product_id, vid, sz, r.quantity, r.unit_price);

      update public.product_variants
      set stock_quantity = greatest(0, stock_quantity - r.quantity)
      where id = vid;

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

    insert into public.in_person_sale_lines (sale_id, product_id, size_label, quantity, unit_price)
    values (new_sale_id, r.product_id, sz, r.quantity, r.unit_price);

    update public.products
    set stock_quantity = greatest(0, stock_quantity - r.quantity)
    where id = r.product_id;
  end loop;

  return new_sale_id;
end;
$$;
