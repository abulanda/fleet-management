# Auta służbowe: rezerwacja, odbiór i zwrot

MVP aplikacji, która zastępuje wspólny arkusz rezerwacji trzech aut służbowych.

- **Aplikacja:** https://fleet-management-peach.vercel.app
- **Analiza (część 1):** [`docs/analiza.md`](docs/analiza.md) (PDF: [`docs/analiza.pdf`](docs/analiza.pdf))
- **Praca z AI:** [`docs/ai_review.md`](docs/ai_review.md), czyli dziennik decyzji, oraz [`docs/analiza_ai.md`](docs/analiza_ai.md), czyli pierwotna wersja analizy wygenerowana przez AI, bez zmian

Dane kont testowych są w mailu z zadaniem, nie w repozytorium.

## Co robi aplikacja

**Pracownik** (telefon):
- widzi trzy auta ze statusem: wolne / zarezerwowane / zajęte / po terminie / serwis, z nazwiskiem osoby i najbliższymi terminami;
- rezerwuje auto na siebie albo na inną osobę, z podglądem dostępności na bieżąco: auto, od, do, cel z listy albo wpisany, opcjonalne uwagi;
- odbiera auto, potwierdzając podpowiedziany stan licznika, i zwraca je z wpisaniem licznika;
- anuluje własną rezerwację przed odbiorem.

**Administrator** (kierownik, księgowość):
- ustawia blokady serwisowe, anuluje dowolną rezerwację i zamyka cudze zwroty;
- dodaje i edytuje auta (zdjęcie, średnie spalanie), wpisuje średnie ceny paliwa i dodaje użytkowników;
- ogląda raport z dowolnego zakresu dat: km i szacowany koszt paliwa na auto i osobę, cele wyjazdów, rozbieżności licznika i niezamknięte zwroty; pobiera go jako CSV.

## Wymagane minimum z zadania

| Wymaganie | Gdzie |
|---|---|
| Logowanie e-mailem i hasłem | Supabase Auth, `components/login-form.tsx`; konta zakłada administrator, bez rejestracji |
| Lista trzech aut z przykładowymi danymi | `supabase/02_seed.sql`, ekran główny `app/page.tsx` |
| Brak rezerwacji zajętego auta | ograniczenie `no_car_overlap` w bazie (`supabase/01_schema.sql`) |
| Zwrot z licznikiem nie mniejszym niż przy wydaniu | ograniczenie `odometer_end_not_less` w bazie i akcja `returnCar` |
| Wdrożenie na Vercel | link wyżej |
| *Mile widziane:* blokada w bazie przy jednoczesnych kliknięciach | ograniczenia `exclude using gist` w Postgresie; test 20 jednoczesnych prób: zawsze przechodzi dokładnie jedna |

## Reguły z analizy i miejsce, w którym są pilnowane

Reguły pilnują: **baza** (ograniczenia w Postgresie, działają nawet przy obejściu aplikacji) i **akcja**, czyli kod serwera w `app/actions.ts` / `app/admin/actions.ts`. Przeglądarka tylko podpowiada.

| Reguła (analiza p. 5) | Baza | Akcja |
|---|---|---|
| Auto zarezerwowane lub w serwisie | `no_car_overlap` | komunikat po polsku |
| Ta sama osoba ma już wtedy rezerwację | `no_driver_overlap` | komunikat |
| Koniec nie później niż początek | `ends_after_start` | ✓ |
| Początek ponad 10 minut wstecz | | ✓ |
| Niezamknięty zwrot po terminie blokuje nowe rezerwacje | | ✓ |
| Odbiór dopiero po zamknięciu poprzedniego zwrotu | `one_active_per_car` | ✓ z czytelnym powodem |
| Odbiór od 10 min przed startem, gdy nie trwa inna rezerwacja ani serwis | | ✓ |
| Jeden kierowca, jedno odebrane auto | `one_active_per_driver` | ✓ |
| Licznik przy odbiorze ≥ ostatni zwrot; większy → rozbieżność w raporcie | | ✓, zapisane obie wartości |
| Licznik przy zwrocie ≥ przy odbiorze | `odometer_end_not_less` | ✓ |
| Odbiór, zwrot i anulowanie tylko własnych rezerwacji (pracownik) | | ✓ (cudza wygląda jak nieistniejąca) |
| Pracownik nie zapisuje nic z pominięciem aplikacji | brak praw zapisu dla zalogowanych (RLS tylko do odczytu) | zapis kluczem serwisowym po sprawdzeniu osoby i roli |
| Pracownik nie widzi cudzych przebiegów | RLS na `reservations`; zajętość aut przez widok `occupancy` bez liczników, celu i uwag | |
| Funkcje administratora | | rola sprawdzana w każdej akcji; strony `/admin` zwracają 404 dla pracownika |

