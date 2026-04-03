alter table public.restaurants
  add column if not exists opening_hours jsonb;

comment on column public.restaurants.opening_hours is
  'Horaires d''ouverture: [{"day":"Lundi","open":"12:00","close":"22:00"}, ...]';
