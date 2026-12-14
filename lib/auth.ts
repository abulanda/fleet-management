import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "employee" | "admin";

export type CurrentUser = {
  id: string;
  fullName: string;
  role: Role;
};

// Kim jest zalogowana osoba? Używane na każdej stronie (a później także
// w akcjach zapisu, zob. decyzje I.4 i I.8).
//  * brak sesji          → przekierowanie na logowanie,
//  * sesja, brak profilu → null (konto bez uprawnień, strona pokaże komunikat),
//  * w przeciwnym razie  → id, imię i nazwisko oraz rola z tabeli profiles.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();

  // getClaims sprawdza podpis tokenu sesji, więc nie da się go podrobić.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (!profile) return null;
  return { id: userId, fullName: profile.full_name, role: profile.role };
}

// Strony administratora: zalogowana osoba z rolą admin, w przeciwnym razie 404
// (pracownik nie dowie się nawet, że taka strona istnieje).
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") notFound();
  return user;
}
