"use client";

// Formularz blokady serwisowej. Godziny jak w rezerwacji: czas polski,
// szybki wybór końca liczony od początku. Przy kolizji akcja zwraca listę
// rezerwacji, które administrator może tu od razu anulować (decyzja 1).

import Link from "next/link";
import { useActionState, useState } from "react";
import { adminCancel, createService } from "@/app/admin/actions";
import type { FormState } from "@/app/actions";
import { CancelButton } from "@/components/cancel-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addHoursToInput } from "@/lib/time";

type Car = { id: string; name: string; plate: string };

export function ServiceForm({ cars, defaultStart }: { cars: Car[]; defaultStart: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createService, {
    error: null,
  });
  const [carId, setCarId] = useState("");
  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState("");
  const [notes, setNotes] = useState("");

  return (
    <div className="flex flex-col gap-5">
      <form action={action} className="flex flex-col gap-5">
        <div className="grid gap-2">
          <Label htmlFor="car_id">Auto</Label>
          <select
            id="car_id"
            name="car_id"
            className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm"
            value={carId}
            onChange={(e) => setCarId(e.target.value)}
            required
          >
            <option value="" disabled>
              Wybierz auto…
            </option>
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.name} ({car.plate})
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="starts_at">Od</Label>
          <Input id="starts_at" name="starts_at" type="datetime-local" className="h-11 text-base"
            value={start} onChange={(e) => setStart(e.target.value)} required />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="ends_at">Do</Label>
          <Input id="ends_at" name="ends_at" type="datetime-local" className="h-11 text-base"
            value={end} onChange={(e) => setEnd(e.target.value)} required />
          {start && (
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEnd(`${start.slice(0, 10)}T17:00`)}>
                do 17:00
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setEnd(addHoursToInput(start, 24))}>
                +1 dzień
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setEnd(addHoursToInput(start, 72))}>
                +3 dni
              </Button>
            </div>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="notes">Powód (opcjonalnie)</Label>
          <Input id="notes" name="notes" className="h-11 text-base" placeholder="np. wymiana opon"
            value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
        </div>

        {state.error && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <Button type="submit" className="h-11 w-full" disabled={pending}>
          {pending ? "Zapisuję…" : "Zapisz serwis"}
        </Button>
      </form>

      {/* Lista kolizji poza formularzem serwisu (formularz nie może być w formularzu). */}
      {state.conflicts && state.conflicts.length > 0 && (
        <ul className="flex flex-col gap-3">
          {state.conflicts.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 rounded-lg border bg-card p-3 text-sm">
              <span>
                {c.range} · {c.driver}
              </span>
              {c.picked_up ? (
                <span className="text-muted-foreground">
                  Auto odebrane — najpierw trzeba zamknąć zwrot w panelu.
                </span>
              ) : (
                <CancelButton id={c.id} label="Anuluj" action={adminCancel} />
              )}
            </li>
          ))}
        </ul>
      )}

      <Button asChild variant="ghost" className="w-full">
        <Link href="/admin">Wróć do panelu</Link>
      </Button>
    </div>
  );
}
