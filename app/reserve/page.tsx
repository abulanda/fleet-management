import { redirect } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { ReservationForm } from "@/components/reservation-form";
import { getCurrentUser } from "@/lib/auth";
import type { OccupancyRow } from "@/lib/car-status";
import { createClient } from "@/lib/supabase/server";
import { toWarsawInput } from "@/lib/time";

// Strona formularza rezerwacji. Adres /reserve?car=<id> — auto wybrane
// przyciskiem „Zarezerwuj” przy karcie auta na ekranie głównym.
export default async function ReservePage({
  searchParams,
}: {
  searchParams: Promise<{ car?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const { car } = await searchParams;
  const supabase = await createClient();

  const [carsResult, occupancyResult, peopleResult] = await Promise.all([
    supabase.from("cars").select("id, name, plate").order("name"),
    supabase.from("occupancy").select("*"),
    supabase.from("profiles").select("id, full_name").order("full_name"),
  ]);
  if (carsResult.error || occupancyResult.error || peopleResult.error) {
    throw new Error("Nie udało się wczytać danych. Odśwież stronę.");
  }

  const cars = carsResult.data;
  const defaultCarId = cars.some((c) => c.id === car) ? car! : cars[0]?.id ?? "";

  return (
    <PageShell>
      <h2 className="text-xl font-semibold">Rezerwacja</h2>
      <ReservationForm
        cars={cars}
        people={peopleResult.data}
        currentUserId={user.id}
        occupancy={occupancyResult.data as OccupancyRow[]}
        defaultCarId={defaultCarId}
        defaultStart={toWarsawInput(new Date())}
      />
    </PageShell>
  );
}
