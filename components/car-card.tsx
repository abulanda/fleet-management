import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  getCarStatus,
  getUpcoming,
  type CarStatus,
  type OccupancyRow,
} from "@/lib/car-status";
import { formatRange, formatTime, formatUntil, isSameDay } from "@/lib/time";

type Car = { id: string; name: string; plate: string; image_url: string | null };

// Kolor kropki i tekst statusu dla każdego rodzaju statusu.
function describeStatus(status: CarStatus, now: Date) {
  switch (status.kind) {
    case "free":
      return {
        color: "bg-green-600",
        text:
          status.nextStart && isSameDay(status.nextStart, now)
            ? `Wolne do ${formatTime(status.nextStart)}`
            : "Wolne",
      };
    case "reserved":
      return {
        color: "bg-amber-500",
        text: `Zarezerwowane do ${formatUntil(status.until, now)} – ${status.driver}`,
      };
    case "busy":
      return {
        color: "bg-amber-500",
        text: `Zajęte do ${formatUntil(status.until, now)} – ${status.driver}`,
      };
    case "overdue":
      return {
        color: "bg-red-600",
        text: `Po terminie od ${formatUntil(status.since, now)} – ${status.driver}`,
      };
    case "service":
      return {
        color: "bg-gray-400",
        text: `Serwis do ${formatUntil(status.until, now)}`,
      };
  }
}

export function CarCard({
  car,
  rows,
  now,
}: {
  car: Car;
  rows: OccupancyRow[]; // wiersze occupancy tylko dla tego auta
  now: Date;
}) {
  const status = describeStatus(getCarStatus(rows, now), now);
  const upcoming = getUpcoming(rows, now);

  return (
    <div className="rounded-lg border bg-card p-4 flex flex-col gap-3">
      {/* Zwykły <img>: zdjęcie jest już zmniejszone przy wgrywaniu. */}
      {car.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={car.image_url}
          alt={car.name}
          className="h-40 w-full rounded-md object-cover"
          referrerPolicy="no-referrer"
        />
      )}
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold">{car.name}</h3>
        <span className="text-sm text-muted-foreground">{car.plate}</span>
      </div>

      <p className="flex items-center gap-2 text-sm">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${status.color}`} />
        {status.text}
      </p>

      {upcoming.length > 0 && (
        <ul className="text-sm text-muted-foreground flex flex-col gap-1">
          {upcoming.map((r) => (
            <li key={r.id}>
              {formatRange(new Date(r.starts_at), new Date(r.ends_at), now)} ·{" "}
              {r.type === "service" ? "Serwis" : r.driver_name}
            </li>
          ))}
        </ul>
      )}

      {/* Dostępne zawsze, także w serwisie: można rezerwować na później. */}
      <Button asChild className="w-full h-11">
        <Link href={`/reserve?car=${car.id}`}>Zarezerwuj</Link>
      </Button>
    </div>
  );
}
