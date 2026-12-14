"use client";

// Anulowanie w dwóch krokach: „Anuluj rezerwację” → „Na pewno?” Tak / Nie.
// Chroni przed przypadkowym dotknięciem na telefonie. Zapis robi akcja
// serwerowa cancelReservation.

import { useActionState, useState } from "react";
import { cancelReservation } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function CancelButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(cancelReservation, { error: null });
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full"
        onClick={() => setConfirming(true)}
      >
        Anuluj rezerwację
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm">Na pewno anulować tę rezerwację?</p>
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" className="h-11 flex-1" disabled={pending}>
          {pending ? "Anuluję…" : "Tak, anuluj"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1"
          onClick={() => setConfirming(false)}
          disabled={pending}
        >
          Nie
        </Button>
      </div>
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
