-- ============================================================================
-- WING KONG — Complete Supabase PostgreSQL Schema, Triggers, RLS & Seed Data
-- Run this entire script in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. EXTENSIONS
create extension if not exists "pgcrypto";

-- 2. TABLES
-- 2a. Profiles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  email text not null default '',
  role text not null default 'customer' check (role in ('customer', 'staff', 'admin')),
  points_balance integer not null default 0 check (points_balance >= 0),
  created_at timestamptz not null default now()
);

-- 2b. Menu Items
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null default '',
  price integer not null check (price >= 0),
  is_veg boolean not null default false,
  image_url text not null default '',
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2c. Festival Offers & Specials
create table if not exists public.festival_offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  badge_label text not null default 'Festival Special',
  promo_code text not null default '',
  discount_percent integer not null default 0 check (discount_percent >= 0 and discount_percent <= 100),
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2d. Orders
create sequence if not exists public.order_code_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null default ('WK-' || nextval('public.order_code_seq')::text),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  points_redeemed integer not null default 0 check (points_redeemed >= 0),
  promo_code text not null default '',
  total integer not null check (total >= 0),
  payment_method text not null check (payment_method in ('UPI', 'Card', 'Counter')),
  payment_status text not null default 'Pending' check (payment_status in ('Pending', 'Paid', 'Failed', 'Refunded')),
  transaction_id text not null default '',
  status text not null default 'Placed' check (status in ('Placed', 'Preparing', 'Ready', 'Completed', 'Cancelled')),
  notes text not null default '',
  points_credited boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2e. Order Items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_id uuid references public.menu_items(id) on delete set null,
  name text not null,
  qty integer not null check (qty > 0),
  price integer not null check (price >= 0)
);

-- 2f. Loyalty Transactions
create table if not exists public.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  points integer not null,
  type text not null check (type in ('earned', 'redeemed', 'refunded', 'adjusted')),
  note text not null default '',
  created_at timestamptz not null default now()
);

-- 2g. Global Cafe Settings (single row id = 1)
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  shop_is_open boolean not null default true,
  closed_message text not null default 'Our kitchen is currently resting. Fresh wings return soon!',
  points_per_rupee_unit integer not null default 10 check (points_per_rupee_unit > 0),
  points_earned_per_unit integer not null default 1 check (points_earned_per_unit >= 0),
  redeem_points_per_rupee integer not null default 10 check (redeem_points_per_rupee > 0),
  max_redeem_points_per_order integer not null default 500 check (max_redeem_points_per_order >= 0),
  traffic_busy_threshold integer not null default 50 check (traffic_busy_threshold > 0),
  traffic_overload_threshold integer not null default 100 check (traffic_overload_threshold > 0),
  orders_per_min_threshold integer not null default 12 check (orders_per_min_threshold > 0),
  updated_at timestamptz not null default now()
);

-- 2h. Site Activity (traffic & orders-per-minute telemetry)
create table if not exists public.site_activity (
  id uuid primary key default gen_random_uuid(),
  active_sessions integer not null default 0,
  orders_per_min integer not null default 0,
  event_type text not null default 'heartbeat',
  created_at timestamptz not null default now()
);

-- Indexes for fast filtering & reporting
create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_loyalty_user_id on public.loyalty_transactions(user_id, created_at desc);
create index if not exists idx_site_activity_created_at on public.site_activity(created_at desc);

-- 3. SECURITY DEFINER ROLE HELPERS (avoids infinite RLS recursion)
create or replace function public.is_staff_or_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'staff')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 4. TRIGGERS & BUSINESS LOGIC FUNCTIONS

