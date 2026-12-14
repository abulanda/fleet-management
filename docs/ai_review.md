# Weryfikacja analizy przygotowanej z AI

Ten plik pokazuje, jak sprawdzałam pierwszą wersję analizy wygenerowaną przez AI: co zmieniłam, co zostawiłam i dlaczego.

- `analiza_ai.md` to pierwotna wersja z czatu z Claude. Nie zmieniam jej.
- `analiza.md` to aktualna wersja, którą poprawiam punkt po punkcie.
- `ai_review.md` (ten plik) to zapis uwag i decyzji.

Wszystkie trzy pliki zostają w repozytorium. Można więc porównać pierwotną propozycję AI, moje uwagi i wersję końcową.

## Jak czytać wpisy

**Źródło uwagi:**
- **Ja**: moja własna uwaga.
- **Claude Code**: uwaga zgłoszona przez Claude Code podczas przeglądu.
- **Inne AI (nazwa)**: sugestia z innego narzędzia, np. ChatGPT albo Gemini.

**Rodzaj stwierdzenia:**
- **Fakt**: wynika wprost z treści zadania lub danych w arkuszu.
- **Hipoteza**: możliwe wyjaśnienie, którego nie da się potwierdzić bez rozmowy z użytkownikami.
- **Założenie**: przyjmuję to na potrzeby MVP, choć nie wynika z materiałów.

**Decyzja:** Przyjęta / Przyjęta częściowo / Odrzucona / Otwarta.

## Wzór wpisu

Wpisy do punktu 1 mają dłuższy format. Od punktu 2 stosuję krótszy:

```
### [punkt].[numer] Krótki tytuł

- Propozycja AI: co było w analiza_ai.md
- Uwaga (Ja / Claude Code / Inne AI): co jest nie tak albo czego brakuje
- Kontrargument: tylko jeśli był
- Decyzja: co ustaliłyśmy i dlaczego
- Implementacja: tylko jeśli decyzja istotnie zmienia MVP
```

---

## 1. Problemy w danych

Zapisuję tylko istotne wątpliwości, kontrargumenty i zmiany. Punkty, przy których od razu się zgodziłyśmy (P2, P6, P9), pomijam.

ID problemów się nie zmieniają: usunięte numery przepadają, nowe dostają kolejne.

### 1.1 Podział na kategorie

- Pierwotna propozycja: jedna tabela problemów i osobny akapit „Problemy samego arkusza”.
- Źródło uwagi: Ja. Zaproponowałam podział na błędy w danych, potencjalne nieprawidłowości i ograniczenia arkusza, bo część problemów ma wspólną przyczynę (P6, P7, P9).
- Kontrargumenty (Claude Code): prawie wszystkie problemy to fakty, bo dane są ze sobą sprzeczne. Niepewna jest dopiero ich interpretacja. Lepiej więc nazwać kategorię „niespójności w danych” niż „błędy”, a kolumnę z wyjaśnieniami opisać jako hipotezy.
- Decyzja: Przyjęta, z poprawką Claude Code.
  - Po usunięciu P8 kategoria „do wyjaśnienia” byłaby pusta, więc zostały dwie: niespójności (fakty) i ograniczenia arkusza (przyczyny).
  - P9 rozdzielone: brak licznika zostaje jako P9, jedna data przy wyjeździe przez noc to nowe P11.
  - Wspólne ograniczenie „planowane czy faktyczne godziny” to nowe P12.
- Wpływ na implementację: osobne pola na zaplanowany przedział i na faktyczny odbiór i zwrot; pełna data z godziną; blokada serwisowa z datą końca.
- Do pilnowania: ograniczenia arkusza częściowo pokrywają się z przyczynami w punkcie 2. Nie powtarzać ich, tylko się do nich odwołać.

### 1.2 P1: znaczenie godzin i wypowiedź kierownika

- Pierwotna propozycja: Ewa startuje z licznikiem, „z którym Marek oddał auto dopiero o 17:00”.
- Źródło uwagi: Ja. Nie wiemy, czy godziny są planowane, czy faktyczne.
- Kontrargumenty (Claude Code): przy obu odczytaniach dane są sprzeczne, a niepewna jest tylko przyczyna. Dodatkowo kierownik mówi o dwóch osobach *rano*, a Ewa ma 13:00, więc nie łączmy tej wypowiedzi z wierszami 3 i 4.
- Decyzja: Przyjęta. Niepewność co do godzin przeniesiona do ograniczenia P12. Dopisana uwaga, że wypowiedź kierownika nie pasuje wprost do tych wierszy.

### 1.3 P3: czy oba auta jeździły

