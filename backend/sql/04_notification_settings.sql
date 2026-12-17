create table public.notification_settings (
  user_id       uuid primary key references public.profiles (user_id) on delete cascade,
  enabled       boolean not null default true,
  min_magnitude double precision not null default 4 check (min_magnitude between 0 and 10),
  radius_km     double precision not null default 100 check (radius_km between 1 and 1000),
  in_app        boolean not null default true,
  email         boolean not null default false
);

alter table public.notification_settings enable row level security;

create policy "setari proprii"
  on public.notification_settings for select
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.notification_settings to service_role;

create or replace function public.handle_new_profile()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.notification_settings (user_id) values (new.user_id);
  return new;
end;
$$;

create trigger on_profile_created
  after insert on public.profiles
  for each row execute function public.handle_new_profile();

insert into public.notification_settings (user_id)
select user_id from public.profiles
on conflict (user_id) do nothing;