-- 4a. Auto-create profile on signup (Email OTP or Google OAuth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_phone text;
begin
  v_name := coalesce(
    new.raw_user_meta_data->>'name',
    new.raw_user_meta_data->>'full_name',
    split_part(coalesce(new.email, ''), '@', 1),
    'Guest'
  );
  v_phone := coalesce(new.raw_user_meta_data->>'phone', '');

  insert into public.profiles (id, name, phone, email, role, points_balance)
  values (
    new.id,
    v_name,
    v_phone,
    coalesce(new.email, ''),
    'customer',
    0
  )
  on conflict (id) do update
    set email = excluded.email,
        name = case when public.profiles.name = '' then excluded.name else public.profiles.name end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4b. Protect role & points_balance from direct customer tampering
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow server/trigger internal updates (when auth.uid() is null) or admin updates
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.points_balance := old.points_balance;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- 4c. Validate shop open status & points redemption before order insert
create or replace function public.validate_order_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings record;
  v_balance integer;
begin
  select * into v_settings from public.settings where id = 1;

  if v_settings is not null and not v_settings.shop_is_open then
    raise exception 'WING KONG is currently closed for online orders.';
  end if;

  if new.points_redeemed > 0 then
    if v_settings is not null and new.points_redeemed > v_settings.max_redeem_points_per_order then
      raise exception 'Redeemed points exceed maximum limit per order.';
    end if;

    select points_balance into v_balance
    from public.profiles
    where id = new.user_id
    for update;

    if coalesce(v_balance, 0) < new.points_redeemed then
      raise exception 'Insufficient loyalty points balance.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_order_before_insert on public.orders;
create trigger trg_validate_order_before_insert
  before insert on public.orders
  for each row execute function public.validate_order_before_insert();

-- 4d. Deduct redeemed points & log site_activity on order insert
create or replace function public.handle_order_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent_orders integer;
begin
  if new.points_redeemed > 0 then
    update public.profiles
    set points_balance = points_balance - new.points_redeemed
    where id = new.user_id;

    insert into public.loyalty_transactions (user_id, order_id, points, type, note)
    values (
      new.user_id,
      new.id,
      -new.points_redeemed,
      'redeemed',
      'Redeemed on order ' || new.order_code
    );
  end if;

  -- Record orders-per-minute spike metric in site_activity
  select count(*)::integer into v_recent_orders
  from public.orders
  where created_at >= now() - interval '1 minute';

  insert into public.site_activity (active_sessions, orders_per_min, event_type)
  values (0, coalesce(v_recent_orders, 1), 'order_placed');

  return new;
end;
$$;

drop trigger if exists trg_handle_order_after_insert on public.orders;
create trigger trg_handle_order_after_insert
  after insert on public.orders
  for each row execute function public.handle_order_after_insert();

-- 4e. Credit points when order becomes Completed (and refund redeemed points if Cancelled)
create or replace function public.handle_order_status_loyalty()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings record;
  v_earned integer;
begin
  -- Credit loyalty points once when order moves to Completed
  if new.status = 'Completed' and old.status is distinct from 'Completed' and not new.points_credited then
    select * into v_settings from public.settings where id = 1;

    v_earned := floor(new.total::numeric / coalesce(v_settings.points_per_rupee_unit, 10))::integer
                * coalesce(v_settings.points_earned_per_unit, 1);

    if v_earned > 0 then
      update public.profiles
      set points_balance = points_balance + v_earned
      where id = new.user_id;

      insert into public.loyalty_transactions (user_id, order_id, points, type, note)
      values (
        new.user_id,
        new.id,
        v_earned,
        'earned',
        'Earned from completed order ' || new.order_code
      );
    end if;

    update public.orders set points_credited = true where id = new.id;
  end if;

  -- Refund redeemed points if an uncompleted order is Cancelled
  if new.status = 'Cancelled' and old.status is distinct from 'Cancelled' and old.status <> 'Completed' and new.points_redeemed > 0 then
    update public.profiles
    set points_balance = points_balance + new.points_redeemed
    where id = new.user_id;

    insert into public.loyalty_transactions (user_id, order_id, points, type, note)
    values (
      new.user_id,
      new.id,
      new.points_redeemed,
      'refunded',
      'Refunded from cancelled order ' || new.order_code
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_handle_order_status_loyalty on public.orders;
create trigger trg_handle_order_status_loyalty
  after update of status on public.orders
  for each row execute function public.handle_order_status_loyalty();

-- 5. ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.menu_items enable row level security;
alter table public.festival_offers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.loyalty_transactions enable row level security;
alter table public.settings enable row level security;
alter table public.site_activity enable row level security;

-- Profiles policies
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select using (auth.uid() = id or public.is_staff_or_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Menu items policies (public read, staff/admin write)
drop policy if exists "Public read menu items" on public.menu_items;
create policy "Public read menu items" on public.menu_items
  for select using (true);

drop policy if exists "Staff and admin insert menu items" on public.menu_items;
create policy "Staff and admin insert menu items" on public.menu_items
  for insert with check (public.is_staff_or_admin());

drop policy if exists "Staff and admin update menu items" on public.menu_items;
create policy "Staff and admin update menu items" on public.menu_items
  for update using (public.is_staff_or_admin())
  with check (public.is_staff_or_admin());

drop policy if exists "Staff and admin delete menu items" on public.menu_items;
create policy "Staff and admin delete menu items" on public.menu_items
  for delete using (public.is_staff_or_admin());

-- Festival offers policies (public read, staff/admin write)
drop policy if exists "Public read festival offers" on public.festival_offers;
create policy "Public read festival offers" on public.festival_offers
  for select using (true);

drop policy if exists "Staff and admin manage festival offers" on public.festival_offers;
create policy "Staff and admin manage festival offers" on public.festival_offers
  for all using (public.is_staff_or_admin())
  with check (public.is_staff_or_admin());

-- Orders policies
drop policy if exists "Users read own orders or staff reads all" on public.orders;
create policy "Users read own orders or staff reads all" on public.orders
  for select using (auth.uid() = user_id or public.is_staff_or_admin());

drop policy if exists "Authenticated users create own orders" on public.orders;
create policy "Authenticated users create own orders" on public.orders
  for insert with check (auth.uid() = user_id);

drop policy if exists "Staff and admin update orders" on public.orders;
create policy "Staff and admin update orders" on public.orders
  for update using (public.is_staff_or_admin())
  with check (public.is_staff_or_admin());

-- Order items policies
drop policy if exists "Users read own order items or staff reads all" on public.order_items;
create policy "Users read own order items or staff reads all" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_staff_or_admin())
    )
  );

