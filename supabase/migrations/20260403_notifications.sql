-- Notifications table for restaurant owners
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  type text not null check (type in ('reservation', 'review', 'order')),
  title text not null,
  message text not null,
  read boolean default false not null,
  created_at timestamptz default now() not null
);

alter table public.notifications enable row level security;

create policy "Owners can view their notifications"
  on public.notifications for select
  using (
    restaurant_id in (
      select id from public.restaurants where owner_id = auth.uid()
    )
  );

create policy "Owners can update their notifications"
  on public.notifications for update
  using (
    restaurant_id in (
      select id from public.restaurants where owner_id = auth.uid()
    )
  );

-- Allow service role to insert
create policy "Service role can insert notifications"
  on public.notifications for insert
  with check (true);

create index if not exists notifications_restaurant_id_idx on public.notifications(restaurant_id);
create index if not exists notifications_read_idx on public.notifications(read);
