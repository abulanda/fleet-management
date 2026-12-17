"use server";

// AKCJE SERWEROWE — jedyne miejsce, w którym aplikacja zapisuje dane (decyzja I.4).
// Każda akcja:
//  1. sama ustala, kto jest zalogowany (z sesji, nigdy z formularza),
//  2. sprawdza reguły z analizy (p. 5), których nie pilnuje baza,
//  3. zapisuje kluczem serwisowym; ograniczenia w bazie (kolizje, liczniki)
//     działają niezależnie i są ostatnią linią obrony.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { OTHER_PURPOSE, PURPOSES } from "@/lib/purposes";
import { createAdminClient } from "@/lib/supabase/admin";
import { fromWarsawInput } from "@/lib/time";
import { translateDbError } from "@/lib/db-errors";
import {
  getOwnReservation,
  getPickupBlocker,
  getSuggestedOdometer,
  parseOdometer,
} from "@/lib/reservations";

// Tolerancja dla startu „teraz” (decyzja 5.1): formularz wysłany chwilę
// po otwarciu nie może zostać odrzucony za start w przeszłości.
const START_TOLERANCE_MS = 10 * 60 * 1000;

// Wynik akcji formularza: komunikat błędu albo (bez przekierowania) informacja,
// że operacja się udała; conflicts — kolizje serwisu z rezerwacjami (panel).
export type FormState = {
  error: string | null;
  done?: boolean;
  conflicts?: Conflict[];
};

export type Conflict = {
  id: string;
  driver: string;
  range: string;
  picked_up: boolean;
};

export async function createReservation(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  // 1. Kto rezerwuje? Każdy zalogowany, na siebie albo na inną osobę.
  const user = await getCurrentUser();
  if (!user) return { error: "Twoje konto nie ma profilu w aplikacji." };

  // 2. Odczyt i sprawdzenie pól formularza.
  const carId = String(formData.get("car_id") ?? "");
  const driverId = String(formData.get("driver_id") ?? "") || user.id;
  const forOther = driverId !== user.id;
  const startsAt = fromWarsawInput(String(formData.get("starts_at") ?? ""));
  const endsAt = fromWarsawInput(String(formData.get("ends_at") ?? ""));
  const purposeChoice = String(formData.get("purpose") ?? "");
  const purposeOther = String(formData.get("purpose_other") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!carId) return { error: "Wybierz auto." };
  if (!startsAt || !endsAt) return { error: "Podaj poprawną datę i godzinę początku i końca." };

  // Cel obowiązkowy (4.3): z listy albo wpisany po wybraniu „Inne”.
  let purpose: string;
  if (purposeChoice === OTHER_PURPOSE) {
    if (!purposeOther) return { error: "Wpisz cel wyjazdu." };
    purpose = purposeOther.slice(0, 200);
  } else if (PURPOSES.includes(purposeChoice)) {
    purpose = purposeChoice;
  } else {
    return { error: "Wybierz cel wyjazdu." };
  }

  // 3. Reguły z analizy (p. 5).
  const now = Date.now();
  if (endsAt <= startsAt) {
    return { error: "Koniec musi być później niż początek." };
  }
  if (startsAt.getTime() < now - START_TOLERANCE_MS) {
    return { error: "Początek nie może być w przeszłości." };
  }

  const admin = createAdminClient();

  // Osoba z formularza musi istnieć. Dalsze reguły dotyczą kierowcy,
  // czyli osoby, na którą jest rezerwacja.
  if (forOther) {
    const { data: driver } = await admin
      .from("profiles")
      .select("id")
      .eq("id", driverId)
      .maybeSingle();
    if (!driver) return { error: "Wybierz osobę z listy." };
  }

  // Niezamknięty zwrot po terminie blokuje nowe rezerwacje (p. 5, przeciw P9).
  const { data: overdue } = await admin
    .from("reservations")
    .select("id")
    .eq("user_id", driverId)
    .eq("status", "active")
    .lt("ends_at", new Date(now).toISOString())
    .limit(1);
  if (overdue && overdue.length > 0) {
    return {
      error: forOther
        ? "Ta osoba ma auto po terminie. Najpierw musi je zwrócić."
        : "Najpierw zwróć auto, które masz po terminie.",
    };
  }

  // 4. Zapis. Kolizje sprawdza baza (no_car_overlap, no_driver_overlap) —
  //    także gdy dwie osoby klikną „Zarezerwuj” w tej samej chwili.
  const { data, error } = await admin
    .from("reservations")
    .insert({
      car_id: carId,
      user_id: driverId, // zalogowany albo sprawdzona wyżej osoba z listy
      type: "trip",
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      purpose,
      notes: notes ? notes.slice(0, 500) : null,
    })
    .select("id")
    .single();

  if (error) {
    if (forOther && error.message.includes("no_driver_overlap")) {
      return { error: "Ta osoba ma już inną rezerwację w tym czasie." };
    }
    return { error: translateDbError(error) };
  }

  // 5. Odśwież ekran główny i wróć na niego z potwierdzeniem.
  revalidatePath("/");
  redirect(forOther ? "/?done=reserved_other" : `/?reserved=${data.id}`);
}

