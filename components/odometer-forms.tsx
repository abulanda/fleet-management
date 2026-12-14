"use client";

// Formularze odbioru i zwrotu. Oba mają jedno pole: stan licznika.
// Podpowiedzi pod polem liczą się na bieżąco w przeglądarce; ostateczne
// sprawdzenie i zapis robią akcje serwerowe pickUpCar i returnCar.

import { useActionState, useState } from "react";
import { pickUpCar, returnCar, type FormState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const km = (n: number) => `${n.toLocaleString("pl-PL")} km`;

function OdometerField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Input
      id="odometer"
      name="odometer"
      type="number"
      inputMode="numeric"
      min={0}
      step={1}
      className="h-11 text-base"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
    />
  );
}

function ErrorMessage({ state }: { state: FormState }) {
  if (!state.error) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
      {state.error}
    </p>
  );
}

export function PickupForm({ id, suggested }: { id: string; suggested: number }) {
  const [state, action, pending] = useActionState(pickUpCar, { error: null });
  // Pole wypełnione podpowiedzią: zwykle wystarczy potwierdzić (4.1).
  const [value, setValue] = useState(String(suggested));
  const n = Number(value);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-2">
        <Label htmlFor="odometer">Stan licznika przy odbiorze</Label>
        <OdometerField value={value} onChange={setValue} />
        <p className="text-sm text-muted-foreground">
          Przy ostatnim zwrocie: {km(suggested)}. Sprawdź licznik w aucie i
          popraw, jeśli się różni.
        </p>
        {value !== "" && n < suggested && (
          <p className="text-sm text-red-700">
            Nie może być mniej niż przy ostatnim zwrocie. Jeśli tamten wpis jest
            błędny, zgłoś to administratorowi.
          </p>
        )}
        {n > suggested && (
          <p className="text-sm text-amber-700">
            Więcej o {km(n - suggested)} niż przy ostatnim zwrocie — zostanie to
            zapisane jako rozbieżność w raporcie.
          </p>
        )}
      </div>
      <ErrorMessage state={state} />
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? "Zapisuję…" : "Potwierdzam odbiór"}
      </Button>
    </form>
  );
}

export function ReturnForm({ id, start }: { id: string; start: number }) {
  const [state, action, pending] = useActionState(returnCar, { error: null });
  const [value, setValue] = useState(""); // licznik końcowy zawsze wpisuje kierowca
  const n = Number(value);
  const distance = n - start;

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-2">
        <Label htmlFor="odometer">Stan licznika przy zwrocie</Label>
        <OdometerField value={value} onChange={setValue} />
        <p className="text-sm text-muted-foreground">Przy odbiorze: {km(start)}.</p>
        {value !== "" && distance < 0 && (
          <p className="text-sm text-red-700">
            Nie może być mniej niż przy odbiorze.
          </p>
        )}
        {value !== "" && distance >= 0 && (
          <p className="text-sm">Przejechano: {km(distance)}</p>
        )}
      </div>
      <ErrorMessage state={state} />
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? "Zapisuję…" : "Zwracam auto"}
      </Button>
    </form>
  );
}
