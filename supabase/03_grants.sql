-- =====================================================================
-- 03_grants.sql — jawne uprawnienia do tabel, widoku i funkcji
-- Uruchamiane po 01_schema.sql. Można uruchomić ponownie bez szkody.
--
-- Nowe projekty Supabase nie nadają automatycznie uprawnień do nowych
-- tabel rolom API (anon, authenticated, service_role). Bez tego nawet
-- klucz serwisowy dostaje "permission denied". Nadajemy tylko to, co
-- wynika z decyzji I.3 i I.4:
--   * authenticated (zalogowany użytkownik): TYLKO odczyt, dalej
--     ograniczany przez RLS (np. tylko własne rezerwacje),
--   * service_role (akcje serwerowe): odczyt i zapis,
--   * anon (niezalogowany): nic.
-- =====================================================================

grant usage on schema public to authenticated, service_role;

-- Zalogowany użytkownik: tylko odczyt (RLS decyduje, które wiersze).
grant select on public.profiles, public.cars, public.reservations to authenticated;
grant select on public.occupancy to authenticated;

-- Akcje serwerowe (klucz serwisowy): odczyt i zapis.
grant select, insert, update, delete on public.profiles, public.cars, public.reservations to service_role;
grant select on public.occupancy to service_role;

-- Funkcje używane w RLS i w ograniczeniach.
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.blocking_end(timestamptz, timestamptz, timestamptz) to authenticated, service_role;

-- Niezalogowany: żadnych praw (na wypadek gdyby projekt jednak je nadawał).
revoke all on public.profiles, public.cars, public.reservations, public.occupancy from anon;
revoke execute on function public.is_admin() from anon, public;
