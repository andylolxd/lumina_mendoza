-- Filtros y orden tipo Tiendanube (color, material, más vistos, destacados).

alter table public.wholesale_products
  add column if not exists color_tags text[] not null default '{}',
  add column if not exists material_tags text[] not null default '{}',
  add column if not exists view_count int not null default 0 check (view_count >= 0),
  add column if not exists featured boolean not null default false;

create index if not exists wholesale_products_color_tags_gin
  on public.wholesale_products using gin (color_tags);

create index if not exists wholesale_products_material_tags_gin
  on public.wholesale_products using gin (material_tags);

create index if not exists wholesale_products_sell_price_idx
  on public.wholesale_products (sell_price);

create index if not exists wholesale_products_view_count_idx
  on public.wholesale_products (view_count desc);

create index if not exists wholesale_products_imported_at_idx
  on public.wholesale_products (imported_at desc);
