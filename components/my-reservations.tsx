import Link from "next/link";
import { CancelButton } from "@/components/cancel-button";
import { Button } from "@/components/ui/button";
import { isPickupTime } from "@/lib/reservations";
import { formatRange } from "@/lib/time";

export type MyReservation = {
  id: string;
  starts_at: string;
  ends_at: string;
  purpose: string | null;
  status: "planned" | "active";
  car_name: string;
};

function statusLabel(r: MyReservation, now: Date) {
  if (r.status === "planned") return { text: "Zaplanowana", color: "text-muted-foreground" };
  if (new Date(r.ends_at) < now) return { text: "Po terminie", color: "text-red-600" };
  return { text: "Odebrana", color: "text-amber-600" };
}

// Sekcja „Moje rezerwacje”. Przycisk „Odbierz” pojawia się 10 minut przed
// startem, „Zwróć” — gdy auto jest odebrane, „Anuluj” — dopóki nie jest odebrane.
export function MyReservations({
  reservations,
  now,
}: {
  reservations: MyReservation[];
  now: Date;
}) {
  if (reservations.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold uppercase text-muted-foreground">
        Moje rezerwacje
      </h2>
      {reservations.map((r) => {
        const status = statusLabel(r, now);
        return (
          <div key={r.id} className="rounded-lg border bg-card p-4 flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{r.car_name}</span>
              <span className={`text-sm ${status.color}`}>{status.text}</span>
            </div>
            <span className="text-sm">
              {formatRange(new Date(r.starts_at), new Date(r.ends_at), now)}
            </span>
            {r.purpose && (
              <span className="text-sm text-muted-foreground">{r.purpose}</span>
            )}
            {r.status === "active" && (
              <Button asChild className="mt-2 h-11 w-full">
                <Link href={`/reservations/${r.id}`}>Zwróć</Link>
              </Button>
            )}
            {r.status === "planned" && isPickupTime(r.starts_at, r.ends_at, now) && (
              <Button asChild className="mt-2 h-11 w-full">
                <Link href={`/reservations/${r.id}`}>Odbierz</Link>
              </Button>
            )}
            {r.status === "planned" && (
              <div className="mt-2">
                <CancelButton id={r.id} />
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