- Pierwotna propozycja: rezerwacja za kogoś, „na zapas” albo pomyłka; „przebieg przypisany złej osobie” podany jako pewnik.
- Źródło uwagi: Ja. Przypisanie złej osobie to tylko możliwa konsekwencja.
- Kontrargumenty (Claude Code): liczniki obu wpisów zgadzają się z kolejnymi wierszami, więc oba auta jeździły, a hipoteza „na zapas” jest mało prawdopodobna.
- Moja odpowiedź: ciągłość liczników nie dowodzi, że auta jeździły w podanych godzinach. Zwiększa tylko wiarygodność wpisów.
- Decyzja: Przyjęta z moją korektą. Usunięta hipoteza „na zapas”, konsekwencja zapisana jako możliwość.

### 1.4 P4: usunięte

- Pierwotna propozycja: 187 km w 3 godziny razem z pobytem w oddziale wygląda podejrzanie.
- Źródło uwagi: Ja. Trasa w tym czasie jest możliwa, a czasu pobytu w oddziale nie znamy.
- Kontrargumenty (Claude Code): brak. Policzyłam: około 2 godzin 20 minut jazdy przy 80 km/h, zostaje około 40 minut. To krótko, ale możliwe.
- Decyzja: Usunięte. Nie ma danych wskazujących na błąd.

### 1.5 P5: szacowanie licznika i gdzie jest błąd

- Pierwotna propozycja: „Literówka; powinno być ok. 61 660”.
- Źródło uwagi: Ja. Nie szacujmy stanu licznika, bo nie wiemy, jaką trasę przejechano. Nie wiemy też, czy błąd jest w starcie, czy w końcu.
- Kontrargumenty (Claude Code): co do szacowania zgoda. Ale 61 290 jest mniejsze także od startu z wiersza 6 (61 300). Gdyby ta wartość była prawdziwa, błędne musiałyby być trzy inne wpisy. Zaproponowane sformułowanie: „niemal na pewno w liczniku końcowym”.
- Decyzja: Przyjęta częściowo. Szacunek usunięty. Argument z ciągłością licznika przyjęty, ale ze sformułowaniem „najprawdopodobniej” zamiast „niemal na pewno”.

### 1.6 P7: osobny problem czy część P6

- Pierwotna propozycja: osobny problem „rezerwacja w czasie serwisu”.
- Źródło uwagi: Ja. P7 wynika z P6, bo nie ma jednoznacznej daty końca serwisu.
- Kontrargumenty (Claude Code): przyczyna jest wspólna, ale P7 to osobna sprzeczność w danych. Z arkusza nie da się ustalić, czy auto było dostępne.
- Decyzja: P7 zostaje jako niespójność, z zaznaczonym powiązaniem z P6, które jest teraz ograniczeniem arkusza.

### 1.7 P8: usunięte wbrew rekomendacji Claude Code

- Pierwotna propozycja: 11.11 to dzień ustawowo wolny, więc błędna data albo wyjazd w święto.
- Źródło uwagi: Ja. Nie wiemy, czy firma nie realizuje wyjazdów w święta.
- Kontrargumenty (Claude Code): zostawić jako jedną linijkę „do wyjaśnienia”, bo w ocenie liczy się liczba znalezionych problemów.
- Moja odpowiedź: nie chcę dodawać problemów na siłę pod kryteria oceny. Nic nie wskazuje, że wyjazdy w święta są niedozwolone, więc to nie jest nieprawidłowość.
- Decyzja: Usunięte.

### 1.8 P10: sformułowanie o przebiegu

- Pierwotna propozycja: „Tomasz oddał auto bez wpisu, więc w rozliczeniu ma 0 km”.
- Źródło uwagi: Ja. Brak informacji o przebiegu nie oznacza 0 km. Różnica 190 km sugeruje wyjazd do oddziału, ale tak jak w P5 nie mamy pewności.
- Kontrargumenty: brak. Claude Code zaproponował „przebieg nie jest przypisany nikomu”, ale też to odrzuciłam.
- Decyzja: Przyjęte moje sformułowanie: „z dostępnych danych nie da się jednoznacznie ustalić przebiegu tej rezerwacji”.

## 2. Główny problem

### 2.1 Synchronizacja z punktem 1

