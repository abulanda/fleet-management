import Link from "next/link";
import { deleteFuelPrice } from "@/app/admin/fleet-actions";
import { CarForm, FuelPriceForm } from "@/components/admin/fleet-forms";
import { CancelButton } from "@/components/cancel-button";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dayKey } from "@/lib/time";

// Auta i średnie ceny paliwa (tylko administrator).
export default async function CarsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [cars, prices] = await Promise.all([
    supabase.from("cars").select("id, name, plate, image_url, fuel_per_100km").order("name"),
    supabase
      .from("fuel_prices")
      .select("valid_from, price_per_liter")
      .order("valid_from", { ascending: false }),
  ]);
  if (cars.error || prices.error) throw new Error("Nie udało się wczytać danych. Odśwież stronę.");

  return (
    <PageShell
      header={
        <Button asChild variant="outline" size="sm">
          <Link href="/admin">Panel</Link>
        </Button>
      }
    >
      <h2 className="text-xl font-semibold">Auta i paliwo</h2>

      <details className="rounded-lg border bg-card p-4">
        <summary className="cursor-pointer font-semibold">Dodaj auto</summary>
        <CarForm />
      </details>

      {cars.data.map((car) => (
        <details key={car.id} className="rounded-lg border bg-card p-4">
          <summary className="cursor-pointer">
            <span className="font-semibold">{car.name}</span>{" "}
            <span className="text-sm text-muted-foreground">
              {car.plate} ·{" "}
              {car.fuel_per_100km
                ? `${car.fuel_per_100km.toLocaleString("pl-PL")} l/100 km`
                : "brak spalania"}
            </span>
          </summary>
          <CarForm car={car} />
        </details>
      ))}

      <section className="flex flex-col gap-3 rounded-lg border bg-card p-4">
        <h3 className="font-semibold">Średnia cena paliwa</h3>
        <p className="text-sm text-muted-foreground">
          Cena obowiązuje od podanego dnia do następnego wpisu.
        </p>
        <FuelPriceForm today={dayKey(new Date())} />
        {prices.data.length === 0 && <p className="text-sm text-amber-700">Brak ceny paliwa.</p>}
        {prices.data.map((p) => (
          <div key={p.valid_from} className="flex flex-col gap-2 border-t pt-3 text-sm">
            <span>
              od {p.valid_from}:{" "}
              {p.price_per_liter.toLocaleString("pl-PL", { minimumFractionDigits: 2 })} zł/l
            </span>
            <CancelButton
              id={p.valid_from}
              label="Usuń cenę"
              doneText="Cena usunięta."
              action={deleteFuelPrice}
            />
          </div>
        ))}
      </section>
    </PageShell>
  );
}
