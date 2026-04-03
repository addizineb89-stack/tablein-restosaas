-- ============================================================
-- RESTAURANT SAAS - SCHÉMA INITIAL
-- Multi-tenant via restaurant_id + Row Level Security
-- ============================================================

-- Extension UUID
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLE: profiles (liée à auth.users de Supabase)
-- ============================================================
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  full_name text,
  role text not null default 'owner' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- TABLE: subscription_plans (plans d'abonnement)
-- ============================================================
create table public.subscription_plans (
  id uuid primary key default uuid_generate_v4(),
  name text not null,                        -- 'starter', 'pro', 'enterprise'
  price_mad numeric(10,2) not null,          -- prix en Dirham
  max_reservations_per_month int not null,   -- limite mensuelle
  max_menu_items int not null,
  features jsonb not null default '[]',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Plans par défaut
insert into public.subscription_plans (name, price_mad, max_reservations_per_month, max_menu_items, features) values
  ('starter',    299,  100,  20,  '["Page restaurant publique", "Réservations en ligne", "Dashboard basique"]'),
  ('pro',        599,  500,  100, '["Page restaurant publique", "Réservations en ligne", "Dashboard avancé", "Notifications SMS", "Menu illimité"]'),
  ('enterprise', 999, 9999, 9999, '["Tout Pro inclus", "Multi-branches", "API accès", "Support prioritaire", "Rapports personnalisés"]');

-- ============================================================
-- TABLE: restaurants (tenants)
-- ============================================================
create table public.restaurants (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  slug text not null unique,               -- URL slug: /restaurant/burger-station
  description text,
  phone text,
  whatsapp text,
  address text,
  city text not null default 'Casablanca',
  image_url text,
  cover_url text,
  cuisine_tags text[] default '{}',
  avg_price_mad numeric(10,2),
  rating numeric(3,2) default 0 check (rating >= 0 and rating <= 5),
  reviews_count int default 0,
  is_active boolean not null default true,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- TABLE: subscriptions
-- ============================================================
create table public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  plan_id uuid references public.subscription_plans(id) not null,
  status text not null default 'trial' check (status in ('trial', 'active', 'past_due', 'cancelled')),
  trial_ends_at timestamptz default (now() + interval '14 days'),
  current_period_start timestamptz,
  current_period_end timestamptz,
  stripe_subscription_id text,
  stripe_customer_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- TABLE: time_slots (créneaux horaires par restaurant)
-- ============================================================
create table public.time_slots (
  id uuid primary key default uuid_generate_v4(),
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  day_of_week int not null check (day_of_week between 0 and 6), -- 0=Dim, 1=Lun...
  start_time time not null,
  end_time time not null,
  capacity int not null default 20,       -- nb personnes max par créneau
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================
-- TABLE: reservations
-- ============================================================
create table public.reservations (
  id uuid primary key default uuid_generate_v4(),
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  time_slot_id uuid references public.time_slots(id) not null,
  reservation_date date not null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  party_size int not null default 2 check (party_size >= 1 and party_size <= 20),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'no_show', 'completed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- TABLE: menu_items
-- ============================================================
create table public.menu_items (
  id uuid primary key default uuid_generate_v4(),
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  name text not null,
  description text,
  price numeric(10,2) not null,
  image_url text,
  category text not null default 'Plats',
  is_available boolean not null default true,
  sort_order int default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- TABLE: orders (commandes via WhatsApp ou en ligne)
-- ============================================================
create table public.orders (
  id uuid primary key default uuid_generate_v4(),
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  reservation_id uuid references public.reservations(id),
  customer_name text not null,
  customer_phone text not null,
  items jsonb not null default '[]', -- [{id, name, price, quantity}]
  total_price numeric(10,2) not null,
  status text not null default 'pending' check (status in ('pending', 'preparing', 'ready', 'delivered', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- INDEXES pour la performance
-- ============================================================
create index idx_restaurants_owner_id on public.restaurants(owner_id);
create index idx_restaurants_slug on public.restaurants(slug);
create index idx_time_slots_restaurant_id on public.time_slots(restaurant_id);
create index idx_reservations_restaurant_id on public.reservations(restaurant_id);
create index idx_reservations_date on public.reservations(reservation_date);
create index idx_reservations_status on public.reservations(status);
create index idx_menu_items_restaurant_id on public.menu_items(restaurant_id);
create index idx_orders_restaurant_id on public.orders(restaurant_id);
create index idx_subscriptions_restaurant_id on public.subscriptions(restaurant_id);

-- ============================================================
-- FONCTIONS UTILITAIRES
-- ============================================================

-- Met à jour updated_at automatiquement
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Crée automatiquement un profil quand un user s'inscrit
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  );
  return new;
end;
$$;

-- ============================================================
-- TRIGGERS
-- ============================================================
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger handle_restaurants_updated_at
  before update on public.restaurants
  for each row execute function public.handle_updated_at();

create trigger handle_reservations_updated_at
  before update on public.reservations
  for each row execute function public.handle_updated_at();

create trigger handle_menu_items_updated_at
  before update on public.menu_items
  for each row execute function public.handle_updated_at();

create trigger handle_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

create trigger handle_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.handle_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY (RLS) - Isolation multi-tenant
-- ============================================================
alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.subscriptions enable row level security;
alter table public.time_slots enable row level security;
alter table public.reservations enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.subscription_plans enable row level security;

-- profiles: chaque user voit seulement son profil
create policy "users_own_profile" on public.profiles
  for all using (auth.uid() = id);

-- subscription_plans: lecture publique
create policy "plans_public_read" on public.subscription_plans
  for select using (true);

-- restaurants: le owner gère son restaurant
create policy "owner_manages_restaurant" on public.restaurants
  for all using (auth.uid() = owner_id);

-- restaurants: lecture publique pour les restaurants actifs
create policy "public_read_active_restaurants" on public.restaurants
  for select using (is_active = true);

-- subscriptions: owner de son restaurant
create policy "owner_reads_subscription" on public.subscriptions
  for all using (
    restaurant_id in (
      select id from public.restaurants where owner_id = auth.uid()
    )
  );

-- time_slots: owner gère, public lit (pour la réservation)
create policy "owner_manages_time_slots" on public.time_slots
  for all using (
    restaurant_id in (
      select id from public.restaurants where owner_id = auth.uid()
    )
  );

create policy "public_reads_time_slots" on public.time_slots
  for select using (is_active = true);

-- reservations: owner voit tout, client crée sans auth
create policy "owner_reads_reservations" on public.reservations
  for all using (
    restaurant_id in (
      select id from public.restaurants where owner_id = auth.uid()
    )
  );

create policy "public_creates_reservation" on public.reservations
  for insert with check (true);

-- menu_items: owner gère, public lit les items disponibles
create policy "owner_manages_menu" on public.menu_items
  for all using (
    restaurant_id in (
      select id from public.restaurants where owner_id = auth.uid()
    )
  );

create policy "public_reads_menu" on public.menu_items
  for select using (is_available = true);

-- orders: owner gère tout
create policy "owner_manages_orders" on public.orders
  for all using (
    restaurant_id in (
      select id from public.restaurants where owner_id = auth.uid()
    )
  );

create policy "public_creates_order" on public.orders
  for insert with check (true);

-- ============================================================
-- VUE: disponibilité des créneaux par date
-- ============================================================
create or replace view public.slot_availability as
select
  ts.id as time_slot_id,
  ts.restaurant_id,
  ts.day_of_week,
  ts.start_time,
  ts.end_time,
  ts.capacity,
  ts.is_active,
  d.reservation_date,
  coalesce(r.reserved_count, 0) as reserved_count,
  ts.capacity - coalesce(r.reserved_count, 0) as available_spots
from public.time_slots ts
cross join (
  select current_date + generate_series(0, 30) as reservation_date
) d
left join (
  select
    time_slot_id,
    reservation_date,
    sum(party_size) as reserved_count
  from public.reservations
  where status not in ('cancelled', 'no_show')
  group by time_slot_id, reservation_date
) r on r.time_slot_id = ts.id and r.reservation_date = d.reservation_date
where ts.is_active = true
  and extract(dow from d.reservation_date) = ts.day_of_week;