- Propozycja AI: objawy opisane numerami wierszy. Wśród objawów „ważne informacje lądują w uwagach” i „księgowość nie może rzetelnie rozliczyć paliwa”, a także „przebieg przypisany złej osobie lub nikomu”. Brak walidacji i nieobowiązkowy zwrot podane jako dwie osobne przyczyny.
- Uwaga (Claude Code):
  - „Uwagi” to ograniczenie arkusza (P6), czyli przyczyna, nie objaw.
  - Problem księgowości to wniosek, nie fakt: księgowość mówi, czego potrzebuje, a nie że nie może rozliczyć.
  - Przypisanie przebiegu jest sprzeczne z ustaleniami do P3 i P10.
  - Zdanie „uzupełnianie oderwane od wydania i zwrotu” to hipoteza podana jako fakt.
  - Brak walidacji i nieobowiązkowy zwrot to jedna przyczyna: arkusz niczego nie wymusza.
- Decyzja: Przyjęte. Objawy opisane przez ID z punktu 1, problem księgowości jako skutek, przyczyna „struktura danych” odwołuje się do P6, P11 i P12 bez powtarzania treści. Każda przyczyna ma oznaczone źródło: fakt, wypowiedź albo hipoteza.

### 2.2 Obawa prezesa poza głównym problemem

- Propozycja AI: obawa prezesa niewymieniona w głównym problemie. Pośrednio pojawia się w wniosku: „rezerwacja ma być szybsza niż wpis do arkusza”.
- Uwaga (Ja): to nie jest główny problem. Jeśli aplikacja będzie jedynym sposobem rezerwacji, korzystanie z niej będzie niezbędne. Przy poprawnie działającym procesie księgowość nie będzie miała problemu z rozliczeniem.
- Kontrargument (Claude Code): arkusz też był wspólnym narzędziem, a ludzie go pomijali (P2, P9). Obowiązek jest warunkiem koniecznym, ale nie wystarczającym: ktoś może wziąć kluczyki bez rezerwacji albo nie zamknąć zwrotu. Poza tym „aplikacja jedynym sposobem” to założenie, które wymaga decyzji prezesa.
- Decyzja: Obawa prezesa zostaje poza głównym problemem. Obowiązek korzystania z aplikacji wpisany do wniosku jako założenie, z odesłaniem do pytania w punkcie 3. Przyczyna 4 (niewygoda) zostaje jako hipoteza, bo poprawna ścieżka musi być też najszybsza.

### 2.3 Wniosek powiązany z konkretnymi regułami

- Propozycja AI: „reguły ma pilnować system, nie ludzie, a rezerwacja ma być szybsza niż wpis do arkusza”.
- Uwaga (Ja): błędy licznika, takie jak P5, rozwiązuje zwykła walidacja (zwrot ≥ odbiór), a nie wygoda. Warto to napisać wprost.
- Kontrargument (Claude Code): zgoda, z zastrzeżeniem. Walidacja wyłapie wartości niemożliwe, ale nie wiarygodną literówkę, np. 61 920 zamiast 61 650. Trzeba o tym pamiętać przy miarach w punkcie 6.
- Decyzja: Przyjęte. Wniosek przypisuje do każdej przyczyny sposób jej usunięcia: reguły w bazie dla przyczyn 1 i 2, krótki formularz dla przyczyny 4, decyzja organizacyjna dla przyczyny 3.

## 3. Pytania przed rozpoczęciem budowy

### 3.1 Pięć pytań zamiast jedenastu

- Propozycja AI: 5 pozycji, ale prawie każda to 2–3 pytania, czyli razem około 11.
- Uwaga (Claude Code): zadanie prosi o 5 pytań. Każde powinno rozstrzygać konkretną niepewność z punktów 1–2 albo decyzję w MVP. Dlatego odpadły pytania, na które możemy odpowiedzieć sami: miary sukcesu (p. 6), spóźnienia i uprawnienia (p. 5) oraz tankowania, które i tak odkładamy na później.
- Decyzja: Przyjęte. Przy każdym pytaniu krótki dopisek, czego dotyczy.

### 3.2 Cel i trasa dla księgowości

- Propozycja AI: pytanie, czy księgowości wystarczą km, czy potrzebne są też tankowania.
- Uwaga (Claude Code): firma, która odlicza 100% VAT od paliwa, musi prowadzić ewidencję przebiegu pojazdu z celem i trasą wyjazdu (art. 86a ustawy o VAT). Ta informacja pochodzi z wiedzy AI, nie z materiałów zadania. Nie wiemy, czy firma z tego korzysta. Jeśli tak, cel staje się obowiązkowy, a to kłóci się z formularzem „3 pola, cel opcjonalny” w p. 4.
- Decyzja: Przyjęte jako pytanie 1. Wymaga sprawdzenia przy punkcie 4.

### 3.3 Wyjazdy kilkudniowe i rezerwacja za kogoś

