"use client";

// Anulowanie w dwóch krokach: „Anuluj rezerwację” → „Na pewno?” Tak / Nie.
// Chroni przed przypadkowym dotknięciem na telefonie. Zapis robi akcja
// serwerowa: domyślnie cancelReservation (pracownik), w panelu administratora
// przekazywana jest akcja administracyjna.

import { useActionState, useState } from "react";
import { cancelReservation, type FormState } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function CancelButton({
  id,
  label = "Anuluj rezerwację",
  doneText = "Anulowano.",
  action: serverAction = cancelReservation,
}: {
  id: string;
  label?: string;
  doneText?: string;
  action?: (previous: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, action, pending] = useActionState(serverAction, { error: null });
  const [confirming, setConfirming] = useState(false);

  if (state.done) {
    return <p className="text-sm text-muted-foreground">{doneText}</p>;
  }

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full"
        onClick={() => setConfirming(true)}
      >
        {label}
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm">Na pewno? Tej operacji nie można cofnąć.</p>
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" className="h-11 flex-1" disabled={pending}>
          {pending ? "Zapisuję…" : "Tak"}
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
