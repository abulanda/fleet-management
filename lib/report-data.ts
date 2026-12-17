import { priceOn, type FuelPrice, type Trip } from "@/lib/report";
import { createClient } from "@/lib/supabase/server";

const PAGE = 1000; // Supabase zwraca najwyżej 1000 wierszy naraz

// Wyjazdy odebrane w podanym okresie. Wspólne dla strony raportu i pliku CSV,
// żeby oba zawsze pokazywały te same dane. Dostęp ogranicza RLS.
export async function loadTrips(start: Date, end: Date): Promise<Trip[]> {
  const supabase = await createClient();
  const { data: prices, error: pricesError } = await supabase
    .from("fuel_prices")
    .select("valid_from, price_per_liter")
    .order("valid_from", { ascending: false });
  if (pricesError) throw new Error("Nie udało się wczytać cen paliwa.");

  const trips: Trip[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase
      .from("reservations")
      .select(
        "id, picked_up_at, ends_at, returned_at, status, purpose, odometer_suggested, odometer_start, odometer_end, cars(name, plate, fuel_per_100km), profiles(full_name)",
      )
      .eq("type", "trip")
      .in("status", ["active", "closed"])
      .gte("picked_up_at", start.toISOString())
      .lt("picked_up_at", end.toISOString())
      .order("picked_up_at")
      .order("id")
      .range(offset, offset + PAGE - 1);
    if (error) throw new Error("Nie udało się wczytać raportu. Odśwież stronę.");

    for (const { cars, profiles, ...r } of data) {
      const car = cars as unknown as {
        name: string;
        plate: string;
        fuel_per_100km: number | null;
      } | null;
      trips.push({
        ...r,
        status: r.status as Trip["status"],
        car: car?.name ?? "?",
        plate: car?.plate ?? "?",
        driver: (profiles as unknown as { full_name: string } | null)?.full_name ?? "?",
        fuelPer100km: car?.fuel_per_100km ?? null,
        pricePerLiter: priceOn(prices as FuelPrice[], r.picked_up_at),
      });
    }
    if (data.length < PAGE) return trips;
  }
}