// ---------------------------------------------------------------------
// ODBIÓR AUTA (analiza p. 4, funkcja 3; p. 5; decyzje 4.1, I.2, I.5, I.7, I.8)
// ---------------------------------------------------------------------
export async function pickUpCar(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Twoje konto nie ma profilu w aplikacji." };

  // Rezerwacja musi należeć do zalogowanej osoby (I.8).
  const reservation = await getOwnReservation(String(formData.get("id") ?? ""), user);
  if (!reservation) return { error: "Nie znaleziono rezerwacji." };

  const now = new Date();
  const blocker = await getPickupBlocker(reservation, now);
  if (blocker) return { error: blocker };

  // Licznik: nie mniejszy niż przy ostatnim zwrocie. Podpowiedź liczona
  // od nowa w chwili kliknięcia, nie ta z chwili otwarcia strony (4.1).
  const odometer = parseOdometer(formData.get("odometer"));
  if (odometer === null) return { error: "Podaj stan licznika (pełne kilometry)." };
  const suggested = await getSuggestedOdometer(reservation);
  if (odometer < suggested) {
    return {
      error: `Licznik nie może być mniejszy niż przy ostatnim zwrocie (${suggested} km). Jeśli tamten wpis jest błędny, zgłoś to administratorowi.`,
    };
  }

  // Zapis. Warunek status = 'planned' i unikalne indeksy w bazie chronią
  // przed dwoma jednoczesnymi odbiorami (I.5, I.7).
  const { data, error } = await createAdminClient()
    .from("reservations")
    .update({
      status: "active",
      picked_up_at: now.toISOString(),
      odometer_suggested: suggested, // do raportu rozbieżności
      odometer_start: odometer,
    })
    .eq("id", reservation.id)
    .eq("status", "planned")
    .select("id");

  if (error) return { error: translateDbError(error) };
  if (!data || data.length === 0) return { error: "Ta rezerwacja nie czeka już na odbiór." };

  revalidatePath("/");
  redirect("/?done=picked");
}

// ---------------------------------------------------------------------
// ZWROT AUTA (analiza p. 4, funkcja 3; p. 5; decyzja I.1)
// ---------------------------------------------------------------------
export async function returnCar(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Twoje konto nie ma profilu w aplikacji." };

  const reservation = await getOwnReservation(String(formData.get("id") ?? ""), user);
  if (!reservation) return { error: "Nie znaleziono rezerwacji." };
  if (reservation.status !== "active") return { error: "To auto nie jest odebrane." };

  const odometer = parseOdometer(formData.get("odometer"));
  if (odometer === null) return { error: "Podaj stan licznika (pełne kilometry)." };
  if (odometer < (reservation.odometer_start ?? 0)) {
    return {
      error: `Licznik nie może być mniejszy niż przy odbiorze (${reservation.odometer_start} km).`,
    };
  }

  // returned_at = teraz. Zwrot przed końcem rezerwacji od razu zwalnia auto (I.1).
  const { data, error } = await createAdminClient()
    .from("reservations")
    .update({
      status: "closed",
      returned_at: new Date().toISOString(),
      odometer_end: odometer,
    })
    .eq("id", reservation.id)
    .eq("status", "active")
    .select("id");

  if (error) return { error: translateDbError(error) };
  if (!data || data.length === 0) return { error: "To auto zostało już zwrócone." };

  revalidatePath("/");
  redirect("/?done=returned");
}

// ---------------------------------------------------------------------
// ANULOWANIE WŁASNEJ REZERWACJI (analiza p. 4, funkcja 1; p. 5 „Kto co zmienia”)
// Pracownik anuluje tylko własną rezerwację i tylko przed odbiorem.
// Rezerwacji nie usuwamy: status „cancelled” zostaje w historii, a baza
// przestaje ją liczyć przy kolizjach (warunek status <> 'cancelled').
// ---------------------------------------------------------------------
export async function cancelReservation(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Twoje konto nie ma profilu w aplikacji." };

  const reservation = await getOwnReservation(String(formData.get("id") ?? ""), user);
  if (!reservation) return { error: "Nie znaleziono rezerwacji." };
  if (reservation.status !== "planned") {
    return { error: "Można anulować tylko rezerwację, której auto nie zostało odebrane." };
  }

  // Warunek status = 'planned': jeśli w tej samej chwili auto zostało
  // odebrane w innej karcie, anulowanie nic nie zmieni.
  const { data, error } = await createAdminClient()
    .from("reservations")
    .update({ status: "cancelled" })
    .eq("id", reservation.id)
    .eq("status", "planned")
    .select("id");

  if (error) return { error: translateDbError(error) };
  if (!data || data.length === 0) {
    return { error: "Można anulować tylko rezerwację, której auto nie zostało odebrane." };
  }

  revalidatePath("/");
  redirect("/?done=cancelled");
}