- Propozycja AI: obie sprawy w pytaniu do pracownika IT.
- Uwaga (Ja): pytanie o wyjazdy kilkudniowe jest zbędne, bo dane pokazują, że takie wyjazdy się zdarzają (P11). Rezerwacja za kogoś to raczej pytanie do kierownika lub prezesa.
- Decyzja: Pytanie o wyjazdy kilkudniowe usunięte. Pełna data i godzina początku i końca obsłuży je bez względu na odpowiedź. Rezerwację za kogoś dołączyłam do pytania 2, do kierownika, bo to on wydaje auta i dotyczy to tej samej chwili.

### 3.4 Pytanie do pracownika IT

- Propozycja AI: „Co dziś zniechęca do wpisu?” (jedno z trzech pytań w pozycji 4).
- Uwaga (Ja): zebrać proste wymagania biznesowe: co zniechęca, co sprawi, że formularz będzie przejrzysty i wygodny.
- Kontrargument (Claude Code): pytanie o wymarzony formularz daje listę życzeń i zachęca do rozszerzania zakresu. Lepiej pytać o doświadczenia z obecnym arkuszem. Takie pytanie przy okazji sprawdza przyczynę 4 z punktu 2.
- Decyzja: Połączenie obu podejść: „Jakie problemy sprawia Ci obecny arkusz i jakiej funkcji w nim brakuje?”. Pytanie zbiera wymagania, ale opiera się na doświadczeniach z arkuszem.

## 4. Zakres MVP

_Decyzję 4.1 podjęłyśmy podczas pracy nad punktem 2._

### 4.1 Licznik startowy: automatycznie czy z potwierdzeniem

- Propozycja AI: przy odbiorze licznik podpowiedziany z ostatniego zwrotu, „zwykle wystarczy potwierdzić”.
- Uwaga (Ja): najlepiej to w pełni zautomatyzować. Aplikacja pobiera z bazy stan z ostatniego zwrotu i odświeża go w chwili wynajęcia. Ewentualnie zostawić wpis ręczny, skoro licznik końcowy i tak wpisujemy ręcznie.
- Kontrargument (Claude Code):
  - Pełna automatyzacja ukrywa luki i przypisuje je kolejnemu kierowcy. Przy P2 następny kierowca dostałby w rozliczeniu 305 km zamiast 183 km i nikt by tego nie zauważył.
  - Potwierdzenie przy odbiorze to druga osoba, która patrzy na ten sam licznik. Wyłapuje więc też literówki poprzedniego kierowcy przy zwrocie.
- Decyzja: Przyjęta rekomendacja Claude Code, która łączy obie opcje:
  - podpowiedź pobierana z bazy w chwili kliknięcia „Odbieram”;
  - kierowca potwierdza jednym kliknięciem albo poprawia wartość;
  - wartość nie może być mniejsza niż przy ostatnim zwrocie;
  - jeśli jest większa, rozbieżność trafia do raportu.
- Implementacja: osobny krok odbioru, który zapisuje też faktyczny czas odbioru (P12); pola na licznik przy odbiorze i przy zwrocie; raport rozbieżności. Odrzucona prostsza wersja bez kroku odbioru, bo nie wykrywa P2 i nie rozwiązuje P12.

### 4.2 Kompromis i liczba funkcji

- Propozycja AI: „pracownik wpisuje minimum, a dane dla księgowości powstają przy okazji”. W funkcji 3 ukryta była szósta funkcja: „Moje rezerwacje” z anulowaniem.
- Uwaga (Claude Code): kompromis trzeba nazwać konkretnie, bo zadanie każe go uzasadnić. Proponowana zasada: pracownik wpisuje tylko to, czego system nie może wiedzieć. „Moje rezerwacje” trzeba przenieść do ekranu głównego, żeby funkcji było naprawdę pięć. W punkcie 5 są też funkcje, których nie ma w zakresie: przedłużanie i skracanie rezerwacji.
- Decyzja: Przyjęte. Edycja i przedłużanie rezerwacji trafiają na listę „na później”.

### 4.3 Cel obowiązkowy, lista celów i „Inne”

- Propozycja AI: cel opcjonalny, „rezerwacja to 3 pola”.
- Uwaga (Ja): cel ma być wymagany, tak jak w obecnym arkuszu, a uwagi opcjonalne. Podpowiedzi celów mają być bazą, z opcją „Inne”, która otwiera pole tekstowe albo pozwala wpisać cel w uwagach.
- Kontrargument (Claude Code): „Inne” powinno otwierać pole tekstowe, a nie odsyłać do uwag. Inaczej raport pokaże „Inne”, a wymagana informacja wyląduje w opcjonalnym polu, tak jak okres serwisu w P6.
- Decyzja: Cel obowiązkowy. Lista na podstawie danych z listopada: Oddział firmy, Magazyn Krosno, Hurtownia Rzeszów. „Inne” otwiera pole tekstowe. Lista jest zapisana na stałe, a jej edycję odkładamy na później. Data startu domyślnie „teraz” (moja decyzja; Claude Code proponował najbliższą pełną godzinę).
- Implementacja: lista celów w bazie danych; pole tekstowe dla „Inne”; tolerancja dla startu „teraz” (zob. 5.1).

