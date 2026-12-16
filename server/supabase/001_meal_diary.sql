create table public.logged_meals (
  owner text not null,
  id uuid not null,
  logged_at timestamptz not null default now(),
  items jsonb not null,
  totals jsonb not null,
  primary key (owner, id)
);

create index logged_meals_owner_day on public.logged_meals (owner, logged_at desc);

create table public.meal_estimate_usage (
  owner text not null,
  utc_day date not null,
  requests integer not null,
  primary key (owner, utc_day)
);

alter table public.logged_meals enable row level security;
alter table public.meal_estimate_usage enable row level security;
revoke all on public.logged_meals, public.meal_estimate_usage from public, anon, authenticated;
grant select, insert on public.logged_meals to service_role;
grant select, insert, update on public.meal_estimate_usage to service_role;

create function public.reserve_meal_estimate(meal_owner text, daily_limit integer)
returns boolean
language sql
set search_path = ''
as $$
  with reserved as (
    insert into public.meal_estimate_usage (owner, utc_day, requests)
    values (meal_owner, (now() at time zone 'UTC')::date, 1)
    on conflict (owner, utc_day) do update
      set requests = meal_estimate_usage.requests + 1
      where meal_estimate_usage.requests < daily_limit
    returning 1
  )
  select exists (select 1 from reserved)
$$;

revoke all on function public.reserve_meal_estimate(text, integer) from public, anon, authenticated;
grant execute on function public.reserve_meal_estimate(text, integer) to service_role;
