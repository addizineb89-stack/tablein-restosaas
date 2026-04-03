-- Migration 002: Table payments pour CMI

create table public.payments (
  id uuid primary key default uuid_generate_v4(),
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  order_id text not null unique,
  type text not null check (type in ('subscription', 'setup')),
  plan text,
  amount numeric(10,2) not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  cmi_response jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_payments_restaurant_id on public.payments(restaurant_id);
create index idx_payments_order_id on public.payments(order_id);

alter table public.payments enable row level security;

-- Le gérant voit ses propres paiements
create policy "owner_reads_payments" on public.payments
  for select using (
    restaurant_id in (
      select id from public.restaurants where owner_id = auth.uid()
    )
  );

-- Seul le backend (service role) peut insérer/modifier
create policy "service_manages_payments" on public.payments
  for all using (auth.role() = 'service_role');