### 4.4 Rezerwacja tylko na siebie, administrator anuluje zamiast edytować

- Propozycja AI: rezerwacja w imieniu innej osoby odłożona na później; administrator może zmieniać i anulować cudze rezerwacje.
- Uwaga (Ja): na razie rezerwacje tylko na siebie, a serwis i blokady należą do administratora.
- Uwaga (Claude Code): edycja cudzych rezerwacji to osobny formularz i dodatkowe reguły. W MVP wystarczy anulowanie. Jedna rola administratora obejmuje też księgowość.
- Decyzja: Przyjęte. Założenie: rezerwujący jest kierowcą, co rozwiązuje niejasność kolumny „Osoba” z P3. Wrócimy do tego, jeśli odpowiedź kierownika na pytanie 2 pokaże, że często jeździ ktoś inny.

### 4.5 Serwis i status „po terminie”

- Propozycja AI: blokada serwisowa jako osobna funkcja administratora; status „po terminie” opisany tylko w regułach (p. 5).
- Uwaga (Claude Code): blokadę serwisową zapisujemy jako rezerwację typu „serwis” w tej samej tabeli, więc kolizje z serwisem (P7) blokuje to samo ograniczenie w bazie co zwykłe rezerwacje. Status „po terminie” jest wyliczany i widoczny na liście aut, więc zastępuje powiadomienia.
- Decyzja: Przyjęte.
- Implementacja: jedna tabela rezerwacji z typem rezerwacji; jedno ograniczenie w bazie przeciw kolizjom; status wyliczany z czasu końca i braku zwrotu.

## 5. Reguły działania

_Decyzję 5.1 podjęłyśmy podczas pracy nad punktem 4._

### 5.1 Tolerancja dla startu rezerwacji

- Propozycja AI: rezerwacja niedozwolona, gdy „początek jest w przeszłości”.
- Uwaga (Claude Code): przy domyślnym starcie „teraz” formularz wysłany chwilę później miałby start w przeszłości i aplikacja by go odrzuciła.
- Decyzja (Ja): 10 minut tolerancji, liczone od chwili wysłania formularza.

### 5.2 Spójność reguł z zakresem MVP

- Propozycja AI: kierowca może przedłużyć rezerwację, pracownik może ją skrócić, administrator „przydziela inne auto lub zmienia rezerwację” i może „wszystko powyżej dla wszystkich rezerwacji”.
- Uwaga (Claude Code): po decyzjach z punktu 4 to niemożliwe. Edycja jest odłożona na później, administrator nie rezerwuje za kogoś i nie edytuje rezerwacji. Brakowało też reguły wynikającej z założenia, że rezerwujący jest kierowcą: jedna osoba nie może mieć dwóch rezerwacji naraz (P3).
- Decyzja: Przyjęte. Edycja usunięta. Przy spóźnieniu osoba z następną rezerwacją widzi ostrzeżenie i sama rezerwuje inne auto. Uprawnienia administratora zawężone do tych z punktu 4. Dodana reguła „jedna osoba, jedna rezerwacja w danym czasie”.
- Implementacja: drugie ograniczenie w bazie przeciw nakładaniu się rezerwacji, tym razem dla osoby, a nie dla auta.

### 5.3 Odbiór, gdy poprzedni zwrot nie jest zamknięty

- Propozycja AI: brak.
- Uwaga (Claude Code): pozwolić na odbiór i pokazać niezamknięty zwrot w raporcie, żeby nie karać osoby, która nic nie zawiniła.
- Kontrargument (Ja): rezerwacja tak, ale odbiór nie. Bez zamkniętego zwrotu znowu będą problemy ze stanem licznika, a auto nie jest w stanie pozwalającym na odbiór, skoro „odbieram” oznacza, że zaraz odjeżdżam.
- Decyzja: Odbiór zablokowany do zamknięcia poprzedniego zwrotu. Konsekwencja zaproponowana przez Claude Code: administrator musi móc zamknąć cudzy zwrot, bo inaczej następna osoba czekałaby na nieobecnego kierowcę.

### 5.4 Ograniczenie MVP i miejsce pilnowania reguł w analizie

