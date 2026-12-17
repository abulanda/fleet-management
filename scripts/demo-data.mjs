// Dane pokazowe do ręcznego sprawdzania ekranu głównego (statusy aut).
// Wstawia rezerwacje względem BIEŻĄCEJ godziny, oznaczone notatką DEMO_MARK.
//
//   node --env-file=.env.local scripts/demo-data.mjs a       wariant A
//   node --env-file=.env.local scripts/demo-data.mjs b       wariant B
//   node --env-file=.env.local scripts/demo-data.mjs c       wariant C (raport i paliwo)
//   node --env-file=.env.local scripts/demo-data.mjs d       wariant D (dostępność)
//   node --env-file=.env.local scripts/demo-data.mjs e       wariant E (raport, prawdziwe auta)
//   node --env-file=.env.local scripts/demo-data.mjs clear   usuń dane pokazowe
//
// Wariant A: Octavia po terminie (Anna), Corolla zarezerwowana teraz (Jan),
//            Transporter w serwisie; Anna ma też rezerwację Corolli na jutro.
// Wariant B: Octavia zajęta (Anna), Corolla wolna z rezerwacją Jana za 2 h,
//            Transporter wolny do serwisu za 3 h.
// Wariant C: dwa auta DEMO i wyjazdy w październiku 2025. Raport 01–31.10.2025:
//            78,00 zł + 42,25 zł = 120,25 zł, jeden wyjazd bez ceny paliwa,
//            jeden bez spalania, rozbieżność 15 km.
// Wariant D: DEMO Kia zajęta (Anna, jeszcze 2 h), DEMO Fiat z rezerwacją
//            Jana za 3–5 h: podgląd dostępności i rezerwacja dla innej osoby.
// Wariant E: trzy prawdziwe auta, raport od 01.11.2026 do dzisiaj. Spalanie i ceny
//            paliwa bierze z panelu. Wyjazd z 31.10 nie może trafić do raportu,
//            Transporter ma rozbieżność 20 km, Octavia jest od wczoraj
//            niezwrócona (Jan), a jeden wyjazd jest z dzisiaj.
// Każde uruchomienie najpierw usuwa poprzednie dane pokazowe: także auta DEMO
// ze wszystkimi ich rezerwacjami i ceny paliwa z wariantu C.
// Dane wstawia klucz serwisowy z pominięciem aplikacji — tylko do testów.

import { createClient } from "@supabase/supabase-js";

const DEMO_MARK = "DEMO-DATA";
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});

const DEMO_CARS = [
  { name: "DEMO Kia Ceed", plate: "DEMO 01", initial_odometer: 10000, fuel_per_100km: 6.5 },
  { name: "DEMO Fiat Ducato", plate: "DEMO 02", initial_odometer: 50000, fuel_per_100km: null },
];
const DEMO_PRICES = [
  { valid_from: "2025-10-10", price_per_liter: 6 },
  { valid_from: "2025-10-20", price_per_liter: 6.5 },
];

// Wynik zapytania albo czytelny błąd.
async function run(query) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

async function clearDemo() {
  await run(s.from("reservations").delete().eq("notes", DEMO_MARK));
  const plates = DEMO_CARS.map((c) => c.plate);
  const demoCars = await run(s.from("cars").select("id").in("plate", plates));
  if (demoCars.length) {
    const ids = demoCars.map((c) => c.id);
    await run(s.from("reservations").delete().in("car_id", ids));
    await run(s.from("cars").delete().in("id", ids));
  }
  for (const p of DEMO_PRICES) await run(s.from("fuel_prices").delete().match(p));
}

const H = 60 * 60 * 1000;
const at = (hours) => new Date(Date.now() + hours * H).toISOString();

