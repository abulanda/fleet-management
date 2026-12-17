import Link from "next/link";
import { UserForm } from "@/components/admin/fleet-forms";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Lista i dodawanie użytkowników (tylko administrator).
export default async function UsersPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .order("full_name");
  if (error) throw new Error("Nie udało się wczytać użytkowników. Odśwież stronę.");

  return (
    <PageShell
      header={
        <Button asChild variant="outline" size="sm">
          <Link href="/admin">Panel</Link>
        </Button>
      }
    >
      <h2 className="text-xl font-semibold">Użytkownicy</h2>
      <ul className="rounded-lg border bg-card text-sm">
        {data.map((p) => (
          <li key={p.id} className="flex justify-between gap-2 border-b p-3 last:border-0">
            <span>{p.full_name}</span>
            <span className="text-muted-foreground">
              {p.role === "admin" ? "Administrator" : "Pracownik"}
            </span>
          </li>
        ))}
      </ul>
      <section className="rounded-lg border bg-card p-4">
        <h3 className="font-semibold">Dodaj użytkownika</h3>
        <UserForm />
      </section>
    </PageShell>
  );
}
