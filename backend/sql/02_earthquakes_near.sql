create or replace function public.earthquakes_near(
  p_lat double precision,
  p_lon double precision,
  p_radius_km double precision,
  p_min_mag double precision default 0,
  p_limit int default 1000
)
returns table (
  id text,
  event_time timestamptz,
  lon double precision,
  lat double precision,
  depth_km double precision,
  magnitude double precision,
  place text,
  distance_km double precision
)
language sql
stable
set search_path = public, extensions
as $$
  select
    e.id, e.event_time, e.lon, e.lat, e.depth_km, e.magnitude, e.place,
    st_distance(e.geom, st_setsrid(st_makepoint(p_lon, p_lat), 4326)::geography) / 1000.0
  from public.earthquakes e
  where st_dwithin(
          e.geom,
          st_setsrid(st_makepoint(p_lon, p_lat), 4326)::geography,
          p_radius_km * 1000.0
        )
    and coalesce(e.magnitude, 0) >= p_min_mag
  order by 8
  limit p_limit;
$$;