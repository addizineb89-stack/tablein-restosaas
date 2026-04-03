-- Table avis clients
create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  reviewer_name text not null,
  rating int not null check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamptz not null default now()
);

-- Index pour récupérer les avis d'un restaurant rapidement
create index if not exists reviews_restaurant_idx on public.reviews(restaurant_id, created_at desc);

-- Accès public en lecture (sans authentification)
alter table public.reviews enable row level security;

create policy "reviews_select" on public.reviews
  for select using (true);

create policy "reviews_insert" on public.reviews
  for insert with check (true);

-- Fonction pour mettre à jour rating + reviews_count sur le restaurant
create or replace function update_restaurant_rating()
returns trigger language plpgsql as $$
begin
  update public.restaurants
  set
    rating = (select round(avg(rating)::numeric, 1) from public.reviews where restaurant_id = NEW.restaurant_id),
    reviews_count = (select count(*) from public.reviews where restaurant_id = NEW.restaurant_id)
  where id = NEW.restaurant_id;
  return NEW;
end;
$$;

drop trigger if exists on_review_inserted on public.reviews;
create trigger on_review_inserted
  after insert on public.reviews
  for each row execute function update_restaurant_rating();
