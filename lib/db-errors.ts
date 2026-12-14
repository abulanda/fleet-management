// Błędy z bazy (nazwy ograniczeń z supabase/01_schema.sql) → polskie komunikaty.
// Wspólne dla akcji pracownika i administratora.

// Błędy z bazy → zrozumiałe komunikaty po polsku.
export function translateDbError(error: { code?: string; message: string }): string {
  if (error.message.includes("no_car_overlap")) {
    return "Auto jest zajęte w tym czasie. Wybierz inną godzinę albo inne auto.";
  }
  if (error.message.includes("ends_after_start")) {
    return "Koniec musi być później niż początek.";
  }
  if (error.message.includes("no_driver_overlap")) {
    return "Masz już inną rezerwację w tym czasie.";
  }
  if (error.message.includes("one_active_per_car")) {
    return "Ktoś właśnie odebrał to auto.";
  }
  if (error.message.includes("one_active_per_driver")) {
    return "Najpierw zwróć auto, które masz odebrane.";
  }
  if (error.message.includes("odometer_end_not_less")) {
    return "Licznik nie może być mniejszy niż przy odbiorze.";
  }
  if (error.code === "23503") return "Wybrane auto nie istnieje.";
  return "Nie udało się zapisać rezerwacji. Spróbuj ponownie.";
}
