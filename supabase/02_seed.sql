-- =====================================================================
-- 02_seed.sql — dane startowe
-- Uruchamiane po 01_schema.sql. Można uruchomić ponownie bez szkody.
-- =====================================================================

-- Trzy auta z zadania. Liczniki startowe to PRZYKŁADOWE dane oparte na
-- arkuszu z listopada (ostatnie wiarygodne odczyty), a nie rzeczywiste
-- przebiegi aut. Corolla: 61 470, a nie 61 290 — ostatni wpis to błąd P5.
insert into public.cars (name, plate, initial_odometer) values
  ('Skoda Octavia',  'RZ 1234A', 46130),
  ('Toyota Corolla', 'RZ 5678B', 61470),
  ('VW Transporter', 'RZ 9012C', 88670)
on conflict (plate) do nothing;

-- Profile kont testowych.
-- KROK 1: załóż konta w Supabase: Authentication → Users → Add user
--         (zaznacz "Auto Confirm User"). Hasła zostają u Ciebie.
-- KROK 2: wpisz poniżej adresy e-mail tych kont i uruchom ten plik.
-- Konto bez profilu nie ma dostępu do niczego w aplikacji.
insert into public.profiles (id, full_name, role)
select u.id, v.full_name, v.role
from (values
  ('EMAIL_PRACOWNIKA_1', 'Anna Kowalska',   'employee'),
  ('EMAIL_PRACOWNIKA_2', 'Jan Nowak',       'employee'),
  ('EMAIL_KIEROWNIKA',   'Kierownik Biura', 'admin')
) as v (email, full_name, role)
join auth.users u on lower(u.email) = lower(v.email)
on conflict (id) do update
  set full_name = excluded.full_name,
      role      = excluded.role;

-- Kontrola: powinny być 3 auta i tyle profili, ile kont założyłaś.
select (select count(*) from public.cars) as auta,
       (select count(*) from public.profiles) as profile;
