// Testy ograniczeń bazy danych i uprawnień (RLS, widok occupancy).
// Uruchomienie:  node --env-file=.env.local scripts/db-tests.mjs
// Wymaga w .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
// SUPABASE_SECRET_KEY oraz TEST_EMPLOYEE1_*, TEST_EMPLOYEE2_*, TEST_ADMIN_* (EMAIL, PASSWORD).
// Skrypt nie wypisuje kluczy ani haseł. Tworzy rezerwacje oznaczone notatką TEST_MARK
// w odległej przyszłości i usuwa je na początku i na końcu.

import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUB = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SECRET = process.env.SUPABASE_SECRET_KEY;
const TEST_MARK = "TEST-AUTO-db-tests";
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

const service = createClient(URL, SECRET, opts);
const anon = createClient(URL, PUB, opts);

let passed = 0, failed = 0;
function check(name, ok, detail = "") {
  ok ? passed++ : failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${detail ? "  — " + detail : ""}`);
}
const code = (r) => r.error?.code ?? null;

async function login(prefix) {
  const c = createClient(URL, PUB, opts);
  const { data, error } = await c.auth.signInWithPassword({
    email: process.env[`${prefix}_EMAIL`],
    password: process.env[`${prefix}_PASSWORD`],
  });
  if (error) throw new Error(`Logowanie ${prefix} nie powiodło się: ${error.message}`);
  return { client: c, id: data.user.id };
}

// Daty w przyszłości (UTC), żeby nie kolidować z prawdziwymi rezerwacjami.
const t = (day, hour, min = 0) =>
  new Date(Date.UTC(2030, 0, day, hour, min)).toISOString();

async function cleanup() {
  await service.from("reservations").delete().eq("notes", TEST_MARK);
}

async function main() {
  await cleanup();

  const { data: cars } = await service.from("cars").select("id, name").order("name");
  const [carA, carB, carC] = cars.map((c) => c.id); // Octavia, Corolla, Transporter (alfabetycznie)
  const emp1 = await login("TEST_EMPLOYEE1");
  const emp2 = await login("TEST_EMPLOYEE2");
  const admin = await login("TEST_ADMIN");

  const trip = (car, user, from, to, extra = {}) => ({
    car_id: car, user_id: user, type: "trip", starts_at: from, ends_at: to,
    purpose: "Test", notes: TEST_MARK, ...extra,
  });
  const insert = (row) => service.from("reservations").insert(row).select("id").single();

  console.log("\n— Przygotowanie danych —");
  const r1 = await insert(trip(carA, emp1.id, t(10, 8), t(10, 12)));
  const r2 = await insert(trip(carB, emp2.id, t(10, 8), t(10, 12)));
  const r3 = await insert({ car_id: carC, user_id: null, type: "service",
    starts_at: t(10, 0), ends_at: t(12, 0), notes: TEST_MARK });
  check("utworzenie 2 wyjazdów i 1 serwisu (klucz serwisowy)", !r1.error && !r2.error && !r3.error,
    [r1, r2, r3].map((r) => r.error?.message).filter(Boolean).join("; "));

  console.log("\n— Niezalogowany użytkownik —");
  for (const table of ["occupancy", "reservations", "cars", "profiles"]) {
    const r = await anon.from(table).select("*").limit(5);
    check(`anon nie czyta ${table}`, !!r.error || r.data.length === 0,
      r.error ? `odmowa: ${r.error.message}` : `wierszy: ${r.data.length}`);
  }

  console.log("\n— Widoczność danych pracownika —");
  const own1 = await emp1.client.from("reservations").select("id, user_id").eq("notes", TEST_MARK);
  check("pracownik 1 widzi w reservations tylko własne",
    !own1.error && own1.data.length === 1 && own1.data.every((r) => r.user_id === emp1.id),
    own1.error?.message ?? `wierszy: ${own1.data.length}`);
  const own2 = await emp2.client.from("reservations").select("id, user_id").eq("notes", TEST_MARK);
  check("pracownik 2 widzi w reservations tylko własne",
    !own2.error && own2.data.length === 1 && own2.data[0].user_id === emp2.id,
    own2.error?.message ?? `wierszy: ${own2.data.length}`);
  const svc = await emp1.client.from("reservations").select("id").eq("id", r3.data.id);
  check("pracownik nie widzi serwisu w reservations (tylko w occupancy)", !svc.error && svc.data.length === 0);

  const occ = await emp1.client.from("occupancy").select("*")
    .in("id", [r1.data.id, r2.data.id, r3.data.id]);
  check("pracownik widzi zajętość wszystkich 3 aut w occupancy", !occ.error && occ.data.length === 3,
    occ.error?.message ?? `wierszy: ${occ.data.length}`);
  const cols = occ.data?.[0] ? Object.keys(occ.data[0]) : [];
  const forbidden = cols.filter((c) => /odometer|purpose|notes|picked|returned/.test(c));
  check("occupancy nie zawiera liczników, celu ani uwag", forbidden.length === 0,
    `kolumny: ${cols.join(", ")}`);
  const names = occ.data?.map((r) => r.driver_name).filter(Boolean) ?? [];
  check("occupancy pokazuje nazwiska kierowców", names.length === 2, names.join(", "));

  const adm = await admin.client.from("reservations").select("id").eq("notes", TEST_MARK);
  check("administrator widzi wszystkie rezerwacje", !adm.error && adm.data.length === 3,
    adm.error?.message ?? `wierszy: ${adm.data.length}`);

  console.log("\n— Bezpośredni zapis przez pracownika (powinien być odrzucony) —");
  const w1 = await emp1.client.from("reservations").insert(trip(carA, emp1.id, t(20, 8), t(20, 9)));
  check("insert do reservations", !!w1.error, w1.error?.message);
  const w2 = await emp1.client.from("reservations").update({ status: "closed" }).eq("id", r1.data.id).select();
  check("update własnej rezerwacji (status)", !!w2.error || w2.data.length === 0, w2.error?.message ?? "0 wierszy");
  const w3 = await emp1.client.from("profiles").update({ role: "admin" }).eq("id", emp1.id).select();
  check("nadanie sobie roli admin", !!w3.error || w3.data.length === 0, w3.error?.message ?? "0 wierszy");
  const w4 = await emp1.client.from("occupancy").update({ status: "cancelled" }).eq("id", r2.data.id).select();
  check("update przez widok occupancy", !!w4.error || w4.data.length === 0, w4.error?.message ?? "0 wierszy");
  const w5 = await emp1.client.from("reservations").delete().eq("id", r1.data.id).select();
  check("delete własnej rezerwacji", !!w5.error || w5.data.length === 0, w5.error?.message ?? "0 wierszy");
  const still = await service.from("reservations").select("status, user_id").eq("id", r1.data.id).single();
  const role = await service.from("profiles").select("role").eq("id", emp1.id).single();
  check("dane po próbach zapisu niezmienione",
    still.data.status === "planned" && role.data.role === "employee");

  console.log("\n— Kolizje rezerwacji —");
  const c1 = await insert(trip(carA, emp2.id, t(10, 11), t(10, 13)));
  check("nakładająca się rezerwacja tego samego auta odrzucona", code(c1) === "23P01", c1.error?.message);
  const c2 = await insert(trip(carC, emp1.id, t(11, 8), t(11, 9)));
  check("rezerwacja w czasie serwisu odrzucona", code(c2) === "23P01", c2.error?.message);
  const d1 = await insert(trip(carA, emp1.id, t(16, 8), t(16, 10)));
  const c3 = await insert(trip(carB, emp1.id, t(16, 9), t(16, 11)));
  check("drugi wyjazd tej samej osoby w tym samym czasie (inne auto) odrzucony",
    !d1.error && code(c3) === "23P01", d1.error?.message ?? c3.error?.message);
  const c4 = await insert(trip(carA, emp2.id, t(10, 12), t(10, 14)));
  check("rezerwacja zaczynająca się dokładnie po poprzedniej przyjęta", !c4.error, c4.error?.message);

  const [p1, p2] = await Promise.all([
    insert(trip(carA, emp1.id, t(15, 8), t(15, 10))),
    insert(trip(carA, emp2.id, t(15, 9), t(15, 11))),
  ]);
  const ok = [p1, p2].filter((r) => !r.error).length;
  check("dwie JEDNOCZESNE rezerwacje tego auta: przechodzi dokładnie jedna",
    ok === 1 && [p1, p2].some((r) => code(r) === "23P01"),
    `przeszło: ${ok}, kody błędów: ${[p1, p2].map(code).join(", ")}`);

  console.log("\n— Odbiór i zwrot —");
  const pick = (id, odo, at) => service.from("reservations")
    .update({ status: "active", picked_up_at: at, odometer_start: odo, odometer_suggested: odo })
    .eq("id", id).select().single();
  const ret = (id, odo, at) => service.from("reservations")
    .update({ status: "closed", returned_at: at, odometer_end: odo }).eq("id", id).select().single();

  const bad = await service.from("reservations").update({ status: "active" }).eq("id", r1.data.id).select();
  check("status 'active' bez licznika i godziny odbioru odrzucony", code(bad) === "23514", bad.error?.message);

  const k1 = await pick(r1.data.id, 46130, t(10, 8));
  check("odbiór auta przez pracownika 1", !k1.error, k1.error?.message);
  const k2 = await pick(c4.data.id, 46130, t(10, 8, 5));
  check("drugi odebrany wyjazd tego samego auta odrzucony", code(k2) === "23505", k2.error?.message);

  const later = await insert(trip(carB, emp1.id, t(10, 13), t(10, 15)));
  const k3 = await pick(later.data.id, 61470, t(10, 12, 30));
  check("pracownik nie odbierze kolejnego auta bez zwrotu poprzedniego", code(k3) === "23505", k3.error?.message);

  const lessOdo = await ret(r1.data.id, 46000, t(10, 10));
  check("zwrot z licznikiem mniejszym niż przy odbiorze odrzucony", code(lessOdo) === "23514", lessOdo.error?.message);
  const noOdo = await service.from("reservations").update({ status: "closed", returned_at: t(10, 10) })
    .eq("id", r1.data.id).select();
  check("zamknięcie zwrotu bez licznika odrzucone (drugi P9)", code(noOdo) === "23514", noOdo.error?.message);
  const beforeReturn = await insert(trip(carA, emp1.id, t(10, 10, 30), t(10, 11, 30)));
  check("przed zwrotem auto nadal zajęte do końca rezerwacji", code(beforeReturn) === "23P01", beforeReturn.error?.message);
  const okRet = await ret(r1.data.id, 46320, t(10, 10));
  check("poprawny zwrot (licznik większy)", !okRet.error, okRet.error?.message);
  const freed = await insert(trip(carA, emp1.id, t(10, 10, 30), t(10, 11, 30)));
  check("wcześniejszy zwrot zwalnia auto dla kolejnej rezerwacji", !freed.error, freed.error?.message);

  const occAfter = await emp2.client.from("occupancy").select("id").eq("id", r1.data.id);
  check("zamknięta rezerwacja znika z occupancy", !occAfter.error && occAfter.data.length === 0);
}

try {
  await main();
} catch (e) {
  failed++;
  console.log("FAIL przerwanie testów:", e.message);
} finally {
  await cleanup();
  const left = await service.from("reservations").select("id", { count: "exact", head: true }).eq("notes", TEST_MARK);
  console.log(`\nSprzątanie: pozostało testowych rezerwacji: ${left.count ?? "?"}`);
  console.log(`Wynik: ${passed} OK, ${failed} FAIL`);
  process.exitCode = failed ? 1 : 0;
}
