// Dane pokazowe do ręcznego sprawdzania ekranu głównego (statusy aut).
// Wstawia rezerwacje względem BIEŻĄCEJ godziny, oznaczone notatką DEMO_MARK.
//
//   node --env-file=.env.local scripts/demo-data.mjs a       wariant A
//   node --env-file=.env.local scripts/demo-data.mjs b       wariant B
//   node --env-file=.env.local scripts/demo-data.mjs clear   usuń dane pokazowe
//
// Wariant A: Octavia po terminie (Anna), Corolla zarezerwowana teraz (Jan),
//            Transporter w serwisie; Anna ma też rezerwację Corolli na jutro.
// Wariant B: Octavia zajęta (Anna), Corolla wolna z rezerwacją Jana za 2 h,
//            Transporter wolny do serwisu za 3 h.
// Dane wstawia klucz serwisowy z pominięciem aplikacji — tylko do testów.

import { createClient } from "@supabase/supabase-js";

const DEMO_MARK = "DEMO-DATA";
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});

const H = 60 * 60 * 1000;
const at = (hours) => new Date(Date.now() + hours * H).toISOString();

async function main(variant) {
  await s.from("reservations").delete().eq("notes", DEMO_MARK);
  if (variant === "clear") return console.log("Usunięto dane pokazowe.");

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
  const rows = variant === "a"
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

  const { error } = await s.from("reservations").insert(rows, { defaultToNull: false });
  if (error) throw new Error(error.message);
  console.log(`Wstawiono wariant ${variant.toUpperCase()} (${rows.length} wpisy). Odśwież stronę.`);
}

const variant = process.argv[2];
if (!["a", "b", "clear"].includes(variant)) {
  console.log("Użycie: node --env-file=.env.local scripts/demo-data.mjs a|b|clear");
} else {
  main(variant).catch((e) => { console.error("Błąd:", e.message); process.exitCode = 1; });
}
