-- Extensia PostGIS (e deja activă, comanda e sigură de rulat din nou)
create extension if not exists postgis with schema extensions;

-- 1. Cutremure
create table public.earthquakes (
  id          text primary key,              -- id-ul din USGS (ex: us7000abcd)
  event_time  timestamptz not null,
  lat         double precision not null,
  lon         double precision not null,
  depth_km    double precision,
  magnitude   double precision,
  place       text,
  source      text default 'USGS',
  geom        geography(Point, 4326) not null
);

create index earthquakes_geom_idx on public.earthquakes using gist (geom);
create index earthquakes_time_idx on public.earthquakes (event_time);
create index earthquakes_mag_idx  on public.earthquakes (magnitude);

-- 2. Profiluri și roluri
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role    text not null default 'user' check (role in ('user', 'admin'))
);

-- Creează automat profilul când se înregistrează un utilizator
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Securitate: fiecare utilizator își vede doar profilul lui
alter table public.profiles enable row level security;

create policy "profil propriu"
  on public.profiles for select
  using (auth.uid() = user_id);

-- Cutremurele sunt publice pentru citire
alter table public.earthquakes enable row level security;

create policy "cutremure publice"
  on public.earthquakes for select
  using (true);