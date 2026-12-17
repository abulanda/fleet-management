-- 04_fuel_and_cars.sql: zdjęcie i średnie spalanie auta, średnie ceny paliwa.
-- Uruchamiane po 03_grants.sql, PRZED wdrożeniem kodu, który z tego korzysta.

alter table public.cars
  add column image_url text check (image_url like 'https://%'),
  add column fuel_per_100km numeric(4,1) check (fuel_per_100km > 0);

-- Średnia cena paliwa obowiązuje od podanego dnia do następnego wpisu,
-- więc nowa cena nie zmienia kosztu starszych wyjazdów.
create table public.fuel_prices (
  valid_from date primary key,
  price_per_liter numeric(5,2) not null check (price_per_liter > 0)
);

alter table public.fuel_prices enable row level security;
create policy "administrator czyta ceny paliwa" on public.fuel_prices
  for select to authenticated using (public.is_admin());

revoke all on public.fuel_prices from anon, authenticated;
grant select on public.fuel_prices to authenticated;
grant select, insert, update, delete on public.fuel_prices to service_role;