## Uruchomienie lokalne

Wymagania: Node.js 20+, darmowe konto Supabase.

1. `npm install`
2. **Supabase:** nowy projekt, potem w **SQL Editor** uruchom kolejno:
   1. `supabase/01_schema.sql`: tabele, ograniczenia, RLS, widok `occupancy`;
   2. `supabase/03_grants.sql`: uprawnienia (nowe projekty Supabase nie nadają ich same);
   3. w **Authentication → Users** załóż konta (*Add user*, zaznacz *Auto Confirm User*): dwóch pracowników i administratora;
   4. `supabase/02_seed.sql`: auta i profile. Przed uruchomieniem zamień `EMAIL_PRACOWNIKA_1`, `EMAIL_PRACOWNIKA_2` i `EMAIL_KIEROWNIKA` na e-maile kont z punktu 3. Nie zapisuj prawdziwych adresów w repozytorium;
   5. `supabase/04_fuel_and_cars.sql`: zdjęcie i spalanie auta, średnie ceny paliwa;
   6. `supabase/05_car_photos.sql`: miejsce na zdjęcia aut (Supabase Storage).
3. W **Authentication → Sign In / Providers** wyłącz *Allow new users to sign up*. Konta zakłada tylko administrator.
4. Skopiuj `.env.example` do `.env.local` i uzupełnij wartości (tabela niżej).
5. `npm run dev` i otwórz http://localhost:3000

**Vercel:** zaimportuj repozytorium i ustaw te same trzy zmienne w *Settings → Environment Variables*. W Supabase (*Authentication → URL Configuration*) dodaj adres aplikacji na Vercel.

## Zmienne środowiskowe

| Zmienna | Skąd | Uwagi |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | publiczna |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | jw., *Publishable key* | publiczna; bez sesji nic nie odczyta (RLS) |
| `SUPABASE_SECRET_KEY` | jw., *Secret key* | **tajna**, tylko na serwerze (bez `NEXT_PUBLIC_`); używana wyłącznie w akcjach serwerowych |

Tylko do skryptów testowych (nie są potrzebne aplikacji): `TEST_EMPLOYEE1_EMAIL`, `TEST_EMPLOYEE1_PASSWORD`, `TEST_EMPLOYEE2_EMAIL`, `TEST_EMPLOYEE2_PASSWORD`, `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`.

Plik `.env.local` jest w `.gitignore`.

## Testy i dane pokazowe

- `node --env-file=.env.local scripts/db-tests.mjs`: 33 testy bazy. Sprawdzają uprawnienia (niezalogowany, dwóch pracowników, administrator), kolizje, jednoczesne rezerwacje i liczniki. Dane testowe w 2030 roku są sprzątane po teście.
- `node --env-file=.env.local scripts/demo-data.mjs a|b|c|d|e|clear`: dane pokazowe. `a` i `b`: statusy aut względem bieżącej godziny; `c`: raport i koszt paliwa (01–31.10.2025); `d`: podgląd dostępności; `e`: raport na prawdziwych autach (od 01.11.2026 do dzisiaj). Wiersze kolidujące z prawdziwymi rezerwacjami są pomijane.
- Każdy etap budowy był dodatkowo sprawdzony testami od początku do końca na serwerze lokalnym (formularze wysyłane tak jak w przeglądarce) oraz testami ręcznymi.

## Struktura projektu

