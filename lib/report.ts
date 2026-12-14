// Raport miesięczny (analiza p. 4, funkcja 5; miary sukcesu z p. 6).
// Czysta logika: dostaje wyjazdy z bazy, zwraca sumy i listę problemów.

import { fromWarsawInput, TIME_ZONE } from "@/lib/time";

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
};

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

// Suma km i liczba wyjazdów wg auta albo osoby. Km liczą się tylko
// z zamkniętych zwrotów (bez licznika końcowego nie wiadomo, ile przejechano).
export function sumBy(trips: Trip[], key: "car" | "driver") {
  const sums = new Map<string, { km: number; trips: number }>();
  for (const t of trips) {
    const km = distance(t);
    const entry = sums.get(t[key]) ?? { km: 0, trips: 0 };
    entry.trips += 1;
    entry.km += km ?? 0;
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

export function isMonth(value: string | undefined): value is string {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

// Początek i koniec miesiąca jako chwile (północ czasu polskiego).
export function monthRange(month: string): { from: Date; to: Date } {
  return {
    from: fromWarsawInput(`${month}-01T00:00`)!,
    to: fromWarsawInput(`${shiftMonth(month, 1)}-01T00:00`)!,
  };
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, 15)));
}
