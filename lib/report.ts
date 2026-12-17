// Raport miesięczny (analiza p. 4, funkcja 5; miary sukcesu z p. 6).
// Czysta logika: dostaje wyjazdy z bazy, zwraca sumy i listę problemów.

import { dayKey, fromWarsawInput, TIME_ZONE } from "@/lib/time";

export type Trip = {
  id: string;
  picked_up_at: string;
  ends_at: string;
  returned_at: string | null;
  status: "active" | "closed";
  purpose: string | null;
  odometer_suggested: number | null;
  odometer_start: number;
  odometer_end: number | null;
  car: string;
  driver: string;
  plate: string;
  fuelPer100km: number | null; // średnie spalanie auta
  pricePerLiter: number | null; // średnia cena paliwa z dnia odbioru
};

export type FuelPrice = { valid_from: string; price_per_liter: number };

// Cena obowiązująca w dniu odbioru. `prices` od najnowszej.
export function priceOn(prices: FuelPrice[], pickedUpAt: string): number | null {
  const day = dayKey(new Date(pickedUpAt));
  return prices.find((p) => p.valid_from <= day)?.price_per_liter ?? null;
}

// Szacowany koszt paliwa: km × spalanie / 100 × cena. Gdy czegoś brakuje,
// zamiast zera zwracamy informację, czego nie ma.
export function fuelCost(
  t: Trip,
): { value: number; missing?: undefined } | { value: null; missing: string } {
  const km = distance(t);
  if (km === null) return { value: null, missing: "brak zwrotu" };
  if (t.fuelPer100km === null) return { value: null, missing: "brak spalania" };
  if (t.pricePerLiter === null) return { value: null, missing: "brak ceny paliwa" };
  return { value: Math.round(km * t.fuelPer100km * t.pricePerLiter) / 100 };
}

// Przejechane km; null, gdy zwrot nie jest zamknięty.
export function distance(t: Trip): number | null {
  return t.odometer_end === null ? null : t.odometer_end - t.odometer_start;
}

// Rozbieżność przy odbiorze: licznik w aucie większy niż przy ostatnim zwrocie
// (jazda bez rezerwacji albo błąd wpisu — miara 2, problem P2).
export function discrepancy(t: Trip): number {
  if (t.odometer_suggested === null) return 0;
  return Math.max(0, t.odometer_start - t.odometer_suggested);
}

// Niezamknięty zwrot po terminie (miara 1, problem P9).
export function isOverdue(t: Trip, now: Date): boolean {
  return t.status === "active" && new Date(t.ends_at) < now;
}

// Suma km, kosztu paliwa i liczba wyjazdów wg auta albo osoby. Km liczą się tylko
// z zamkniętych zwrotów (bez licznika końcowego nie wiadomo, ile przejechano).
export function sumBy(trips: Trip[], key: "car" | "driver") {
  const sums = new Map<string, { km: number; trips: number; cost: number; noCost: number }>();
  for (const t of trips) {
    const km = distance(t);
    const entry = sums.get(t[key]) ?? { km: 0, trips: 0, cost: 0, noCost: 0 };
    const cost = fuelCost(t).value;
    entry.trips += 1;
    entry.km += km ?? 0;
    if (cost === null) entry.noCost += 1;
    else entry.cost += cost;
    sums.set(t[key], entry);
  }
  return [...sums.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => a.name.localeCompare(b.name, "pl"));
}

// ---- Miesiące. Wyjazd należy do miesiąca, w którym auto ODEBRANO (czas polski).

// "2026-12" dla podanej chwili
export function monthOf(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).format(date);
}

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

// Pierwszy i ostatni dzień miesiąca.
export function monthDays(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  return { from: `${month}-01`, to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) };
}

// Zakres dat z adresu (oba dni włącznie) → chwile w czasie polskim.
// null, gdy data jest błędna albo początek jest po końcu.
export function parseRange(from: string | null | undefined, to: string | null | undefined) {
  if (!from || !to || from > to) return null;
  const start = fromWarsawInput(`${from}T00:00`);
  if (!start || !fromWarsawInput(`${to}T00:00`)) return null;
  const [y, m, d] = to.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  const end = fromWarsawInput(`${next}T00:00`);
  return end ? { from, to, start, end } : null;
}