- Uwaga (Claude Code): auto po terminie da się zarezerwować od teraz, bo baza sprawdza zaplanowane godziny. Ta informacja i opis, gdzie są pilnowane reguły (baza, RLS), mogłyby trafić do README, żeby oszczędzić miejsce.
- Decyzja (Ja): na razie wpisujemy wszystko do analizy, a skracać będziemy na końcu.

## 6. Miary sukcesu po miesiącu

### 6.1 Miary, które da się zmierzyć w MVP

- Propozycja AI: (1) 95% zwrotów zamkniętych do następnego dnia i rozliczenie bez ręcznych poprawek; (2) zero kolizji według kierownika; (3) wszystkie wyjazdy w aplikacji, a arkusz nieużywany.
- Uwaga (Claude Code):
  - Odsetek zamkniętych zwrotów stracił sens, bo nasze reguły wymuszają zamknięcie zwrotu przed kolejną rezerwacją i odbiorem.
  - 95% to liczba wzięta z powietrza.
  - „Wszystkie wyjazdy w aplikacji” nie dało się sprawdzić. Dzięki potwierdzaniu licznika przy odbiorze (4.1) da się to zmierzyć: rozbieżność licznika to jazda bez rezerwacji albo błąd wpisu.
  - Liczba rezerwacji to zła miara, bo jej spadek może oznaczać mniej wyjazdów, a nie porzucenie aplikacji.
- Decyzja: Przyjęte. Miara 2 opiera się na rozbieżnościach z raportu i odpowiada na obawę prezesa. Miara kolizji zostaje bez zmian.

### 6.2 Próg rozbieżności

- Propozycja Claude Code: zero rozbieżności w drugiej połowie miesiąca.
- Uwaga (Ja): to za ostre, bo literówki zdarzą się na pewno, szczególnie w pierwszej wersji aplikacji. Lepiej mówić o zmniejszeniu liczby rozbieżności.
- Kontrargument (Claude Code): samo „zmniejszenie” nie jest konkretną miarą. Proponowany próg względem stanu z arkusza: dziś 3 z 11 wyjazdów (około 27%), cel poniżej 10%. Pierwsze dwa tygodnie to okres przyzwyczajania się do aplikacji. Wycinek z listopada to słaby punkt odniesienia, więc próg jest założeniem. Odrzucona alternatywa: „o połowę mniej niż w pierwszym tygodniu”, bo przy tak małych liczbach wynik byłby przypadkowy.
- Decyzja: Próg 10% w drugiej połowie miesiąca, do uzgodnienia z prezesem.

### 6.3 Księgowość: kompletność, nie prawdziwość

- Propozycja Claude Code: „księgowość rozlicza paliwo z raportu bez dopytywania i bez ręcznych poprawek”.
- Uwaga (Ja): chodzi o to, żeby księgowość nie musiała dopytywać i żeby nie brakowało obowiązkowych danych. Ich prawdziwość to inna sprawa.
- Decyzja: Przyjęte. Miara 1 sprawdza kompletność danych w dniu rozliczenia (cel i zamknięty zwrot), a miara 2 ich wiarygodność. P2 przeniesione do miary 2, bo wyjazdu, którego nie wpisano, nie wykryje sprawdzanie kompletności.

---

## Część 2: plan implementacji

Plan zaproponował Claude Code: Next.js (App Router) + Supabase + Vercel, start od szablonu `with-supabase`. Strony tylko czytają dane, akcje serwerowe tylko je zapisują. Tabele: `profiles`, `cars`, `reservations`. Kolejność: wdrożenie pustej aplikacji, schemat, wymagane minimum, reguły, administrator, raport. Poniżej decyzje, przy których była dyskusja.

### I.1 Wcześniejszy zwrot zwalnia auto

- Propozycja AI: dodatkowa kolumna z końcem blokady, skracana przy zwrocie.
- Uwaga (Ja): po co nowa kolumna, skoro jest `returned_at`?
- Decyzja: Bez nowej kolumny. Ograniczenie w bazie liczy koniec blokady jako wcześniejszy z `ends_at` i `returned_at`. Spóźniony zwrot nie wydłuża blokady, więc jego zapis nie może kolidować z następną rezerwacją. Wyrażenie zamknięte w funkcji SQL `blocking_end`.

### I.2 Kiedy można odebrać auto

- Propozycja AI: od 10 minut przed startem do końca rezerwacji.
- Uwaga (Ja): tylko jeśli poprzedni zwrot jest zamknięty i auto nie jest w serwisie.
- Uzupełnienie (Claude Code): dodatkowo nie może trwać inna rezerwacja tego auta. Inaczej osoba z rezerwacją od 10:00 mogłaby o 9:50 zająć czas osoby z rezerwacją 9:00–10:00.
- Decyzja: odbiór możliwy od 10 minut przed startem do końca rezerwacji, jeśli żadna rezerwacja auta nie jest odebrana i w tej chwili nie trwa inna rezerwacja ani serwis.

