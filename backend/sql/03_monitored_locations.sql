create table public.monitored_locations (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references public.profiles (user_id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 100),
  lat           double precision not null check (lat between -90 and 90),
  lon           double precision not null check (lon between -180 and 180),
  -- NULL = valoarea din notification_settings
  radius_km     double precision check (radius_km between 1 and 1000),
  min_magnitude double precision check (min_magnitude between 0 and 10),
  geom          geography(Point, 4326) not null generated always as
                (st_setsrid(st_makepoint(lon, lat), 4326)::geography) stored
);

create index monitored_locations_geom_idx on public.monitored_locations using gist (geom);
create index monitored_locations_user_idx on public.monitored_locations (user_id);

alter table public.monitored_locations enable row level security;

create policy "locatii proprii"
  on public.monitored_locations for select
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.monitored_locations to service_role;
