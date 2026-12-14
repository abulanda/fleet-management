"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

// "use client": ten komponent działa w przeglądarce, bo reaguje na kliknięcie.
export function LogoutButton() {
  const router = useRouter();

  const logout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
  };

  return (
    <Button variant="outline" size="sm" onClick={logout}>
      Wyloguj
    </Button>
  );
}