async function main(variant) {
  await clearDemo();
  if (variant === "clear") return console.log("Usunięto dane pokazowe.");

  if (variant === "c" || variant === "d") await run(s.from("cars").insert(DEMO_CARS));
  if (variant === "c") await run(s.from("fuel_prices").insert(DEMO_PRICES));

  const { data: cars } = await s.from("cars").select("id, name, initial_odometer");
  const car = (name) => cars.find((c) => c.name.includes(name));
  const { data: people } = await s.from("profiles").select("id, full_name").eq("role", "employee");
  const person = (name) => people.find((p) => p.full_name.startsWith(name))?.id;
  const anna = person("Anna"), jan = person("Jan");
  if (!anna || !jan) throw new Error("Brak profili Anna/Jan w bazie.");

  const trip = (c, user, from, to, extra = {}) => ({
    car_id: c.id, user_id: user, type: "trip", starts_at: at(from), ends_at: at(to),
    purpose: "Oddział firmy", notes: DEMO_MARK, ...extra,
  });
  const picked = (c, h) => ({
    status: "active", picked_up_at: at(h),
    odometer_start: c.initial_odometer, odometer_suggested: c.initial_odometer,
  });
  const service = (c, from, to) => ({
    car_id: c.id, user_id: null, type: "service", starts_at: at(from), ends_at: at(to), notes: DEMO_MARK,
  });

  const oct = car("Octavia"), cor = car("Corolla"), tra = car("Transporter");
  const kia = car("DEMO Kia"), fiat = car("DEMO Fiat");
  // Zamknięty wyjazd podanego dnia; suggested mniejsze od start = rozbieżność.
  const closed = (c, user, day, start, end, suggested = start) => ({
    car_id: c.id, user_id: user, type: "trip", status: "closed", purpose: "Oddział firmy", notes: DEMO_MARK,
    starts_at: `${day}T07:00:00Z`, ends_at: `${day}T11:00:00Z`,
    picked_up_at: `${day}T07:00:00Z`, returned_at: `${day}T11:00:00Z`,
    odometer_suggested: suggested, odometer_start: start, odometer_end: end,
  });
  const newVariants = {
    c: () => [
      closed(kia, anna, "2025-10-05", 10000, 10100),         // przed pierwszą ceną
      closed(kia, jan, "2025-10-12", 10100, 10300),          // 200 km × 6,5 l/100 × 6,00 zł = 78,00
      closed(fiat, jan, "2025-10-15", 50000, 50080),         // auto bez spalania
      closed(kia, anna, "2025-10-22", 10315, 10415, 10300),  // 100 km × 6,5 l/100 × 6,50 zł = 42,25
    ],
    d: () => [
      trip(kia, anna, -1, 2, picked(kia, -1)),  // zajęte teraz
      trip(fiat, jan, 3, 5),                    // wolne do rezerwacji Jana
    ],
    e: () => {
      const krosno = { purpose: "Magazyn Krosno" };
      return [
        closed(cor, anna, "2026-10-31", 60900, 61000),  // dzień przed zakresem
        closed(cor, anna, "2026-11-03", 61000, 61190),
        { ...closed(cor, jan, "2026-11-18", 61190, 61360), ...krosno },
        closed(cor, anna, "2026-12-04", 61360, 61470),
        { ...closed(tra, jan, "2026-11-06", 88670, 88840), ...krosno },
        { ...closed(tra, anna, "2026-11-24", 88860, 88886, 88840), purpose: "Hurtownia Rzeszów" }, // rozbieżność 20 km
        closed(tra, jan, "2026-12-08", 88886, 89076),
        trip(tra, anna, -2, -0.5, {  // dzisiaj
          status: "closed", picked_up_at: at(-2), returned_at: at(-0.5),
          odometer_suggested: 89076, odometer_start: 89076, odometer_end: 89176,
        }),
        closed(oct, jan, "2026-11-12", 46130, 46320),
        trip(oct, jan, -26, -20, {  // od wczoraj po terminie
          status: "active", picked_up_at: at(-26), odometer_suggested: 46320, odometer_start: 46320,
        }),
      ];
    },
  };
  const rows = newVariants[variant] ? newVariants[variant]() : variant === "a"
    ? [
        trip(oct, anna, -4, -0.5, picked(oct, -4)),   // po terminie
        trip(cor, jan, -0.25, 1),                     // zarezerwowane, nieodebrane
        trip(cor, anna, 24, 27, { purpose: "Klient w Tarnowie" }), // jutro
        service(tra, -1, 48),                         // serwis teraz
      ]
    : [
        trip(oct, anna, -1, 2, picked(oct, -1)),      // zajęte
        trip(cor, jan, 2, 4),                         // wolne do ...
        service(tra, 3, 27),                          // wolne do serwisu
      ];

  // Po jednym wierszu: wiersz kolidujący z prawdziwymi rezerwacjami (np. z Twoich
  // testów) jest pomijany, a reszta i tak się wstawia. Prawdziwych danych nie ruszamy.
  const label = (r) => `${cars.find((c) => c.id === r.car_id).name}, ${r.type === "service" ? "serwis" : people.find((p) => p.id === r.user_id).full_name}`;
  let inserted = 0;
  for (const row of rows) {
    const { error } = await s.from("reservations").insert(row);
    if (!error) inserted++;
    else if (error.code === "23P01") console.log(`Pominięto (koliduje z istniejącą rezerwacją): ${label(row)}`);
    else throw new Error(error.message);
  }
  console.log(`Wstawiono wariant ${variant.toUpperCase()}: ${inserted} z ${rows.length} wpisów. Odśwież stronę.`);
}

const variant = process.argv[2];
if (!["a", "b", "c", "d", "e", "clear"].includes(variant)) {
  console.log("Użycie: node --env-file=.env.local scripts/demo-data.mjs a|b|c|d|e|clear");
} else {
  main(variant).catch((e) => { console.error("Błąd:", e.message); process.exitCode = 1; });
}
