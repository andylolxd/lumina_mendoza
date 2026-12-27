-- Oculta costo, margen y proveedor del catálogo mayorista a la clave pública.
-- RLS filtra filas, no columnas: hace falta un GRANT por columna.
-- El panel admin y los importadores leen estos datos con service_role (sin cambios).
-- Aplicar DESPUÉS de publicar el código que ya no hace select('*') en la vitrina.

revoke select on table public.wholesale_products from public, anon, authenticated;

grant select (
  id,
  name,
  category_name,
  sell_price,
  image_path,
  active,
  color_tags,
  material_tags,
  view_count,
  featured,
  imported_at
) on table public.wholesale_products to anon, authenticated;