| Ścieżka | Zawartość |
|---|---|
| `supabase/` | schemat, uprawnienia i dane początkowe (SQL) |
| `app/page.tsx` | ekran główny: własne rezerwacje i lista aut |
| `app/reserve/`, `app/reservations/[id]/` | rezerwacja; odbiór, zwrot i anulowanie |
| `app/actions.ts` | **akcje pracownika**: jedyne miejsce zapisu i reguł |
| `app/admin/` | panel, serwis, raport i **akcje administratora** |
| `lib/` | logika bez wyglądu: statusy aut, reguły odbioru, raport, czas polski |
| `components/` | formularze i elementy ekranu |
| `proxy.ts`, `lib/supabase/` | sesja, przekierowanie na logowanie, klienci Supabase |

Nowa reguła trafia zwykle do akcji w `app/actions.ts`, a jeśli ma działać niezależnie od aplikacji, także jako ograniczenie w bazie (nowy plik SQL w `supabase/`). Nowe pole: kolumna w SQL, pole w formularzu i zapis w akcji.

## Zmiany względem analizy

Analiza w [`docs/analiza.md`](docs/analiza.md) opisuje MVP oddane w zadaniu. Pierwotna wersja analizy jest w [`docs/analiza_ai.md`](docs/analiza_ai.md), a zmiany wprowadzone w trakcie budowy razem z powodami w [`docs/ai_review.md`](docs/ai_review.md) (wpisy I.1–I.12). Najważniejsze z nich: wcześniejszy zwrot zwalnia auto, doprecyzowane warunki odbioru, zapisy wyłącznie przez serwer, okrojony panel administratora (bez korekty licznika) i miara 2 liczona za cały miesiąc.

**Rozszerzenia po oddaniu MVP** (w analizie na liście „na później” albo poza zakresem): rezerwacja dla innej osoby, raport z dowolnego zakresu dat z eksportem do CSV, szacowany koszt paliwa, zdjęcia, dodawanie i edycja aut, dodawanie użytkowników. Koszt to km × średnie spalanie auta × średnia cena paliwa z dnia odbioru; gdy brakuje danych, raport podaje, czego brakuje, zamiast pokazywać 0 zł.

## Ograniczenia MVP

- Zmiana średniego spalania auta przelicza też koszt starszych wyjazdów (ceny paliwa mają daty, spalanie nie).
- Rezerwację zrobioną dla innej osoby może anulować tylko ta osoba albo administrator.
- Auto po terminie da się zarezerwować od zaplanowanego końca poprzedniej rezerwacji (opisane w analizie). Formularz ostrzega, że auto jeszcze nie wróciło, a odbioru nie będzie, dopóki zwrot nie zostanie zamknięty.
- Raport nie odróżnia zwrotu zamkniętego przez administratora od zwykłego, więc miara 1 może wyglądać lepiej niż w rzeczywistości. *(I.10)*
- Brak powiadomień: anulowanie przez administratora pracownik zobaczy dopiero w aplikacji.

## Wykorzystanie AI

Projekt powstał z Claude Code. Analizę i kod przygotowywało AI, a każda propozycja była weryfikowana punkt po punkcie, zanim trafiła do repozytorium. Decyzje, w tym odrzucone propozycje AI i wykryty testem błąd AI (I.9), są opisane w [`docs/ai_review.md`](docs/ai_review.md). Pierwotna analiza wygenerowana przez AI jest w [`docs/analiza_ai.md`](docs/analiza_ai.md). Aplikacja była budowana etapami, a każdy etap był testowany automatycznie i ręcznie przed zatwierdzeniem.

## Zdjęcia aut

Przykładowe zdjęcia z Wikimedia Commons (pokazują model, a nie konkretne auto firmy), wyświetlane przycięte:

- [Škoda Octavia](https://commons.wikimedia.org/wiki/File:%C5%A0koda_Octavia_IV_Scout_IMG_7906.jpg): Alexander-93, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [Toyota Corolla](https://commons.wikimedia.org/wiki/File:2023_Toyota_Corolla_Hybrid_(E210)_hatchback_IMG_9877.jpg): Alexander-93, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [VW Transporter](https://commons.wikimedia.org/wiki/File:Volkswagen_Transporter_T6_EDITION_30.jpg): User48PL, CC0
- [Dacia Duster](https://commons.wikimedia.org/wiki/File:Dacia_Duster_III_IMG_8961.jpg): Alexander-93, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [Ford Transit Custom](https://commons.wikimedia.org/wiki/File:Ford_Transit_Custom_(2023)_1X7A1605.jpg): Alexander-93, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
