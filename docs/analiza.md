# Analiza: rezerwacja aut służbowych

## 1. Problemy w danych

Sprawdzono przebiegi, nakładanie się rezerwacji, ciągłość licznika i zgodność przebiegu z celem (oddział ≈ 190 km). Kolumna „Problem” to fakty, kolumna obok to hipotezy.

**Niespójności w danych:**

| ID | Wiersze | Problem | Możliwe wyjaśnienia (hipotezy) |
|---|---|---|---|
| P1 | 3 i 4 | Transporter 04.11: rezerwacje 09–17 i 13–16 się nakładają; Ewa startuje z licznikiem końcowym Marka. | Arkusz przyjął kolizję; Marek wrócił wcześniej albo liczniki wpisywano po fakcie. Zgłoszenie kierownika („rano”) nie pasuje wprost do tych wierszy. |
| P2 | 1 → 5 | Octavia: luka 122 km (45 398 → 45 520). | Wyjazd bez wpisu albo literówka. |
| P3 | 6 i 7 | Anna K. ma dwa auta naraz (06.11, 12–15); oba przebiegi zgadzają się z kolejnymi wierszami. | Jednym autem jechał ktoś inny albo godziny nie są faktyczne. Liczniki uwiarygadniają wpisy, ale nie godziny. |
| P5 | 8 | Corolla: licznik końcowy 61 290 mniejszy od startowego 61 470, a nawet od startu z w. 6. | Najprawdopodobniej błędny licznik końcowy (start zgadza się z w. 6). Prawdziwej wartości nie da się odtworzyć. |
| P7 | 9 i 10 | Rezerwacja Transportera 11.11, choć według uwagi serwis trwa do 12.11. | Skutek P6: serwis mógł skończyć się wcześniej albo zarezerwowano niedostępne auto. |
| P9 | 11 | Octavia: brak licznika końcowego („oddam jutro”). | Zwrotu nikt nie zamknął. |
| P10 | 11 i 12 | Ewa bierze Octavię 13.11 o 08:00, choć rezerwacja Tomasza trwa do 09:00; jej start = 45 890 + 190. | Tomasz oddał auto wcześniej bez wpisu. Przebiegu tej rezerwacji nie da się jednoznacznie ustalić; 190 km pasuje do wyjazdu do oddziału. |

**Ograniczenia arkusza** (wspólne przyczyny niespójności):
- **P6** (w. 9): brak daty końca; okres serwisu tylko w uwagach.
- **P11** (w. 11): wyjazd przez noc zapisany przy jednej dacie.
- **P12**: nie wiadomo, czy godziny są planowane, czy faktyczne; brak czasu odbioru i zwrotu (P1, P3, P10).
- Pozostałe: data bez roku, godziny jako tekst, „Osoba” – rezerwujący czy kierowca? (P3), inicjały zamiast nazwisk.

## 2. Główny problem

**Firma nie ma wiarygodnej informacji, kto, kiedy i którym autem jeździ i ile przejechał.**

**Objawy:** kolizje (P1, P7, P10, zgłoszenie kierownika), brakujące lub sprzeczne liczniki (P2, P5, P9, P10), niepewne, kto jechał (P3). Skutek (wniosek): księgowość nie ma pewnych danych do rozliczenia paliwa.

**Przyczyny:**
1. Arkusz niczego nie pilnuje: przyjmuje kolizje i błędne liczniki, a zwrot nie jest wymagany. *(fakt)*
2. Struktura danych nie pasuje do rzeczywistości (P6, P11, P12). *(fakt)*
3. Nikt nie odpowiada za proces. *(wypowiedź kierownika)*
4. Wpis jest niewygodny, zwłaszcza z telefonu, więc ludzie go pomijają. *(hipoteza)*

**Wniosek:** przyczyny 1, 2 i 4 usunie aplikacja: reguły pilnowane w bazie i krótki formularz. Przyczyna 3 wymaga decyzji, że aplikacja jest jedynym sposobem rezerwacji auta *(założenie, pytanie 5)*.

## 3. Pytania przed rozpoczęciem budowy

1. **Księgowość:** Czy do rozliczenia paliwa wystarczą km na auto i osobę, czy potrzebny jest też cel i trasa każdego wyjazdu (np. ewidencja przebiegu do VAT)?
2. **Kierownik biura:** Jak dziś wygląda wydanie i zwrot auta i czy auto zawsze odbiera osoba, która je zarezerwowała?
3. **Prezes i kierownik:** Kto będzie odpowiadał za auta: serwis, spóźnione zwroty i zmiany cudzych rezerwacji?
4. **Pracownik IT:** Jakie problemy sprawia Ci obecny arkusz i jakiej funkcji w nim brakuje?
5. **Prezes:** Czy wprowadzisz zasadę, że bez rezerwacji w aplikacji nie można wziąć auta?

