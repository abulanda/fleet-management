"use server";

// AKCJE ADMINISTRATORA (analiza p. 4, funkcja 4 — wersja okrojona do MVP):
// blokady serwisowe, anulowanie dowolnej rezerwacji, zamykanie cudzych zwrotów.
// Osobne od akcji pracownika (decyzja I.8): każda sama sprawdza rolę admin
// w tabeli profiles i nie ufa niczemu z formularza poza danymi do zapisu.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Conflict, FormState } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";
import { translateDbError } from "@/lib/db-errors";
import { parseOdometer } from "@/lib/reservations";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatRange, fromWarsawInput } from "@/lib/time";

const START_TOLERANCE_MS = 10 * 60 * 1000;
const NO_ACCESS: FormState = { error: "Brak uprawnień administratora." };

async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.role === "admin";
}

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/");
}

// ---------------------------------------------------------------------
// NOWA BLOKADA SERWISOWA
// ---------------------------------------------------------------------
export async function createService(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isAdmin())) return NO_ACCESS;

  const carId = String(formData.get("car_id") ?? "");
  const startsAt = fromWarsawInput(String(formData.get("starts_at") ?? ""));
  const endsAt = fromWarsawInput(String(formData.get("ends_at") ?? ""));
  const reason = String(formData.get("notes") ?? "").trim();

  if (!carId) return { error: "Wybierz auto." };
  if (!startsAt || !endsAt) return { error: "Podaj poprawną datę i godzinę początku i końca." };
  if (endsAt <= startsAt) return { error: "Koniec musi być później niż początek." };
  if (startsAt.getTime() < Date.now() - START_TOLERANCE_MS) {
    return { error: "Początek nie może być w przeszłości." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("reservations").insert({
    car_id: carId,
    user_id: null, // serwis nie ma kierowcy (I.6)
    type: "service",
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    notes: reason ? reason.slice(0, 500) : null,
  });

  if (error?.message.includes("no_car_overlap")) {
    // Decyzja 1: nie anulujemy niczego automatycznie. Pokazujemy kolidujące
    // rezerwacje, a administrator świadomie je anuluje i zapisuje ponownie.
    const { data } = await admin
      .from("reservations")
      .select("id, type, status, starts_at, ends_at, profiles(full_name)")
      .eq("car_id", carId)
      .in("status", ["planned", "active"])
      .lt("starts_at", endsAt.toISOString())
      .order("starts_at");
    const now = new Date();
    const conflicts: Conflict[] = (data ?? [])
      // aktywny wyjazd blokuje auto aż do zwrotu, nawet po terminie
      .filter((r) => r.status === "active" || new Date(r.ends_at) > startsAt)
      .map((r) => ({
        id: r.id,
        driver:
          r.type === "service"
            ? "Serwis"
            : ((r.profiles as unknown as { full_name: string } | null)?.full_name ?? "?"),
        range: formatRange(new Date(r.starts_at), new Date(r.ends_at), now),
        picked_up: r.status === "active",
      }));
    return {
      error: "Auto ma w tym czasie rezerwacje. Anuluj je poniżej albo wybierz inny termin.",
      conflicts,
    };
  }
  if (error) return { error: translateDbError(error) };

  refresh();
  redirect("/admin?done=service");
}

// ---------------------------------------------------------------------
// ZAKOŃCZENIE TRWAJĄCEGO SERWISU (auto wróciło wcześniej) — decyzja 2
// ---------------------------------------------------------------------
export async function endServiceNow(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isAdmin())) return NO_ACCESS;

  const now = new Date().toISOString();
  const { data, error } = await createAdminClient()
    .from("reservations")
    .update({ ends_at: now })
    .eq("id", String(formData.get("id") ?? ""))
    .eq("type", "service")
    .eq("status", "planned")
    .lte("starts_at", now) // tylko trwający; przyszły serwis się anuluje
    .gt("ends_at", now)
    .select("id");

  if (error) return { error: translateDbError(error) };
  if (!data || data.length === 0) return { error: "Ten serwis już nie trwa." };

  refresh();
  return { error: null, done: true };
}

// ---------------------------------------------------------------------
// ANULOWANIE DOWOLNEJ REZERWACJI LUB SERWISU (przed odbiorem) — decyzja 6
// Bez przekierowania: panel i lista kolizji w formularzu serwisu zostają.
// ---------------------------------------------------------------------
export async function adminCancel(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isAdmin())) return NO_ACCESS;

  const { data, error } = await createAdminClient()
    .from("reservations")
    .update({ status: "cancelled" })
    .eq("id", String(formData.get("id") ?? ""))
    .eq("status", "planned") // odebranego auta się nie anuluje — zamyka się zwrot
    .select("id");

  if (error) return { error: translateDbError(error) };
  if (!data || data.length === 0) {
    return { error: "Można anulować tylko rezerwację, której auto nie zostało odebrane." };
  }

  refresh();
  return { error: null, done: true };
}

// ---------------------------------------------------------------------
// ZAMKNIĘCIE CUDZEGO ZWROTU (5.3) — decyzja 4
// Licznik z auta, nie mniejszy niż przy odbiorze; czas zwrotu = teraz.
// ---------------------------------------------------------------------
export async function adminCloseReturn(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await isAdmin())) return NO_ACCESS;

  const id = String(formData.get("id") ?? "");
  const odometer = parseOdometer(formData.get("odometer"));
  if (odometer === null) return { error: "Podaj stan licznika (pełne kilometry)." };

  const admin = createAdminClient();
  const { data: r } = await admin
    .from("reservations")
    .select("status, odometer_start")
    .eq("id", id)
    .maybeSingle();
  if (!r || r.status !== "active") return { error: "To auto nie jest odebrane." };
  if (odometer < r.odometer_start) {
    return { error: `Licznik nie może być mniejszy niż przy odbiorze (${r.odometer_start} km).` };
  }

  const { data, error } = await admin
    .from("reservations")
    .update({ status: "closed", returned_at: new Date().toISOString(), odometer_end: odometer })
    .eq("id", id)
    .eq("status", "active")
    .select("id");

  if (error) return { error: translateDbError(error) };
  if (!data || data.length === 0) return { error: "To auto zostało już zwrócone." };

  refresh();
  return { error: null, done: true };
}
