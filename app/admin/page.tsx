import Link from "next/link";
import { adminCancel, endServiceNow } from "@/app/admin/actions";
import { CloseReturnForm } from "@/components/admin/close-return-form";
import { CancelButton } from "@/components/cancel-button";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatRange, formatUntil } from "@/lib/time";

// Panel administratora (analiza p. 4, funkcja 4 — wersja okrojona do MVP).
// Dane czytamy jako zalogowany administrator: RLS (is_admin) pozwala mu
// widzieć wszystkie rezerwacje. Zapisy robią akcje z app/admin/actions.ts.

const DAY = 24 * 60 * 60 * 1000;

type Row = {
  id: string;
  type: "trip" | "service";
  starts_at: string;
  ends_at: string;
  purpose: string | null;
  notes: string | null;
  odometer_start: number | null;
  cars: { name: string } | null;
  profiles: { full_name: string } | null;
};

const SELECT =
  "id, type, starts_at, ends_at, purpose, notes, odometer_start, cars(name), profiles(full_name)";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  await requireAdmin();
  const { done } = await searchParams;
  const now = new Date();
  const nowIso = now.toISOString();
  const supabase = await createClient();

  const [activeResult, serviceResult, plannedResult] = await Promise.all([
    // Odebrane auta (także po terminie)
    supabase.from("reservations").select(SELECT).eq("status", "active").order("ends_at"),
    // Bieżące i przyszłe serwisy
    supabase
      .from("reservations")
      .select(SELECT)
      .eq("type", "service")
      .eq("status", "planned")
      .gt("ends_at", nowIso)
      .order("starts_at"),
    // Zaplanowane wyjazdy na najbliższe 14 dni
    supabase
      .from("reservations")
      .select(SELECT)
      .eq("type", "trip")
      .eq("status", "planned")
      .gt("ends_at", nowIso)
      .lt("starts_at", new Date(now.getTime() + 14 * DAY).toISOString())
      .order("starts_at"),
  ]);
  if (activeResult.error || serviceResult.error || plannedResult.error) {
    throw new Error("Nie udało się wczytać danych. Odśwież stronę.");
  }
  const active = activeResult.data as unknown as Row[];
  const services = serviceResult.data as unknown as Row[];
  const planned = plannedResult.data as unknown as Row[];

  return (
    <PageShell
      header={
        <Button asChild variant="outline" size="sm">
          <Link href="/">Ekran główny</Link>
        </Button>
      }
    >
      <h2 className="text-xl font-semibold">Panel administratora</h2>
      <nav className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/report">Raport</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/cars">Auta i paliwo</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/users">Użytkownicy</Link>
        </Button>
      </nav>

      {done === "service" && (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          Serwis zapisany.
        </p>
      )}

      <Section title="Odebrane auta" count={active.length} empty="Żadne auto nie jest teraz odebrane.">
        {active.map((r) => {
          const overdue = new Date(r.ends_at) < now;
          return (
            <Card key={r.id}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{r.cars?.name}</span>
                <span className={`text-sm ${overdue ? "text-red-600" : "text-amber-600"}`}>
                  {overdue ? `Po terminie od ${formatUntil(new Date(r.ends_at), now)}` : "W trasie"}
                </span>
              </div>
              <span className="text-sm">
                {r.profiles?.full_name} · {formatRange(new Date(r.starts_at), new Date(r.ends_at), now)}
              </span>
              <CloseReturnForm id={r.id} start={r.odometer_start ?? 0} />
            </Card>
          );
        })}
      </Section>

      <Section
        title="Serwis"
        count={services.length}
        empty="Brak zaplanowanych serwisów."
        top={
          <Button asChild className="h-11 w-full">
            <Link href="/admin/service/new">Dodaj serwis</Link>
          </Button>
        }
      >
        {services.map((r) => {
          const ongoing = new Date(r.starts_at) <= now;
          return (
            <Card key={r.id}>
              <span className="font-semibold">{r.cars?.name}</span>
              <span className="text-sm">{formatRange(new Date(r.starts_at), new Date(r.ends_at), now)}</span>
              {r.notes && <span className="text-sm text-muted-foreground">{r.notes}</span>}
              {ongoing ? (
                <CancelButton id={r.id} label="Zakończ serwis teraz" doneText="Serwis zakończony." action={endServiceNow} />
              ) : (
                <CancelButton id={r.id} label="Anuluj serwis" action={adminCancel} />
              )}
            </Card>
          );
        })}
      </Section>

      <Section title="Zaplanowane rezerwacje (14 dni)" count={planned.length} empty="Brak zaplanowanych rezerwacji.">
        {planned.map((r) => (
          <Card key={r.id}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{r.cars?.name}</span>
              <span className="text-sm text-muted-foreground">{r.profiles?.full_name}</span>
            </div>
            <span className="text-sm">{formatRange(new Date(r.starts_at), new Date(r.ends_at), now)}</span>
            {r.purpose && <span className="text-sm text-muted-foreground">{r.purpose}</span>}
            <CancelButton id={r.id} action={adminCancel} />
          </Card>
        ))}
      </Section>
    </PageShell>
  );
}

function Section({
  title,
  count,
  empty,
  top,
  children,
}: {
  title: string;
  count: number; // liczba wpisów; 0 → komunikat „empty”
  empty: string;
  top?: React.ReactNode; // np. przycisk „Dodaj serwis” nad listą
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold uppercase text-muted-foreground">{title}</h3>
      {top}
      {count === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : children}
    </section>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-2 rounded-lg border bg-card p-4">{children}</div>;
}