drop policy if exists "Authenticated users insert own order items" on public.order_items;
create policy "Authenticated users insert own order items" on public.order_items
  for insert with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- Loyalty transactions policies
drop policy if exists "Users read own loyalty transactions or staff reads all" on public.loyalty_transactions;
create policy "Users read own loyalty transactions or staff reads all" on public.loyalty_transactions
  for select using (auth.uid() = user_id or public.is_staff_or_admin());

-- Settings policies (public read so storefront sees shop open/closed & loyalty rates; staff can toggle shop status, admin full control)
drop policy if exists "Public read settings" on public.settings;
create policy "Public read settings" on public.settings
  for select using (true);

drop policy if exists "Staff and admin update settings" on public.settings;
create policy "Staff and admin update settings" on public.settings
  for update using (public.is_staff_or_admin())
  with check (public.is_staff_or_admin());

-- Site activity policies (staff/admin read, authenticated or anon heartbeat insert allowed for presence logging)
drop policy if exists "Staff and admin read site activity" on public.site_activity;
create policy "Staff and admin read site activity" on public.site_activity
  for select using (public.is_staff_or_admin());

drop policy if exists "Staff and admin write site activity" on public.site_activity;
create policy "Staff and admin write site activity" on public.site_activity
  for insert with check (public.is_staff_or_admin());

-- 6. REALTIME PUBLICATION
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.menu_items;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.settings;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.festival_offers;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.site_activity;
exception when duplicate_object then null;
end $$;

-- 7. INITIAL SEED DATA (Settings + Official WING KONG Menu)
insert into public.settings (
  id, shop_is_open, closed_message,
  points_per_rupee_unit, points_earned_per_unit,
  redeem_points_per_rupee, max_redeem_points_per_order,
  traffic_busy_threshold, traffic_overload_threshold, orders_per_min_threshold
) values (
  1, true, 'We are currently closed. Fresh wings return soon!',
  10, 1, 10, 500, 50, 100, 12
) on conflict (id) do nothing;

