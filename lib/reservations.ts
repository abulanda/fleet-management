// Reguły odbioru i zwrotu, wspólne dla strony rezerwacji i akcji serwerowych.
// Działa TYLKO na serwerze (klient z kluczem serwisowym), bo podpowiedź
// licznika wymaga zajrzenia do cudzych zwrotów, których pracownik nie widzi.

import type { CurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateTime, formatUntil } from "@/lib/time";

// Odbiór możliwy od 10 minut przed startem (decyzja I.2).
export const PICKUP_EARLY_MS = 10 * 60 * 1000;

export type Reservation = {
  id: string;
  car_id: string;
  user_id: string | null;
  type: "trip" | "service";
  status: "planned" | "active" | "closed" | "cancelled";
  starts_at: string;
  ends_at: string;
  purpose: string | null;
  notes: string | null;
  picked_up_at: string | null;
  odometer_start: number | null;
  cars: { name: string; plate: string; initial_odometer: number };
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Rezerwacja należąca do zalogowanej osoby albo null (decyzja I.8).
// Cudza rezerwacja wygląda tak samo jak nieistniejąca — nic nie zdradzamy.
export async function getOwnReservation(
  id: string,
  user: CurrentUser,
): Promise<Reservation | null> {
  if (!UUID.test(id)) return null;
  const { data } = await createAdminClient()
    .from("reservations")
    .select(
      "id, car_id, user_id, type, status, starts_at, ends_at, purpose, notes, picked_up_at, odometer_start, cars(name, plate, initial_odometer)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data || data.user_id !== user.id) return null;
  return data as unknown as Reservation;
}

// Podpowiedź licznika: stan z ostatniego zamkniętego zwrotu tego auta,
// a przed pierwszym wyjazdem w aplikacji — stan początkowy auta (4.1).
export async function getSuggestedOdometer(r: Reservation): Promise<number> {
  const { data } = await createAdminClient()
    .from("reservations")
    .select("odometer_end")
    .eq("car_id", r.car_id)
    .eq("status", "closed")
    .order("returned_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.odometer_end ?? r.cars.initial_odometer;
}

// Czy można teraz odebrać auto? Zwraca powód blokady albo null (analiza p. 5, I.2, I.7).
export async function getPickupBlocker(
  r: Reservation,
  now: Date,
): Promise<string | null> {
  if (r.status !== "planned") return "Ta rezerwacja nie czeka na odbiór.";

  const start = new Date(r.starts_at);
  const end = new Date(r.ends_at);
  const earliest = new Date(start.getTime() - PICKUP_EARLY_MS);
  if (now < earliest) {
    return `Odbiór będzie możliwy od ${formatDateTime(earliest, now)}.`;
  }
  if (now >= end) return "Czas tej rezerwacji już minął.";

  const admin = createAdminClient();

  // Inne rezerwacje tego auta: odebrane albo trwające w tej chwili.
  const { data: others } = await admin
    .from("reservations")
    .select("type, status, starts_at, ends_at")
    .eq("car_id", r.car_id)
    .in("status", ["planned", "active"])
    .neq("id", r.id);
  for (const o of others ?? []) {
    if (o.status === "active") {
      return "Poprzedni kierowca nie zwrócił jeszcze tego auta. Odbiór będzie możliwy po zamknięciu zwrotu — w razie potrzeby skontaktuj się z administratorem.";
    }
    const oEnd = new Date(o.ends_at);
    if (new Date(o.starts_at) <= now && now < oEnd) {
      return o.type === "service"
        ? `Auto jest w serwisie do ${formatUntil(oEnd, now)}.`
        : `Auto jest zarezerwowane przez inną osobę do ${formatUntil(oEnd, now)}.`;
    }
  }

  // Kierowca nie może mieć dwóch odebranych aut naraz (I.7).
  const { data: mine } = await admin
    .from("reservations")
    .select("id")
    .eq("user_id", r.user_id!)
    .eq("status", "active")
    .limit(1);
  if (mine && mine.length > 0) {
    return "Najpierw zwróć auto, które masz odebrane.";
  }

  return null;
}

// Czy odbiór jest już w oknie czasowym? (do pokazania przycisku „Odbierz”)
export function isPickupTime(starts_at: string, ends_at: string, now: Date) {
  return (
    now.getTime() >= new Date(starts_at).getTime() - PICKUP_EARLY_MS &&
    now < new Date(ends_at)
  );
}

// "61 470" albo "61470" → 61470; null, gdy to nie jest liczba całkowita.
export function parseOdometer(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "").replace(/\s/g, "");
  if (!/^\d{1,7}$/.test(text)) return null;
  return Number(text);
}
