import Link from "next/link";
import { CarCard } from "@/components/car-card";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/logout-button";
import { MyReservations, type MyReservation } from "@/components/my-reservations";
import { PageShell } from "@/components/page-shell";
import { getCurrentUser } from "@/lib/auth";
import type { OccupancyRow } from "@/lib/car-status";
import { createClient } from "@/lib/supabase/server";
import { formatRange } from "@/lib/time";

// Ekran główny (analiza p. 4, funkcja 1): moje rezerwacje + lista aut ze statusem.
// To komponent serwerowy: działa na serwerze przy każdym wejściu, czyta dane
// z bazy jako zalogowana osoba (z RLS) i wysyła do przeglądarki gotowy HTML.
export default async function HomePage({
  searchParams,
}: {
  // ?reserved=<id> po rezerwacji, ?done=reserved_other|picked|returned|cancelled po rezerwacji dla kogoś, odbiorze, zwrocie, anulowaniu
  searchParams: Promise<{ reserved?: string; done?: string }>;
}) {
  const { reserved, done } = await searchParams;
  const user = await getCurrentUser();
  const now = new Date();

  if (!user) {
    return (
      <PageShell header={<LogoutButton />}>
        <p className="text-sm">
          To konto nie ma jeszcze profilu w aplikacji. Skontaktuj się z
          administratorem.
        </p>
      </PageShell>
    );
  }

  const supabase = await createClient();

  // Trzy zapytania naraz (Promise.all), żeby nie czekać na każde po kolei.
  const [carsResult, occupancyResult, mineResult] = await Promise.all([
    supabase.from("cars").select("id, name, plate, image_url").order("name"),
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

  // Potwierdzenie rezerwacji: szukamy jej wśród MOICH rezerwacji.
  const confirmed = reserved ? mine.find((r) => r.id === reserved) : undefined;

  return (
    <PageShell
      header={
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{user.fullName}</span>
          {/* Link tylko dla administratora; sam panel i tak sprawdza rolę. */}
          {user.role === "admin" && (
            <Button asChild variant="outline" size="sm">
              <Link href="/admin">Panel</Link>
            </Button>
          )}
          <LogoutButton />
        </div>
      }
    >
      {confirmed && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Zarezerwowano: {confirmed.car_name},{" "}
          {formatRange(new Date(confirmed.starts_at), new Date(confirmed.ends_at), now)}
        </p>
      )}

      {done === "picked" && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Odbiór zapisany. Szerokiej drogi!
        </p>
      )}
      {done === "reserved_other" && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Zarezerwowano dla wybranej osoby. Rezerwacja jest na jej koncie.
        </p>
      )}
      {done === "cancelled" && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Rezerwacja anulowana.
        </p>
      )}
      {done === "returned" && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Zwrot zapisany. Dziękujemy!
        </p>
      )}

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
    </PageShell>
  );
}