### I.3 Przebiegi innych osób chronione w bazie, nie tylko w interfejsie

- Propozycja AI: ukryć przebiegi innych osób w interfejsie, bo RLS chroni wiersze, a nie pola.
- Uwaga (Ja): ukrycie w interfejsie nie ogranicza dostępu do danych. Analiza mówi, że pracownik widzi tylko własne przebiegi.
- Decyzja: najprostsze zabezpieczenie w bazie. Tabelę `reservations` może czytać tylko właściciel i administrator. Wszyscy widzą zajętość aut przez widok `occupancy` bez liczników, celu i uwag. Widok świadomie omija RLS (ostrzeżenie Supabase, opisane w README).

### I.4 Pracownik nie może zapisywać bezpośrednio do bazy

- Propozycja AI: RLS pozwala pracownikowi zmieniać własne, niezamknięte rezerwacje.
- Uwaga (Ja): czy pracownik nie zmieni sam swojej roli, statusu albo liczników z pominięciem reguł aplikacji?
- Weryfikacja (Claude Code): tak, mógłby. Wysyłając zapytanie bezpośrednio do Supabase ze swoim tokenem, mógłby obejść reguły z akcji, np. tolerancję 10 minut albo podpowiedź licznika.
- Decyzja: RLS tylko do odczytu, a użytkownicy nie mają prawa zapisu. Zapisy wyłącznie przez akcje serwerowe z kluczem serwisowym (tylko na serwerze). Każda akcja sama ustala zalogowanego użytkownika i jego rolę i nie ufa danym z formularza. Przy okazji upraszcza to RLS.

### I.5 Jednoczesny odbiór auta

- Uwaga (Ja): czy przy jednoczesnych próbach odbioru nie będzie konfliktu?
- Weryfikacja (Claude Code): tak, dwie akcje mogły jednocześnie przejść sprawdzenie.
- Decyzja: unikalny indeks w bazie: najwyżej jedna odebrana rezerwacja na auto.

### I.6 Pozostałe

- Klucz główny: każda tabela ma `id uuid`. Pominięcie w opisie planu wychwyciłam podczas weryfikacji.
- `user_id` przy serwisie (moje pytanie): puste, bo serwis nie ma kierowcy. Baza pilnuje, że wyjazd zawsze ma kierowcę. Inaczej serwis liczyłby się jako wyjazd administratora.
- Lista celów w kodzie, a nie w tabeli (zmiana względem wpisu 4.3), bo nie przewidujemy edycji listy.
- Konta zakładane ręcznie, bez rejestracji. Konta testowe: dwóch pracowników (do sprawdzenia widoczności danych) i administrator.

### I.7 Odbiór kolejnego auta bez zwrotu poprzedniego

- Uwaga (Ja): co, jeśli pracownik próbuje odebrać kolejne auto, choć nie zwrócił poprzedniego?
- Weryfikacja (Claude Code): `no_driver_overlap` tego nie obejmuje. Blokuje tylko nakładające się zaplanowane przedziały, a spóźniony zwrot nie wydłuża blokady (I.1). Reguła „niezamknięty zwrot po terminie blokuje nową rezerwację” też nie wystarcza, bo kolejną rezerwację można było zrobić wcześniej.
- Decyzja: unikalny indeks w bazie: najwyżej jedna odebrana rezerwacja na kierowcę. Akcja odbioru sprawdza to wcześniej i pokazuje czytelny komunikat. Wynika to z założenia „rezerwujący jest kierowcą” (P3) i nie rozszerza zakresu.

### I.8 Sprawdzanie, czy rezerwacja należy do pracownika

- Uwaga (Ja): w akcjach pracownika sprawdzać nie tylko tożsamość i rolę, ale też to, czy rezerwacja należy do niego.
- Decyzja: przyjęte. Zapisy idą kluczem serwisowym z pominięciem RLS, więc baza nie wie, kto klika. Wspólna funkcja w akcjach pobiera rezerwację i odrzuca operację, jeśli `user_id` nie jest zalogowanym użytkownikiem, chyba że działa administrator i akcja jest administracyjna. Identyfikator użytkownika zawsze pochodzi z sesji, nigdy z formularza.
- Weryfikacja: testy z dwoma kontami pracowników i z użytkownikiem niezalogowanym (także dla widoku `occupancy`).

### I.9 Błąd AI wykryty testami: brak uprawnień do tabel