## 4. Zakres MVP

**Kompromis:** pracownik wpisuje tylko to, czego system nie może wiedzieć: cel i licznik przy zwrocie. Osobę, czas odbioru i licznik startowy aplikacja zna sama, więc księgowość dostaje komplet danych.

1. **Logowanie i ekran główny:** logowanie e-mailem i hasłem; lista aut ze statusem (wolne / zarezerwowane / zajęte / po terminie / serwis) oraz własne rezerwacje z anulowaniem. Czytelne na telefonie.
2. **Rezerwacja tylko na siebie:** auto, od, do, cel (z listy albo wpisany), opcjonalne uwagi. Także przez noc i na kilka dni.
3. **Odbiór i zwrot:** przy odbiorze potwierdzenie podpowiedzianego licznika, przy zwrocie wpis licznika.
4. **Administrator** (kierownik, księgowość): blokady serwisowe, anulowanie rezerwacji, zamykanie cudzych zwrotów.
5. **Raport miesięczny:** km na auto i osobę z celami wyjazdów oraz lista problemów (niezamknięte zwroty, rozbieżności licznika).

**Założenia:** cel jest obowiązkowy, jak w arkuszu; rezerwujący jest kierowcą; lista celów pochodzi z danych z listopada; pełna ewidencja do VAT zależy od odpowiedzi księgowości.

**Celowo na później:** powiadomienia (zastępuje je status „po terminie”), tankowania i koszty, eksport i integracja z księgowością, ewidencja do VAT, rezerwacja za kogoś, edycja i przedłużanie rezerwacji, korekta licznika w aplikacji, edycja listy celów, rezerwacje cykliczne, historia zmian, logowanie kontem firmowym. Żadna z tych funkcji nie jest potrzebna, żeby usunąć przyczyny z punktu 2, a każda wydłuża formularz albo czas budowy.

## 5. Reguły działania

**Rezerwacja jest niedozwolona, gdy:** auto jest w tym czasie zarezerwowane lub w serwisie; ta sama osoba ma już wtedy rezerwację; koniec nie jest późniejszy niż początek albo początek jest ponad 10 minut wstecz; użytkownik ma niezamknięty zwrot po terminie.

**Odbiór** jest możliwy od 10 minut przed startem, gdy poprzedni zwrot tego auta jest zamknięty i nie trwa inna rezerwacja ani serwis. Kierowca ma najwyżej jedno odebrane auto. Wcześniejszy zwrot od razu zwalnia auto.

**Licznik:** przy odbiorze podpowiadany z ostatniego zwrotu i nie mniejszy od niego, przy zwrocie nie mniejszy niż przy odbiorze. Większa wartość przy odbiorze trafia do raportu jako rozbieżność.

**Spóźnienie:** rezerwacja nie kończy się sama, tylko dostaje status „po terminie”, a auto jest zajęte do zwrotu. Następna osoba widzi ostrzeżenie i może wziąć inne auto; w razie sporu decyduje administrator. Ograniczenie MVP: auto po terminie da się zarezerwować od teraz, bo baza sprawdza zaplanowane godziny.

**Kto co zmienia:** pracownik tworzy własne rezerwacje i anuluje je przed odbiorem, odbiera i zwraca własne auto, a po zwrocie nie zmienia licznika. Administrator ustawia blokady serwisowe, anuluje dowolne rezerwacje przed odbiorem i zamyka cudze zwroty.

**Kto co widzi:** wszyscy widzą zajętość aut z nazwiskiem rezerwującego (żeby wiedzieć, z kim się dogadać). Pracownik nie widzi cudzych przebiegów, administrator widzi wszystkie oraz raport.

**Pilnowanie reguł:** kolizje i licznik w bazie danych (także przy jednoczesnych kliknięciach). Zalogowani tylko odczytują dane według zasad dostępu w Supabase (RLS); każdy zapis idzie przez serwer, który sprawdza osobę, rolę i właściciela rezerwacji.

## 6. Miary sukcesu po miesiącu

1. **Komplet danych:** w dniu rozliczenia każdy wyjazd ma cel i zamknięty zwrot z licznikiem; księgowość nie dopytuje kierowców.
2. **Wiarygodne liczniki:** w skali miesiąca rozbieżności licznika przy odbiorze (jazdy bez rezerwacji albo błędy wpisu) dotyczą mniej niż 10% wyjazdów (dziś 3 z 11); arkusz nie jest używany. Próg do uzgodnienia z prezesem.
3. **Brak kolizji:** zero sytuacji, w których dwie osoby przychodzą po to samo auto (według kierownika).
