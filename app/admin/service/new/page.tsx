import { ServiceForm } from "@/components/admin/service-form";
import { PageShell } from "@/components/page-shell";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toWarsawInput } from "@/lib/time";

// Nowa blokada serwisowa (tylko administrator).
export default async function NewServicePage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: cars, error } = await supabase.from("cars").select("id, name, plate").order("name");
  if (error) throw new Error("Nie udało się wczytać aut. Odśwież stronę.");

  return (
    <PageShell>
      <h2 className="text-xl font-semibold">Nowy serwis</h2>
      <ServiceForm cars={cars} defaultStart={toWarsawInput(new Date())} />
    </PageShell>
  );
}
