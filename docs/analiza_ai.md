# Analiza: rezerwacja aut służbowych

## 1. Problemy w danych

Sprawdziłam przebieg (koniec − start), nakładanie się rezerwacji, ciągłość licznika i zgodność przebiegu z celem (oddział ≈ 190 km).

| Wiersze | Problem | Co mogło się wydarzyć |
|---|---|---|
| 3 i 4 | Transporter 04.11: rezerwacje się nakładają (09–17 i 13–16). Ewa startuje z licznikiem, z którym Marek oddał auto dopiero o 17:00. | Brak sprawdzenia zajętości; liczniki uzupełniane po fakcie „po kolei” albo Marek wrócił wcześniej. |
| 1 → 5 | Octavia: luka 122 km (45 398 → 45 520). | Wyjazd bez wpisu albo literówka. |
| 6 i 7 | Anna K. ma jednocześnie dwa auta (06.11, 12–15). | Rezerwacja za kogoś innego, „na zapas” albo pomyłka. Przebieg przypisany złej osobie. |
| 7 | 187 km w 3 godziny razem z pobytem w oddziale. | Godziny niezgodne z rzeczywistością (do wyjaśnienia). |
| 8 | Corolla: licznik końcowy mniejszy od startowego (−180 km). | Literówka; powinno być ok. 61 660. Prawdziwej wartości nie da się odtworzyć. |
| 9 | Serwis 10–12.11 zapisany jako jeden dzień, okres tylko w uwagach. | Arkusz nie obsługuje blokad wielodniowych. |
| 9 i 10 | Rezerwacja Transportera 11.11 w czasie serwisu. | Serwis skończył się wcześniej bez korekty albo rezerwacja niedostępnego auta. |
| 10 | 11.11 to dzień ustawowo wolny. | Błędna data albo wyjazd w święto (do wyjaśnienia). |
| 11 | Rezerwacja przez noc (16:00–09:00) przy jednej dacie; brak licznika końcowego („oddam jutro”). | Arkusz nie obsługuje rezerwacji wielodniowych; zwrotu nikt nie zamknął. |
| 11 i 12 | Ewa bierze Octavię o 08:00, choć Tomasz ma ją do 09:00. Start Ewy 46 080 = 45 890 + 190. | Tomasz oddał auto bez wpisu, więc w rozliczeniu ma 0 km. |

**Problemy samego arkusza:** brak kontroli konfliktów (3 kolizje na 12 wierszy), liczniki niepilnowane, data bez roku i godziny jako tekst, jedna kolumna „Osoba” (rezerwujący czy kierowca?), brak faktycznej godziny zwrotu, inicjały zamiast osób.

## 2. Główny problem

**Firma nie ma wiarygodnej informacji, kto, kiedy i którym autem jeździ i ile przejechał.** Arkusz przyjmuje każdy wpis, a jego uzupełnianie jest oderwane od faktycznego wydania i zwrotu auta.

**Objawy:** podwójne rezerwacje i kolizje z serwisem (3/4, 9/10, 11/12); błędne lub brakujące liczniki (1 → 5, 8, 11); przebieg przypisany złej osobie lub nikomu (6/7, 11); księgowość nie może rzetelnie rozliczyć paliwa; ważne informacje lądują w uwagach.

**Przyczyny:**
1. Brak walidacji: można zarezerwować zajęte auto i wpisać licznik mniejszy niż przy wydaniu.
2. Zwrot z licznikiem nie jest obowiązkowy, więc jest wpisywany po fakcie albo wcale.
3. Nikt nie odpowiada za proces; reguły zależą od dyscypliny ludzi.
4. Struktura danych nie pasuje do rzeczywistości: brak pełnej daty i godziny, rezerwacji wielodniowych, statusu „serwis”.
5. *(Hipoteza)* Wpis jest niewygodny, zwłaszcza z telefonu, więc ludzie go pomijają.

**Wniosek:** reguły ma pilnować system, nie ludzie, a rezerwacja ma być szybsza niż wpis do arkusza.

## 3. Pytania przed rozpoczęciem budowy

