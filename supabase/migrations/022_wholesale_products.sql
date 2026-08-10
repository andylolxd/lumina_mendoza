-- Catálogo por mayor (importado de proveedores como Bling).

create table public.wholesale_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category_name text not null default '',
  supplier_name text not null default 'bling',
  supplier_slug text not null,
  supplier_url text not null,
  source_price numeric(12, 2) not null check (source_price >= 0),
  sell_price numeric(12, 2) not null check (sell_price >= 0),
  price_margin numeric(6, 3) not null default 2 check (price_margin > 0),
  image_path text,
  active boolean not null default true,
  imported_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (supplier_name, supplier_slug)
);

create index wholesale_products_category_idx on public.wholesale_products (category_name, name);
create index wholesale_products_active_idx on public.wholesale_products (active) where active = true;

create or replace function public.set_wholesale_products_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger wholesale_products_updated_at
  before update on public.wholesale_products
  for each row
  execute function public.set_wholesale_products_updated_at();

alter table public.wholesale_products enable row level security;

create policy wholesale_products_public_read
  on public.wholesale_products for select
  to anon, authenticated
  using (active = true);

create policy wholesale_products_admin_all
  on public.wholesale_products for all
  to authenticated
  using (public.current_user_is_admin())
  with check (public.current_user_is_admin());

grant select on table public.wholesale_products to anon, authenticated;
grant insert, update, delete on table public.wholesale_products to authenticated;
