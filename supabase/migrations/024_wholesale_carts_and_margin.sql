-- Carritos por mayor (mismo shared_carts) + margen 60% (+1.6× costo Bling).

alter table public.shared_carts
  add column if not exists channel text not null default 'retail'
    check (channel in ('retail', 'wholesale'));

create index if not exists idx_shared_carts_channel_status
  on public.shared_carts (channel, status, created_at desc);

comment on column public.shared_carts.channel is 'retail: tienda Lumina; wholesale: Andy Garcia / por mayor.';

-- Aceptar pedido mayorista: sin descuento de stock retail.
create or replace function public.accept_wholesale_shared_cart(p_cart_id uuid, p_admin_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  cart record;
begin
  select * into cart from public.shared_carts where id = p_cart_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if cart.channel is distinct from 'wholesale' then
    return jsonb_build_object('ok', false, 'error', 'wrong_channel');
  end if;
  if cart.status is distinct from 'pending' then
    return jsonb_build_object('ok', false, 'error', 'already_processed', 'status', cart.status);
  end if;
  if cart.items is null or jsonb_typeof(cart.items) != 'array' then
    return jsonb_build_object('ok', false, 'error', 'invalid_items');
  end if;

  update public.shared_carts
  set
    status = 'accepted',
    accepted_at = now(),
    accepted_by_email = left(coalesce(p_admin_email, ''), 320)
  where id = p_cart_id;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.accept_wholesale_shared_cart(uuid, text) from public;
grant execute on function public.accept_wholesale_shared_cart(uuid, text) to service_role;

-- Recalcular precios mayoristas: +60% sobre costo (×1.6).
update public.wholesale_products
set
  price_margin = 1.6,
  sell_price = round(source_price * 1.6);

alter table public.wholesale_products
  alter column price_margin set default 1.6;
