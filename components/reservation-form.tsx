"use client";

// Formularz rezerwacji (analiza p. 4, funkcja 2). Działa w przeglądarce, bo
// reaguje na zmiany pól: zajętość auta w wybranym dniu, szybki wybór końca,
// pole tekstowe po wybraniu „Inne”. Zapis robi akcja serwerowa createReservation.

import Link from "next/link";
import { useActionState, useState } from "react";
import { createReservation, type FormState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OccupancyRow } from "@/lib/car-status";
import { OTHER_PURPOSE, PURPOSES } from "@/lib/purposes";
import { dayKey, formatRange } from "@/lib/time";

type Car = { id: string; name: string; plate: string };

// --- Szybki wybór końca. Działa na tekście "RRRR-MM-DDTGG:MM" (czas polski),
//     bez stref czasowych urządzenia: traktujemy go jak „zegar ścienny”.
function addHours(value: string, hours: number): string {
  const [date, time] = value.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d, h + hours, min));
  return shifted.toISOString().slice(0, 16);
}

const selectClass =
  "flex h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm";

export function ReservationForm({
  cars,
  occupancy,
  defaultCarId,
  defaultStart,
}: {
  cars: Car[];
  occupancy: OccupancyRow[];
  defaultCarId: string;
  defaultStart: string; // "RRRR-MM-DDTGG:MM", teraz w czasie polskim
}) {
  // useActionState: wywołuje akcję serwerową i przechowuje jej wynik (błąd),
  // `pending` mówi, czy zapis jeszcze trwa.
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createReservation,
    { error: null },
  );

  // Pola kontrolowane: po błędzie wpisane wartości zostają w formularzu.
  const [carId, setCarId] = useState(defaultCarId);
  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState("");
  const [purpose, setPurpose] = useState(""); // bez wartości domyślnej
  const [purposeOther, setPurposeOther] = useState("");
  const [notes, setNotes] = useState("");

  // Zajętość wybranego auta w dniu rozpoczęcia (także wielodniowe i serwis).
  const day = start.slice(0, 10);
  const now = new Date();
  // Auto odebrane i niezwrócone po terminie: fizycznie go nie ma, więc
  // traktujemy je jako zajęte co najmniej do teraz.
  const isOverdue = (r: OccupancyRow) =>
    r.status === "active" && new Date(r.ends_at) < now;
  const busy = occupancy
    .filter(
      (r) =>
        r.car_id === carId &&
        dayKey(new Date(r.starts_at)) <= day &&
        (dayKey(new Date(r.ends_at)) >= day || (isOverdue(r) && dayKey(now) <= day)),
    )
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  // „do 17:00” ma sens tylko, gdy start jest przed 17:00 tego dnia.
  const until17 = start && start.slice(11) < "17:00" ? `${day}T17:00` : null;

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="grid gap-2">
        <Label htmlFor="car_id">Auto</Label>
        <select
          id="car_id"
          name="car_id"
          className={selectClass}
          value={carId}
          onChange={(e) => setCarId(e.target.value)}
          required
        >
          {cars.map((car) => (
            <option key={car.id} value={car.id}>
              {car.name} ({car.plate})
            </option>
          ))}
        </select>
        <div className="text-sm text-muted-foreground">
          {busy.length === 0 ? (
            "W tym dniu wolne."
          ) : (
            <ul className="flex flex-col gap-0.5">
              <li>Zajęte w tym dniu:</li>
              {busy.map((r) => (
                <li key={r.id}>
                  • {formatRange(new Date(r.starts_at), new Date(r.ends_at), now)}{" "}
                  {r.type === "service" ? "Serwis" : r.driver_name}
                  {isOverdue(r) && " – po terminie, auto jeszcze nie wróciło"}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="starts_at">Od</Label>
        <Input
          id="starts_at"
          name="starts_at"
          type="datetime-local"
          className="h-11 text-base"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="ends_at">Do</Label>
        <Input
          id="ends_at"
          name="ends_at"
          type="datetime-local"
          className="h-11 text-base"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          required
        />
        {/* Szybki wybór liczony od wybranej godziny rozpoczęcia. */}
        {start && (
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEnd(addHours(start, 1))}>
              +1 h
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setEnd(addHours(start, 3))}>
              +3 h
            </Button>
            {until17 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setEnd(until17)}>
                do 17:00
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="purpose">Cel</Label>
        <select
          id="purpose"
          name="purpose"
          className={selectClass}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          required
        >
          <option value="" disabled>
            Wybierz cel…
          </option>
          {PURPOSES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
          <option value={OTHER_PURPOSE}>{OTHER_PURPOSE}…</option>
        </select>
        {purpose === OTHER_PURPOSE && (
          <Input
            name="purpose_other"
            className="h-11 text-base"
            placeholder="np. Klient w Tarnowie"
            value={purposeOther}
            onChange={(e) => setPurposeOther(e.target.value)}
            maxLength={200}
            required
            autoFocus
          />
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="notes">Uwagi (opcjonalnie)</Label>
        <Input
          id="notes"
          name="notes"
          className="h-11 text-base"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={500}
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? "Rezerwuję…" : "Zarezerwuj"}
      </Button>
      <Button asChild variant="ghost" className="w-full">
        <Link href="/">Anuluj</Link>
      </Button>
    </form>
  );
}
