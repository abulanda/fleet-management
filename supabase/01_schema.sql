-- =====================================================================
-- 01_schema.sql — struktura bazy danych aplikacji do rezerwacji aut
-- Uruchamiane raz w Supabase: SQL Editor → wklej całość → Run.
-- Odwołania typu (P3), (5.3), (I.4) wskazują miejsca w docs/analiza.md
-- i docs/ai_review.md, z których wynika dana reguła.
-- =====================================================================

-- Rozszerzenie potrzebne do ograniczeń "EXCLUDE" z porównaniem uuid (=)
-- i przedziałów czasu (&&) w jednym indeksie.
create extension if not exists btree_gist;


-- ---------------------------------------------------------------------
-- PROFILES — kto jest kim. Jeden wiersz na konto z Supabase Auth.
-- ---------------------------------------------------------------------
create table public.profiles (
  id        uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (length(trim(full_name)) > 0),
  role      text not null default 'employee' check (role in ('employee', 'admin'))
);


-- ---------------------------------------------------------------------
-- CARS — auta służbowe.
-- initial_odometer: stan licznika przed pierwszym wyjazdem w aplikacji
-- (podpowiedź przy pierwszym odbiorze, bo nie ma jeszcze żadnego zwrotu).
-- ---------------------------------------------------------------------
create table public.cars (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  plate            text not null unique,
  initial_odometer integer not null check (initial_odometer >= 0)
);


-- ---------------------------------------------------------------------
-- blocking_end — do kiedy rezerwacja blokuje auto (decyzja I.1).
--  * zwykle do zaplanowanego końca (ends_at),
--  * wcześniejszy zwrot zwalnia auto od chwili zwrotu (returned_at),
--  * spóźniony zwrot NIE wydłuża blokady (least), żeby zapis zwrotu
--    nie kolidował z następną rezerwacją,
--  * greatest(starts_at, …) chroni przed odwróconym przedziałem, gdy ktoś
--    odebrał auto przed startem (tolerancja 10 min) i oddał przed startem.
-- ---------------------------------------------------------------------
create or replace function public.blocking_end(
  starts_at timestamptz, ends_at timestamptz, returned_at timestamptz
) returns timestamptz
language sql immutable
as $$
  select greatest(starts_at, least(ends_at, coalesce(returned_at, ends_at)))
$$;


-- ---------------------------------------------------------------------
-- RESERVATIONS — wyjazdy i blokady serwisowe w jednej tabeli (decyzja 4.5).
-- ---------------------------------------------------------------------
create table public.reservations (
  id                 uuid primary key default gen_random_uuid(),
  car_id             uuid not null references public.cars (id),
  user_id            uuid references public.profiles (id),  -- kierowca; puste przy serwisie (I.6)
  type               text not null default 'trip' check (type in ('trip', 'service')),

  -- zaplanowany przedział (P6, P11: pełna data i godzina, także przez noc)
  starts_at          timestamptz not null,
  ends_at            timestamptz not null,

  purpose            text,  -- cel wyjazdu, wymagany przy wyjeździe (4.3)
  notes              text,  -- uwagi, opcjonalne

  status             text not null default 'planned'
                     check (status in ('planned', 'active', 'closed', 'cancelled')),

  -- faktyczny odbiór i zwrot (P12)
  picked_up_at       timestamptz,
  odometer_suggested integer check (odometer_suggested >= 0),  -- co podpowiedziała aplikacja (4.1)
  odometer_start     integer check (odometer_start >= 0),      -- co potwierdził kierowca
  returned_at        timestamptz,
  odometer_end       integer check (odometer_end >= 0),

  created_at         timestamptz not null default now(),

  -- Koniec rezerwacji musi być późniejszy niż początek.
  constraint ends_after_start check (ends_at > starts_at),

  -- Wyjazd ma kierowcę i niepusty cel; serwis nie ma kierowcy (I.6).
  constraint trip_or_service check (
       (type = 'trip'    and user_id is not null and length(trim(coalesce(purpose, ''))) > 0)
    or (type = 'service' and user_id is null)
  ),

  -- Serwisu się nie odbiera ani nie zwraca: tylko zaplanowany albo anulowany.
  constraint service_not_picked_up check (type = 'trip' or status in ('planned', 'cancelled')),

  -- Spójność statusu z danymi (żeby nie powstał drugi P9):
  -- odebrana/zamknięta rezerwacja ma godzinę odbioru i licznik startowy,
  constraint pickup_data_present check (
    status not in ('active', 'closed') or (picked_up_at is not null and odometer_start is not null)
  ),
  -- zamknięta rezerwacja ma godzinę zwrotu i licznik końcowy.
  constraint return_data_present check (
    status <> 'closed' or (returned_at is not null and odometer_end is not null)
  ),

  -- Licznik przy zwrocie nie mniejszy niż przy odbiorze (wymaganie zadania, P5).
  constraint odometer_end_not_less check (odometer_end >= odometer_start),

  -- Zwrot nie może być wcześniejszy niż odbiór.
  constraint return_after_pickup check (returned_at >= picked_up_at),

  -- BLOKADA PODWÓJNYCH REZERWACJI W BAZIE (P1, P7, P10):
  -- dwie nieanulowane rezerwacje tego samego auta nie mogą mieć wspólnego
  -- czasu. Działa też przy jednoczesnych kliknięciach: baza przepuści tylko
  -- jeden zapis, drugi zostanie odrzucony.
  constraint no_car_overlap exclude using gist (
    car_id with =,
    tstzrange(starts_at, public.blocking_end(starts_at, ends_at, returned_at), '[)') with &&
  ) where (status <> 'cancelled'),

  -- Jedna osoba nie ma dwóch wyjazdów naraz (P3, 5.2).
  constraint no_driver_overlap exclude using gist (
    user_id with =,
    tstzrange(starts_at, public.blocking_end(starts_at, ends_at, returned_at), '[)') with &&
  ) where (status <> 'cancelled' and type = 'trip')
);

