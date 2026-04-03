-- ============================================================
-- PRIORITÉ 4 — Tables de croissance
-- ============================================================

-- Villes
create table if not exists public.cities (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  name_ar text,
  slug text not null unique,
  latitude float,
  longitude float,
  is_active boolean default true,
  restaurants_count integer default 0,
  image_url text,
  created_at timestamptz default now()
);

insert into public.cities (name, name_ar, slug, latitude, longitude) values
  ('Casablanca', 'الدار البيضاء', 'casablanca', 33.5731, -7.5898),
  ('Rabat',      'الرباط',         'rabat',      33.9716, -6.8498),
  ('Marrakech',  'مراكش',          'marrakech',  31.6295, -7.9811),
  ('Tanger',     'طنجة',           'tanger',     35.7595, -5.8340),
  ('Fès',        'فاس',            'fes',        34.0181, -5.0078),
  ('Agadir',     'أكادير',         'agadir',     30.4278, -9.5981),
  ('Meknès',     'مكناس',          'meknes',     33.8935, -5.5473),
  ('Oujda',      'وجدة',           'oujda',      34.6814, -1.9086)
on conflict (slug) do nothing;

-- Promotions
create table if not exists public.promotions (
  id uuid default gen_random_uuid() primary key,
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  title text not null,
  description text,
  promo_type text not null check (promo_type in ('percentage', 'fixed_price', 'special')),
  discount_value integer,
  start_date date not null,
  end_date date not null,
  active_days text[] default '{Lundi,Mardi,Mercredi,Jeudi,Vendredi,Samedi,Dimanche}',
  active_hours_start time default '00:00',
  active_hours_end time default '23:59',
  image_url text,
  status text not null default 'active' check (status in ('draft', 'active', 'expired')),
  created_at timestamptz default now()
);

alter table public.promotions enable row level security;

create policy "Public can view active promotions"
  on public.promotions for select using (status = 'active');

create policy "Owners can manage their promotions"
  on public.promotions for all
  using (restaurant_id in (select id from public.restaurants where owner_id = auth.uid()));

create index if not exists promotions_restaurant_idx on public.promotions(restaurant_id);
create index if not exists promotions_status_idx on public.promotions(status);
create index if not exists promotions_dates_idx on public.promotions(start_date, end_date);

-- Favoris clients
create table if not exists public.favorites (
  id uuid default gen_random_uuid() primary key,
  phone text not null,
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(phone, restaurant_id)
);

alter table public.favorites enable row level security;

create policy "Anyone can manage favorites by phone"
  on public.favorites for all using (true);

create index if not exists favorites_phone_idx on public.favorites(phone);
create index if not exists favorites_restaurant_idx on public.favorites(restaurant_id);

-- Points de fidélité
create table if not exists public.loyalty_points (
  id uuid default gen_random_uuid() primary key,
  phone text not null,
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  points integer not null default 0,
  action_type text not null check (action_type in ('reservation', 'order', 'review', 'first_visit')),
  created_at timestamptz default now()
);

alter table public.loyalty_points enable row level security;
create policy "Public access loyalty points" on public.loyalty_points for all using (true);

create index if not exists loyalty_phone_idx on public.loyalty_points(phone);
create index if not exists loyalty_restaurant_idx on public.loyalty_points(restaurant_id);

-- Récompenses fidélité (configurées par les restaurateurs)
create table if not exists public.loyalty_rewards (
  id uuid default gen_random_uuid() primary key,
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  name text not null,
  description text,
  points_required integer not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table public.loyalty_rewards enable row level security;

create policy "Public can view active rewards"
  on public.loyalty_rewards for select using (is_active = true);

create policy "Owners can manage their rewards"
  on public.loyalty_rewards for all
  using (restaurant_id in (select id from public.restaurants where owner_id = auth.uid()));

-- Vues de pages (analytics)
create table if not exists public.page_views (
  id uuid default gen_random_uuid() primary key,
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  visitor_id text not null,
  created_at timestamptz default now()
);

alter table public.page_views enable row level security;
create policy "Public can insert page views" on public.page_views for insert with check (true);
create policy "Owners can view their page views"
  on public.page_views for select
  using (restaurant_id in (select id from public.restaurants where owner_id = auth.uid()));

create index if not exists page_views_restaurant_idx on public.page_views(restaurant_id);
create index if not exists page_views_created_idx on public.page_views(created_at);
create index if not exists page_views_visitor_day_idx on public.page_views(restaurant_id, visitor_id, (created_at::date));