insert into public.menu_items (name, category, description, price, is_veg, is_available, sort_order)
select * from (values
  -- WINGS
  ('Just Wings', 'Wings', 'Classic crispy chicken wings tossed with sea salt and black pepper.', 210, false, true, 1),
  ('WK Wings', 'Wings', 'Our house signature glaze — bold, savory, and deeply caramelized.', 210, false, true, 2),
  ('Peri Peri Wings', 'Wings', 'Fiery African bird''s eye chilli rub with tangy citrus finish.', 210, false, true, 3),
  ('Spicy Sri Racha Wings', 'Wings', 'Roasted garlic and red chilli sriracha glaze with balanced heat.', 210, false, true, 4),
  ('Barbeque Wings', 'Wings', 'Slow-simmered smoky hickory BBQ lacquer over crisp wings.', 210, false, true, 5),
  ('Korean Wings', 'Wings', 'Double-fried crunch coated in sweet-spicy gochujang and toasted sesame.', 210, false, true, 6),
  ('Sweet Chilli Wings', 'Wings', 'Sticky Thai sweet chilli reduction with crushed red pepper.', 210, false, true, 7),
  -- SANDOS
  ('Spinach Mushroom Sando', 'Sandos', 'Signature UFO pressed brioche sando filled with creamed spinach and roasted mushrooms.', 160, true, true, 8),
  ('Butter Garlic Chicken Sando', 'Sandos', 'Signature UFO pressed sando stuffed with herb butter garlic chicken.', 180, false, true, 9),
  -- FRIES
  ('Salted Fries', 'Fries', 'Golden shoestring fries dusted with flaky sea salt.', 150, true, true, 10),
  ('Peri Peri Fries', 'Fries', 'Crisp fries tossed hot in our house peri peri spice blend.', 160, true, true, 11),
  ('WK Fries', 'Fries', 'Loaded house-seasoned fries finished with signature WK drizzle.', 160, true, true, 12),
  ('Sweet Potato Fries', 'Fries', 'Naturally sweet, crisp-edged sweet potato fries.', 210, true, true, 13),
  -- WRAPS & ROLLS
  ('Pulled Chicken Wrap', 'Wraps & Rolls', 'Slow-pulled spiced chicken with crisp slaw and house sauce in warm flatbread.', 200, false, true, 14),
  ('Fried Chicken Wrap', 'Wraps & Rolls', 'Crunchy golden chicken tenders wrapped with fresh greens and creamy garlic mayo.', 200, false, true, 15),
  ('Spicy Fried Chicken Wrap', 'Wraps & Rolls', 'Crispy chicken tossed in hot chilli oil with pickled jalapenos and slaw.', 200, false, true, 16),
  ('Veg Wrap', 'Wraps & Rolls', 'Char-grilled seasonal veggies, crispy herb patty, and smoky chipotle drizzle.', 180, true, true, 17),
  -- WK CREATIONS
  ('Smoke House Cola', 'WK Creations', 'Craft cola infused with toasted oak smoke and warm caramel spice.', 100, true, true, 18),
  ('Island Cola', 'WK Creations', 'Tropical pineapple-kissed craft cola over crushed ice.', 100, true, true, 19),
  ('Vanilla Cola', 'WK Creations', 'Classic dark cola layered with Madagascar vanilla bean cream.', 100, true, true, 20),
  ('Spiced Holiday Cola', 'WK Creations', 'Cinnamon, clove, and citrus peel steeped craft cola.', 100, true, true, 21),
  ('Virgin Mojito', 'WK Creations', 'Muddled garden mint, fresh lime juice, and sparkling soda.', 100, true, true, 22),
  ('Tropical Breeze', 'WK Creations', 'Chilled passionfruit, mango, and citrus sparkle cooler.', 100, true, true, 23),
  ('Coconut Limeade', 'WK Creations', 'Tender coconut water brightened with pressed lime and sea salt.', 100, true, true, 24),
  ('Orange Creamsicle', 'WK Creations', 'Zesty Valencia orange fizz swirled with sweet vanilla cream.', 100, true, true, 25),
  ('Spiced Orange', 'WK Creations', 'Blood orange cooler with subtle ginger and chilli warmth.', 100, true, true, 26),
  -- BEVERAGES
  ('Bottled Water [Aquafina]', 'Beverages', 'Chilled 500ml packaged drinking water.', 10, true, true, 27)
) as v(name, category, description, price, is_veg, is_available, sort_order)
where not exists (select 1 from public.menu_items limit 1);