-- Najwyżej jedna odebrana (niezwrócona) rezerwacja na auto (I.5):
-- dwa jednoczesne odbiory tego samego auta — drugi zostanie odrzucony.
create unique index one_active_per_car on public.reservations (car_id) where status = 'active';

-- Najwyżej jedno odebrane auto na kierowcę (I.7): pracownik nie odbierze
-- kolejnego auta, dopóki nie zwróci poprzedniego — także wtedy, gdy kolejną
-- rezerwację zrobił wcześniej, a poprzednie auto oddaje po terminie.
create unique index one_active_per_driver on public.reservations (user_id) where status = 'active';


-- ---------------------------------------------------------------------
-- UPRAWNIENIA (I.4): użytkownicy tylko czytają.
-- Wszystkie zapisy idą przez akcje serwerowe z kluczem serwisowym, które
-- same sprawdzają zalogowanego użytkownika i jego rolę.
-- Supabase domyślnie nadaje rolom anon/authenticated pełne prawa do nowych
-- tabel — odbieramy prawa zapisu wprost, niezależnie od RLS.
-- ---------------------------------------------------------------------
revoke all on public.profiles, public.cars, public.reservations from anon;
revoke insert, update, delete, truncate on public.profiles, public.cars, public.reservations from authenticated;

-- Czy zalogowany użytkownik jest administratorem? (używane w RLS)
-- security definer: funkcja czyta profiles z pominięciem RLS, żeby zasada
-- na reservations nie zależała od zasad na profiles.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  )
$$;

alter table public.profiles     enable row level security;
alter table public.cars         enable row level security;
alter table public.reservations enable row level security;

-- Każdy zalogowany widzi nazwiska (do zajętości aut) i auta.
create policy "zalogowani czytają profile" on public.profiles
  for select to authenticated using (true);

create policy "zalogowani czytają auta" on public.cars
  for select to authenticated using (true);

-- Pełne rezerwacje (z licznikami, celem i uwagami): tylko własne,
-- administrator wszystkie (analiza p. 5 „Kto co widzi”, decyzja I.3).
create policy "własne rezerwacje albo administrator" on public.reservations
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());


-- ---------------------------------------------------------------------
-- OCCUPANCY — zajętość aut dla wszystkich zalogowanych (decyzja I.3).
-- Tylko: auto, typ, status, godziny i nazwisko kierowcy.
-- BEZ liczników, celu i uwag. Tylko bieżące i przyszłe rezerwacje
-- (plus odebrane po terminie), bez historii wyjazdów innych osób.
-- Widok działa z prawami właściciela, czyli świadomie omija RLS tabeli
-- reservations — dlatego sam ogranicza kolumny i wiersze.
-- ---------------------------------------------------------------------
create view public.occupancy as
select
  r.id,
  r.car_id,
  r.type,
  r.status,
  r.starts_at,
  r.ends_at,
  p.full_name as driver_name
from public.reservations r
left join public.profiles p on p.id = r.user_id
where r.status = 'active'
   or (r.status = 'planned' and r.ends_at > now());

-- Widok bez prawa zapisu (prosty widok w Postgresie da się aktualizować,
-- a z prawami właściciela ominąłby RLS) i niedostępny bez logowania.
revoke all on public.occupancy from anon, authenticated, public;
grant select on public.occupancy to authenticated;