1. **Księgowość:** Jakich danych potrzebujecie co miesiąc i w jakiej formie? Czy wystarczą km na auto i osobę, czy potrzebne są też tankowania?
2. **Kierownik biura:** Jak dziś wygląda wydanie i zwrot (kluczyki, odczyt licznika)? Co się dzieje, gdy ktoś nie odda auta na czas?
3. **Kierownik i prezes:** Kto może zmieniać cudze rezerwacje, blokować auto na serwis i widzieć przebiegi innych?
4. **Pracownik IT:** Z jakim wyprzedzeniem i na ile zwykle rezerwujesz? Czy zdarzają się wyjazdy kilkudniowe lub rezerwacje za kogoś? Co dziś zniechęca do wpisu?
5. **Prezes:** Po czym za miesiąc poznasz, że system się przyjął? Czy wprowadzisz zasadę „bez rezerwacji w aplikacji nie bierzesz auta”?

## 4. Zakres MVP

Kompromis: **pracownik wpisuje minimum, a dane dla księgowości powstają przy okazji.** Rezerwacja to 3 pola, a licznik wpisuje się tylko przy odbiorze (podpowiedziany, zwykle wystarczy potwierdzić) i przy zwrocie.

1. **Lista aut z zajętością:** status każdego auta (wolne / zajęte / serwis) i najbliższe rezerwacje, czytelne na telefonie.
2. **Rezerwacja:** auto, od, do (cel opcjonalny); także przez noc i na kilka dni. Kolizje blokuje baza danych.
3. **Odbiór i zwrot z licznikiem:** przy odbiorze licznik podpowiedziany z ostatniego zwrotu; przy zwrocie licznik nie mniejszy niż przy odbiorze. „Moje rezerwacje” z anulowaniem.
4. **Rola administratora** (kierownik biura, księgowość): blokada serwisowa, zmiana i anulowanie cudzych rezerwacji, korekta licznika.
5. **Raport miesięczny:** km na auto i na osobę oraz lista problemów (niezamknięte zwroty, rozbieżności licznika).

**Celowo na później:** powiadomienia e-mail/push, tankowania i koszty, eksport CSV i integracja z księgowością, rezerwacja w imieniu innej osoby, rezerwacje cykliczne, historia zmian, logowanie przez konto firmowe. Uzasadnienie: żadna z tych funkcji nie jest potrzebna, żeby usunąć przyczyny z punktu 2, a każda wydłuża formularz lub czas budowy.

## 5. Reguły działania

**Rezerwacja jest niedozwolona, gdy:**
- nakłada się z inną rezerwacją lub blokadą serwisową tego auta;
- koniec nie jest późniejszy niż początek albo początek jest w przeszłości;
- użytkownik ma niezamknięty zwrot po terminie.

**Licznik:** przy odbiorze nie mniejszy niż przy ostatnim zwrocie, a przy zwrocie nie mniejszy niż przy odbiorze. Rozbieżność między ostatnim zwrotem a odbiorem trafia do raportu jako problem.

**Auto nie wróciło na czas:** rezerwacja nie kończy się sama, tylko dostaje status „po terminie”, widoczny dla wszystkich. Auto jest zajęte do zwrotu. Kierowca może przedłużyć rezerwację, jeśli nie koliduje z następną. W razie kolizji osoba z kolejną rezerwacją widzi ostrzeżenie, a administrator przydziela inne auto lub zmienia rezerwację.

**Kto co zmienia:**
- Pracownik: tworzy własne rezerwacje, skraca je lub anuluje przed odbiorem, odbiera i zwraca własne auto. Po zwrocie nie zmienia licznika.
- Administrator: wszystko powyżej dla wszystkich rezerwacji, blokady serwisowe, korekty liczników.

**Kto co widzi:** wszyscy widzą zajętość aut z nazwiskiem rezerwującego (żeby wiedzieć, z kim się dogadać). Pracownik widzi własne przebiegi, administrator wszystkie oraz raport.

## 6. Miary sukcesu po miesiącu

1. **Kompletność danych:** co najmniej 95% rezerwacji ma zamknięty zwrot z licznikiem najpóźniej następnego dnia; księgowość robi rozliczenie bez ręcznych poprawek.
2. **Brak kolizji:** zero sytuacji, w których dwie osoby przychodzą po to samo auto (według kierownika biura).
3. **Używanie aplikacji:** wszystkie wyjazdy w miesiącu są zarejestrowane w aplikacji, a arkusz nie jest już używany.
