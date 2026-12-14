import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import {
  discrepancy,
  distance,
  isMonth,
  isOverdue,
  monthLabel,
  monthOf,
  monthRange,
  shiftMonth,
  sumBy,
  type Trip,
} from "@/lib/report";
import { createClient } from "@/lib/supabase/server";
import { formatUntil } from "@/lib/time";

// Raport miesięczny (analiza p. 4, funkcja 5): przejazdy, km na auto i osobę,
// lista problemów. Tylko do odczytu, tylko dla administratora (kierownik,
// księgowość). Adres /admin/report?month=2026-12.

const km = (n: number) => `${n.toLocaleString("pl-PL")} km`;
const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  day: "2-digit",
  month: "2-digit",
});

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  await requireAdmin();
  const now = new Date();
  const { month: param } = await searchParams;
  const month = isMonth(param) ? param : monthOf(now);
  const { from, to } = monthRange(month);

  // Wyjazdy odebrane w tym miesiącu (zamknięte i jeszcze niezwrócone).
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reservations")
    .select(
      "id, picked_up_at, ends_at, returned_at, status, purpose, odometer_suggested, odometer_start, odometer_end, cars(name), profiles(full_name)",
    )
    .eq("type", "trip")
    .in("status", ["active", "closed"])
    .gte("picked_up_at", from.toISOString())
    .lt("picked_up_at", to.toISOString())
    .order("picked_up_at");
  if (error) throw new Error("Nie udało się wczytać raportu. Odśwież stronę.");

  const trips: Trip[] = data.map((r) => ({
    ...r,
    status: r.status as Trip["status"],
    car: (r.cars as unknown as { name: string } | null)?.name ?? "?",
    driver: (r.profiles as unknown as { full_name: string } | null)?.full_name ?? "?",
  }));

  const discrepancies = trips.filter((t) => discrepancy(t) > 0);
  const overdue = trips.filter((t) => isOverdue(t, now));
  const share = trips.length ? Math.round((discrepancies.length / trips.length) * 100) : 0;

  return (
    <PageShell
      wide
      header={
        <Button asChild variant="outline" size="sm">
          <Link href="/admin">Panel</Link>
        </Button>
      }
    >
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/admin/report?month=${shiftMonth(month, -1)}`}>‹ Poprzedni</Link>
        </Button>
        <h2 className="text-xl font-semibold">Raport: {monthLabel(month)}</h2>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/admin/report?month=${shiftMonth(month, 1)}`}>Następny ›</Link>
        </Button>
      </div>

      {trips.length === 0 ? (
        <p className="text-sm text-muted-foreground">Brak wyjazdów w tym miesiącu.</p>
      ) : (
        <>
          {/* PROBLEMY — na górze, bo to one wymagają działania */}
          <Section title="Problemy">
            <p className="text-sm">
              Rozbieżności licznika przy odbiorze: {discrepancies.length} z {trips.length}{" "}
              wyjazdów ({share}%). Cel z analizy: poniżej 10%.
            </p>
            {overdue.length === 0 && discrepancies.length === 0 && (
              <p className="text-sm text-muted-foreground">Brak problemów.</p>
            )}
            <ul className="flex flex-col gap-1 text-sm">
              {overdue.map((t) => (
                <li key={`o-${t.id}`} className="text-red-700">
                  Niezamknięty zwrot: {t.car}, {t.driver}, po terminie od{" "}
                  {formatUntil(new Date(t.ends_at), now)}
                </li>
              ))}
              {discrepancies.map((t) => (
                <li key={`d-${t.id}`} className="text-amber-700">
                  Rozbieżność +{km(discrepancy(t))}: {t.car}, {t.driver},{" "}
                  {dateFormat.format(new Date(t.picked_up_at))} (ostatni zwrot{" "}
                  {km(t.odometer_suggested!)}, przy odbiorze {km(t.odometer_start)})
                </li>
              ))}
            </ul>
          </Section>

          <div className="grid gap-6 sm:grid-cols-2">
            <SumTable title="Km na auto" rows={sumBy(trips, "car")} />
            <SumTable title="Km na osobę" rows={sumBy(trips, "driver")} />
          </div>

          <Section title="Wyjazdy">
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr className="border-b">
                    <th className="p-2">Data</th>
                    <th className="p-2">Auto</th>
                    <th className="p-2">Osoba</th>
                    <th className="p-2">Cel</th>
                    <th className="p-2 text-right">Licznik</th>
                    <th className="p-2 text-right">Km</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map((t) => {
                    const d = distance(t);
                    return (
                      <tr key={t.id} className="border-b last:border-0">
                        <td className="p-2 whitespace-nowrap">
                          {dateFormat.format(new Date(t.picked_up_at))}
                        </td>
                        <td className="p-2">{t.car}</td>
                        <td className="p-2">{t.driver}</td>
                        <td className="p-2">{t.purpose}</td>
                        <td className="p-2 text-right whitespace-nowrap">
                          {t.odometer_start.toLocaleString("pl-PL")} →{" "}
                          {t.odometer_end?.toLocaleString("pl-PL") ?? "?"}
                        </td>
                        <td className="p-2 text-right whitespace-nowrap">
                          {d === null ? (
                            <span className="text-muted-foreground">
                              {isOverdue(t, now) ? "po terminie" : "w trasie"}
                            </span>
                          ) : (
                            d.toLocaleString("pl-PL")
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </PageShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold uppercase text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function SumTable({
  title,
  rows,
}: {
  title: string;
  rows: { name: string; km: number; trips: number }[];
}) {
  return (
    <Section title={title}>
      <table className="w-full rounded-lg border bg-card text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b last:border-0">
              <td className="p-2">{r.name}</td>
              <td className="p-2 text-right text-muted-foreground">{r.trips} wyj.</td>
              <td className="p-2 text-right font-medium whitespace-nowrap">{km(r.km)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}
