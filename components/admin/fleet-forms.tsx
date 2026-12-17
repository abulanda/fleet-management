"use client";

// Formularze administratora: auto, średnia cena paliwa, użytkownik.

import { useActionState, useId, useState } from "react";
import type { FormState } from "@/app/actions";
import { createUser, saveCar, saveFuelPrice } from "@/app/admin/fleet-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { shrinkPhoto } from "@/lib/shrink-photo";

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

// Wartości pól trzymamy w stanie: po błędzie zostają, po dodaniu pola się czyszczą.
function useFormValues(action: Action, initial: Record<string, string>, clearAfterSave: boolean) {
  const [values, setValues] = useState(initial);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (result.done && clearAfterSave) setValues(initial);
      return result;
    },
    { error: null },
  );
  const bind = (name: string) => ({
    name,
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value } = e.target;
      setValues((v) => ({ ...v, [name]: value }));
    },
  });
  return { state, formAction, pending, bind };
}

function Field({ label, ...props }: React.ComponentProps<"input"> & { label: string }) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} className="h-11 text-base" {...props} />
    </div>
  );
}

function Result({ state, pending, label }: { state: FormState; pending: boolean; label: string }) {
  return (
    <>
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.done && !pending && (
        <p role="status" className="text-sm text-green-700">
          Zapisano.
        </p>
      )}
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? "Zapisuję…" : label}
      </Button>
    </>
  );
}

type Car = {
  id: string;
  name: string;
  plate: string;
  image_url: string | null;
  fuel_per_100km: number | null;
};

export function CarForm({ car }: { car?: Car }) {
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null);
  const photoId = useId();

  const choosePhoto = (file: File | undefined) => {
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto(file ? { file, preview: URL.createObjectURL(file) } : null);
  };

  // Zdjęcie zmniejszamy dopiero przy zapisie i dołączamy do formularza.
  const save: Action = async (previous, formData) => {
    if (photo) {
      try {
        formData.set("photo", await shrinkPhoto(photo.file), "photo.jpg");
      } catch {
        return { error: "Nie udało się odczytać zdjęcia. Wybierz plik JPG lub PNG." };
      }
    }
    const result = await saveCar(previous, formData);
    if (result.done) choosePhoto(undefined);
    return result;
  };

  const { state, formAction, pending, bind } = useFormValues(
    save,
    {
      name: car?.name ?? "",
      plate: car?.plate ?? "",
      fuel_per_100km: car?.fuel_per_100km?.toString().replace(".", ",") ?? "",
      initial_odometer: "",
    },
    !car,
  );
  const shownPhoto = photo?.preview ?? car?.image_url;
  return (
    <form action={formAction} className="flex flex-col gap-4 pt-4">
      {car && <input type="hidden" name="id" value={car.id} />}
      <Field label="Nazwa" {...bind("name")} maxLength={100} required />
      <Field label="Numer rejestracyjny" {...bind("plate")} maxLength={20} required />
      {!car && (
        <Field label="Stan licznika (km)" {...bind("initial_odometer")} inputMode="numeric" required />
      )}
      <Field
        label="Średnie spalanie (l/100 km)"
        {...bind("fuel_per_100km")}
        inputMode="decimal"
        placeholder="np. 6,5"
      />
      <div className="grid gap-2">
        <Label htmlFor={photoId}>{car?.image_url ? "Zmień zdjęcie" : "Zdjęcie"}</Label>
        {shownPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shownPhoto}
            alt="Podgląd zdjęcia auta"
            className="h-40 w-full rounded-md object-cover"
            referrerPolicy="no-referrer"
          />
        )}
        {/* Bez atrybutu name: duży oryginał nie jest wysyłany. */}
        <Input
          id={photoId}
          type="file"
          accept="image/*"
          className="h-11 text-base"
          onChange={(e) => choosePhoto(e.target.files?.[0])}
        />
      </div>
      <Result state={state} pending={pending} label={car ? "Zapisz zmiany" : "Dodaj auto"} />
    </form>
  );
}

export function FuelPriceForm({ today }: { today: string }) {
  const { state, formAction, pending, bind } = useFormValues(
    saveFuelPrice,
    { valid_from: today, price_per_liter: "" },
    true,
  );
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Obowiązuje od" {...bind("valid_from")} type="date" required />
      <Field
        label="Średnia cena (zł/l)"
        {...bind("price_per_liter")}
        inputMode="decimal"
        placeholder="np. 6,20"
        required
      />
      <Result state={state} pending={pending} label="Zapisz cenę" />
    </form>
  );
}

export function UserForm() {
  const { state, formAction, pending, bind } = useFormValues(
    createUser,
    { full_name: "", email: "", password: "", role: "employee" },
    true,
  );
  return (
    <form action={formAction} className="flex flex-col gap-4 pt-4">
      <Field label="Imię i nazwisko" {...bind("full_name")} maxLength={100} required />
      <Field label="E-mail" {...bind("email")} type="email" autoComplete="off" required />
      <Field
        label="Hasło startowe (min. 8 znaków)"
        {...bind("password")}
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
      />
      <div className="grid gap-2">
        <Label htmlFor="role">Rola</Label>
        <select
          id="role"
          className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm"
          {...bind("role")}
        >
          <option value="employee">Pracownik</option>
          <option value="admin">Administrator</option>
        </select>
      </div>
      <Result state={state} pending={pending} label="Dodaj użytkownika" />
    </form>
  );
}
