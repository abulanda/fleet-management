import { CarCard } from "@/components/car-card";
import { LogoutButton } from "@/components/logout-button";
import { MyReservations, type MyReservation } from "@/components/my-reservations";
import { getCurrentUser } from "@/lib/auth";
import type { OccupancyRow } from "@/lib/car-status";
import { createClient } from "@/lib/supabase/server";

// Ekran główny (analiza p. 4, funkcja 1): moje rezerwacje + lista aut ze statusem.
// To komponent serwerowy: działa na serwerze przy każdym wejściu, czyta dane
// z bazy jako zalogowana osoba (z RLS) i wysyła do przeglądarki gotowy HTML.
export default async function HomePage() {
  const user = await getCurrentUser();
  const now = new Date();

  if (!user) {
    return (
      <Shell header={<LogoutButton />}>
        <p className="text-sm">
          To konto nie ma jeszcze profilu w aplikacji. Skontaktuj się z
          administratorem.
        </p>
      </Shell>
    );
  }

  const supabase = await createClient();

  // Trzy zapytania naraz (Promise.all), żeby nie czekać na każde po kolei.
  const [carsResult, occupancyResult, mineResult] = await Promise.all([
    supabase.from("cars").select("id, name, plate").order("name"),
    // Zajętość wszystkich aut: widok bez liczników, celu i uwag (I.3).
    supabase.from("occupancy").select("*"),
    // Moje rezerwacje: tabela reservations, RLS i tak zwraca tylko moje.
    supabase
      .from("reservations")
      .select("id, starts_at, ends_at, purpose, status, cars(name)")
      .eq("user_id", user.id)
      .in("status", ["planned", "active"])
      .order("starts_at"),
  ]);

  if (carsResult.error || occupancyResult.error || mineResult.error) {
    throw new Error("Nie udało się wczytać danych. Odśwież stronę.");
  }

  const occupancy = occupancyResult.data as OccupancyRow[];

  // Aktualne moje rezerwacje: odebrane (także po terminie) i te, które
  // jeszcze się nie skończyły. Przeterminowane nieodebrane pomijamy.
  const mine: MyReservation[] = mineResult.data
    .filter((r) => r.status === "active" || new Date(r.ends_at) > now)
    .map((r) => ({
      id: r.id,
      starts_at: r.starts_at,
      ends_at: r.ends_at,
      purpose: r.purpose,
      status: r.status,
      // cars(name) to auto powiązane przez car_id
      car_name: (r.cars as unknown as { name: string } | null)?.name ?? "",
    }));

  return (
    <Shell
      header={
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{user.fullName}</span>
          <LogoutButton />
        </div>
      }
    >
      <MyReservations reservations={mine} now={now} />

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase text-muted-foreground">
          Auta
        </h2>
        {carsResult.data.map((car) => (
          <CarCard
            key={car.id}
            car={car}
            rows={occupancy.filter((r) => r.car_id === car.id)}
            now={now}
          />
        ))}
      </section>
    </Shell>
  );
}

// Wspólna rama strony: nagłówek i wąska kolumna pod telefon.
function Shell({
  header,
  children,
}: {
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-muted/40">
      <div className="mx-auto flex max-w-md flex-col gap-6 p-4">
        <header className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-bold">Auta służbowe</h1>
          {header}
        </header>
        {children}
      </div>
    </main>
  );
}