- Propozycja AI: `01_schema.sql` tylko odbierał prawa zapisu (`revoke`), bo zakładał, że Supabase nadaje domyślne uprawnienia do nowych tabel.
- Wykrycie: pierwsze zapytanie testowe zwróciło „permission denied” nawet dla klucza serwisowego. Nowe projekty Supabase nie nadają już tych uprawnień automatycznie.
- Decyzja: osobny plik `03_grants.sql` z jawnymi uprawnieniami: zalogowany użytkownik tylko odczytuje, akcje serwerowe odczytują i zapisują, niezalogowany nie ma żadnych praw. Wniosek: założenia AI o domyślnej konfiguracji usług trzeba sprawdzać testem, a nie przyjmować.
- Weryfikacja: `scripts/db-tests.mjs` daje 33 OK i 0 FAIL. Dodatkowo 20 powtórzeń testu jednoczesnych rezerwacji: zawsze przechodzi dokładnie jedna.

### I.10 Okrojony panel administratora

- Propozycja AI: pełna funkcja 4 w dwóch podkrokach: blokady serwisowe, anulowanie, zamykanie cudzych zwrotów, korekta licznika oraz dwa znaczniki w bazie (zwrot zamknięty przez administratora, licznik poprawiony) do raportu.
- Uwaga (Ja): czy to w ogóle powinno być w MVP? Zadanie tego nie wymaga.
- Odpowiedź (Claude Code): całkiem wyciąć się nie da, bo nasze reguły potrzebują wyjścia awaryjnego. Niezamknięty zwrot blokuje odbiór auta na zawsze (5.3), a bez blokady serwisowej auto w warsztacie wygląda na wolne. Korekta licznika jest rzadka i w MVP można ją zrobić w panelu Supabase.
- Decyzja: w MVP zostają zamykanie cudzych zwrotów, blokady serwisowe (dodaj, zakończ teraz, anuluj) i anulowanie dowolnej rezerwacji przed odbiorem. Bez zmian w bazie. Korekta licznika i znaczniki trafiają na później. Kolizji serwisu z rezerwacjami aplikacja nie anuluje sama: pokazuje listę, a administrator anuluje świadomie.
- Ograniczenie (do README): raport nie odróżni zwrotu zamkniętego przez administratora, więc miara 1 może wyglądać lepiej niż w rzeczywistości.

---

## Uwagi przekrojowe

Sprawy, które dotyczą kilku punktów naraz: spójność analizy z MVP, limit dwóch stron, czas implementacji.

### X.1 Skracanie pod limit dwóch stron

- Uwaga (Claude Code): po punktach 1–4 analiza urosła z około 1010 do około 1250 słów.
- Decyzja (Ja): skrócić punkty 1 i 4 bez utraty treści. Skróty w redakcji: usunięte powtórzenia z punktem 2 (brak kontroli konfliktów i niepilnowane liczniki w „Pozostałych” ograniczeniach arkusza), dopisek „ale to hipoteza” w kolumnie, która już nazywa się „hipotezy”, oraz zdanie w kompromisie powtarzające listę funkcji. Około 1200 słów.

### X.2 Skrócenie analizy do dwóch stron

- Uwaga (Claude Code): po przejrzeniu wszystkich punktów PDF z analizy miał prawie 2,5 strony.
- Decyzja (Ja): skrócić analizę do wymaganego limitu dwóch stron bez usuwania problemów, reguł, założeń i decyzji oraz bez zmiany zakresu MVP. Szczegółowe uzasadnienia zostają w tym pliku. Zmiany redakcyjne nie są opisane pojedynczo.
- Zmiana w treści: logowanie e-mailem i hasłem dopisane do funkcji 1 („Logowanie i ekran główny”). To wymagane minimum zadania, na którym opierają się „dane osoby z konta” i „rezerwacja tylko na siebie”. Zamykanie cudzych zwrotów przez administratora (5.3) wymienione też w zakresie, w funkcji 4.
- Formatowanie PDF: Calibri 10,5 pt (tabela 10 pt), marginesy 1,8 cm / 2 cm, interlinia 1,25. Wynik: 2 strony.

## Kontrola przed oddaniem

- [x] Analiza mieści się na dwóch stronach (PDF z 14.12.2026).
- [ ] Każda funkcja z punktu 4 ma swoje reguły w punkcie 5.
- [ ] Każda reguła z punktu 5 da się wymusić w aplikacji lub bazie danych w MVP.
- [ ] Miary z punktu 6 da się policzyć z danych, które zbiera aplikacja.
- [ ] Zmiany wprowadzone podczas budowy są opisane w README.
