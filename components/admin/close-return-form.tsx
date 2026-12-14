"use client";

// Zamknięcie cudzego zwrotu przez administratora: przycisk → pole licznika.

import { useActionState, useState } from "react";
import { adminCloseReturn } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CloseReturnForm({ id, start }: { id: string; start: number }) {
  const [state, action, pending] = useActionState(adminCloseReturn, { error: null });
  const [open, setOpen] = useState(false);

  if (state.done) return <p className="text-sm text-muted-foreground">Zwrot zamknięty.</p>;

  if (!open) {
    return (
      <Button type="button" variant="outline" className="h-11 w-full" onClick={() => setOpen(true)}>
        Zamknij zwrot
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor={`odometer-${id}`} className="text-sm">
        Stan licznika w aucie (przy odbiorze: {start.toLocaleString("pl-PL")} km)
      </label>
      <Input
        id={`odometer-${id}`}
        name="odometer"
        type="number"
        inputMode="numeric"
        min={start}
        step={1}
        className="h-11 text-base"
        required
        autoFocus
      />
      <div className="flex gap-2">
        <Button type="submit" className="h-11 flex-1" disabled={pending}>
          {pending ? "Zapisuję…" : "Zamknij zwrot"}
        </Button>
        <Button type="button" variant="outline" className="h-11 flex-1" onClick={() => setOpen(false)} disabled={pending}>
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
