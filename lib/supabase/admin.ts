import { createClient } from "@supabase/supabase-js";

// Klient z KLUCZEM SERWISOWYM — omija RLS, więc może zapisywać w bazie (decyzja I.4).
// Używać WYŁĄCZNIE w akcjach serwerowych, ZAWSZE po sprawdzeniu, kto jest
// zalogowany (getCurrentUser) i czy wolno mu wykonać daną operację (I.8).
// Klucz nie ma przedrostka NEXT_PUBLIC_, więc nigdy nie trafia do przeglądarki.
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient może działać tylko na serwerze.");
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
