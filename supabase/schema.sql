-- SayTray Supabase schema
-- Run in Supabase SQL editor.

create extension if not exists pgcrypto;

-- ============ Tables ============

create table if not exists public.outlets (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users on delete cascade,
  name text not null,
  slug text not null unique,
  city text default '',
  phone text default '',
  menu_language text not null default 'Hinglish',
  upi_id text default '',
  -- token routing preferences
  routing jsonb not null default '{"push":true,"whatsapp":false,"sms":false,"printer":false,"screen":true,"whatsapp_number":""}',
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets on delete cascade,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null,
  category text not null default 'Others',
  veg boolean not null default true,
  spice text not null default 'Mild', -- Mild | Medium | Spicy
  tags text[] not null default '{}',
  available boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets on delete cascade,
  token int not null,
  order_day date not null default current_date,
  customer_name text not null,
  customer_phone text default '',
  items jsonb not null default '[]', -- [{name, qty, price, notes}]
  total numeric(10,2) not null default 0,
  pay text not null check (pay in ('online','counter')),
  payment_status text not null default 'pending', -- pending | paid
  status text not null default 'new',             -- new | preparing | ready | completed
  created_at timestamptz not null default now(),
  unique (outlet_id, order_day, token)
);

create index if not exists orders_outlet_day_idx on public.orders (outlet_id, order_day);
create index if not exists menu_outlet_idx on public.menu_items (outlet_id);
create index if not exists orders_outlet_created_idx on public.orders (outlet_id, created_at desc);

-- ============ Order placement (atomic token assignment) ============

create or replace function public.place_order(
  p_outlet uuid,
  p_name text,
  p_phone text,
  p_items jsonb,
  p_total numeric,
  p_pay text
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_token int;
  v_row public.orders;
begin
  if p_pay not in ('online','counter') then
    raise exception 'invalid pay method';
  end if;
  for attempt in 1..5 loop
    begin
      select coalesce(max(token), 0) + 1 into v_token
      from public.orders
      where outlet_id = p_outlet and order_day = current_date;

      insert into public.orders (outlet_id, token, customer_name, customer_phone, items, total, pay)
      values (p_outlet, v_token, p_name, coalesce(p_phone,''), p_items, p_total, p_pay)
      returning * into v_row;
      return v_row;
    exception when unique_violation then
      -- concurrent order got the same token, retry with next number
      null;
    end;
  end loop;
  raise exception 'could not assign token';
end;
$$;

grant execute on function public.place_order to anon, authenticated;

-- ============ RLS ============

alter table public.outlets enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;

-- outlets: public read (customer page), owner writes
drop policy if exists outlets_public_read on public.outlets;
create policy outlets_public_read on public.outlets for select using (true);
drop policy if exists outlets_owner_write on public.outlets;
create policy outlets_owner_write on public.outlets for all using (owner = auth.uid()) with check (owner = auth.uid());

-- menu_items: public read, owner writes
drop policy if exists menu_public_read on public.menu_items;
create policy menu_public_read on public.menu_items for select using (true);
drop policy if exists menu_owner_write on public.menu_items;
create policy menu_owner_write on public.menu_items for all
  using (exists (select 1 from public.outlets o where o.id = outlet_id and o.owner = auth.uid()))
  with check (exists (select 1 from public.outlets o where o.id = outlet_id and o.owner = auth.uid()));

-- orders: owner reads/updates; customers order through the place_order RPC
drop policy if exists orders_owner_read on public.orders;
create policy orders_owner_read on public.orders for select
  using (exists (select 1 from public.outlets o where o.id = outlet_id and o.owner = auth.uid()));
drop policy if exists orders_owner_update on public.orders;
create policy orders_owner_update on public.orders for update
  using (exists (select 1 from public.outlets o where o.id = outlet_id and o.owner = auth.uid()));

-- ============ Realtime ============

-- Live orders on the restaurant + kitchen screens
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'orders') then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;

-- ============ Auto-create outlet slug helper ============

create or replace function public.slugify(p_name text) returns text
language sql immutable as $$
  select lower(regexp_replace(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g'), '^-+|-+$', '', 'g'))
$$;
