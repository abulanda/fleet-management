"use server";

// AKCJE ADMINISTRATORA: auta, średnie ceny paliwa i użytkownicy.
// Każda sama sprawdza rolę, tak jak akcje w app/admin/actions.ts.

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";
import { parseOdometer } from "@/lib/reservations";
import { createAdminClient } from "@/lib/supabase/admin";
import { fromWarsawInput } from "@/lib/time";

const NO_ACCESS: FormState = { error: "Brak uprawnień administratora." };

async function isAdmin(): Promise<boolean> {
  return (await getCurrentUser())?.role === "admin";
}

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();

// "6,5" albo "6.5" → 6.5; null dla wartości spoza zakresu.
function parseDecimal(value: string, min: number, max: number): number | null {
  if (!/^\d+([.,]\d+)?$/.test(value)) return null;
  const n = Number(value.replace(",", "."));
  return n >= min && n <= max ? n : null;
}

const PHOTO_BUCKET = "car-photos"; // supabase/05_car_photos.sql
const MAX_PHOTO_BYTES = 1_000_000;

// Zapis zdjęcia w Supabase Storage. Przeglądarka wysyła zmniejszony JPEG, ale
// serwer i tak sprawdza rozmiar i początek pliku (każdy JPEG ma FF D8 FF).
async function uploadPhoto(photo: File): Promise<{ url: string } | { error: string }> {
  if (photo.size > MAX_PHOTO_BYTES) return { error: "Zdjęcie jest za duże." };
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return { error: "To nie jest poprawne zdjęcie." };
  }
  const path = `${crypto.randomUUID()}.jpg`;
  const bucket = createAdminClient().storage.from(PHOTO_BUCKET);
  const { error } = await bucket.upload(path, bytes, { contentType: "image/jpeg" });
  if (error) return { error: "Nie udało się wgrać zdjęcia. Spróbuj ponownie." };
  return { url: bucket.getPublicUrl(path).data.publicUrl };
}

// Usunięcie zdjęcia z naszego magazynu. Linki do innych stron pomijamy.
async function removePhoto(url: string | null) {
  const path = url?.split(`/object/public/${PHOTO_BUCKET}/`)[1];
  if (path) await createAdminClient().storage.from(PHOTO_BUCKET).remove([path]);
}

// Dodanie auta (bez id) albo zmiana istniejącego (z id).
export async function saveCar(_previous: FormState, formData: FormData): Promise<FormState> {
  if (!(await isAdmin())) return NO_ACCESS;

  const id = text(formData, "id");
  const name = text(formData, "name").slice(0, 100);
  const plate = text(formData, "plate").toUpperCase().slice(0, 20);
  const photo = formData.get("photo");
  const fuelText = text(formData, "fuel_per_100km");
  const fuel = fuelText ? parseDecimal(fuelText, 0.1, 100) : null;

  if (!name || !plate) return { error: "Podaj nazwę i numer rejestracyjny." };
  if (fuelText && fuel === null) return { error: "Podaj średnie spalanie od 0,1 do 100 l/100 km." };

  const odometer = id ? null : parseOdometer(formData.get("initial_odometer"));
  if (!id && odometer === null) return { error: "Podaj stan licznika jako liczbę całkowitą." };

  const admin = createAdminClient();
  let oldUrl: string | null = null;
  if (id) {
    const { data: car } = await admin.from("cars").select("image_url").eq("id", id).maybeSingle();
    if (!car) return { error: "To auto nie istnieje." };
    oldUrl = car.image_url;
  }

  // Bez nowego pliku obecne zdjęcie zostaje bez zmian.
  let newUrl: string | null = null;
  if (photo instanceof File && photo.size > 0) {
    const uploaded = await uploadPhoto(photo);
    if ("error" in uploaded) return uploaded;
    newUrl = uploaded.url;
  }

  const values = { name, plate, fuel_per_100km: fuel, ...(newUrl && { image_url: newUrl }) };
  const result = id
    ? await admin.from("cars").update(values).eq("id", id).select("id")
    : await admin.from("cars").insert({ ...values, initial_odometer: odometer }).select("id");

  // Sprzątanie: po nieudanym zapisie usuwamy nowy plik, po podmianie stary.
  const failed = Boolean(result.error) || !result.data?.length;
  if (newUrl) await removePhoto(failed ? newUrl : oldUrl);

  if (result.error?.code === "23505") return { error: "Auto z tą rejestracją już istnieje." };
  if (failed) return { error: "Nie udało się zapisać auta." };

  revalidatePath("/admin/cars");
  revalidatePath("/");
  return { error: null, done: true };
}

// Nowa cena od podanego dnia; ponowny wpis z tą samą datą poprawia cenę.
export async function saveFuelPrice(_previous: FormState, formData: FormData): Promise<FormState> {
  if (!(await isAdmin())) return NO_ACCESS;

  const validFrom = text(formData, "valid_from");
  const price = parseDecimal(text(formData, "price_per_liter"), 0.01, 100);
  if (!fromWarsawInput(`${validFrom}T00:00`)) return { error: "Podaj poprawną datę." };
  if (price === null) return { error: "Podaj cenę od 0,01 do 100 zł za litr." };

  const { error } = await createAdminClient()
    .from("fuel_prices")
    .upsert({ valid_from: validFrom, price_per_liter: price });
  if (error) return { error: "Nie udało się zapisać ceny." };

  revalidatePath("/admin/cars");
  return { error: null, done: true };
}

export async function deleteFuelPrice(_previous: FormState, formData: FormData): Promise<FormState> {
  if (!(await isAdmin())) return NO_ACCESS;
  const { error } = await createAdminClient()
    .from("fuel_prices")
    .delete()
    .eq("valid_from", text(formData, "id"));
  if (error) return { error: "Nie udało się usunąć ceny." };
  revalidatePath("/admin/cars");
  return { error: null, done: true };
}

// Konto w Supabase Auth i profil w aplikacji. Bez profilu konto nie działa,
// więc gdy profil się nie zapisze, usuwamy świeżo założone konto.
export async function createUser(_previous: FormState, formData: FormData): Promise<FormState> {
  if (!(await isAdmin())) return NO_ACCESS;

  const fullName = text(formData, "full_name").slice(0, 100);
  const email = text(formData, "email");
  const password = String(formData.get("password") ?? "");
  const role = text(formData, "role");
  if (!fullName || !email) return { error: "Podaj imię i nazwisko oraz e-mail." };
  if (password.length < 8) return { error: "Hasło musi mieć co najmniej 8 znaków." };
  if (role !== "employee" && role !== "admin") return { error: "Wybierz rolę." };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) {
    return {
      error:
        error.code === "email_exists"
          ? "Konto z tym adresem już istnieje."
          : "Nie udało się założyć konta. Sprawdź e-mail i hasło.",
    };
  }

  const { error: profileError } = await admin
    .from("profiles")
    .insert({ id: data.user.id, full_name: fullName, role });
  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: "Nie udało się zapisać użytkownika. Spróbuj ponownie." };
  }

  revalidatePath("/admin/users");
  return { error: null, done: true };
}
