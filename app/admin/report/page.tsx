import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireAdmin } from "@/lib/auth";
import {
  discrepancy,
  distance,
  fuelCost,
  isOverdue,
  monthDays,
  monthOf,
  parseRange,
  shiftMonth,
  sumBy,
} from "@/lib/report";
import { loadTrips } from "@/lib/report-data";
import { formatUntil } from "@/lib/time";

// Raport (analiza p. 4, funkcja 5): przejazdy, km i koszt paliwa na auto i osobę,
// lista problemów. Tylko do odczytu, tylko dla administratora (kierownik,
// księgowość). Adres /admin/report?from=2026-12-01&to=2026-12-31.

const km = (n: number) => `${n.toLocaleString("pl-PL")} km`;
const zl = (n: number) =>
  `${n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`;
const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireAdmin();
  const now = new Date();
  const params = await searchParams;
  // Bez dat w adresie: bieżący miesiąc.
  const current = monthDays(monthOf(now));
  const requested = parseRange(params.from, params.to);
  const invalid = !requested && Boolean(params.from || params.to);
  const range = requested ?? parseRange(current.from, current.to)!;
  const monthHref = (by: number) => {
    const days = monthDays(shiftMonth(range.from.slice(0, 7), by));
    return `/admin/report?from=${days.from}&to=${days.to}`;
  };

  const trips = await loadTrips(range.start, range.end);
  const costs = trips.map(fuelCost);
  const totalCost = costs.reduce((sum, c) => sum + (c.value ?? 0), 0);
  const withoutCost = costs.filter((c) => c.value === null).length;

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
      <h2 className="text-xl font-semibold">Raport</h2>

      {/* Zwykły formularz GET: daty trafiają do adresu strony. */}
      <form
        key={`${range.from}-${range.to}`}
        className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4"
      >
        <div className="grid gap-2">
          <Label htmlFor="from">Od</Label>
          <Input id="from" name="from" type="date" className="h-11" defaultValue={range.from} required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="to">Do (włącznie)</Label>
          <Input id="to" name="to" type="date" className="h-11" defaultValue={range.to} required />
        </div>
        <Button type="submit" className="h-11">
          Pokaż
        </Button>
        <Button asChild variant="outline" className="h-11">
          <a href={`/admin/report/csv?from=${range.from}&to=${range.to}`}>Pobierz CSV</a>
        </Button>
      </form>
      {invalid && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          Niepoprawny zakres dat. Poniżej bieżący miesiąc.
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={monthHref(-1)}>‹ Poprzedni miesiąc</Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href={monthHref(1)}>Następny miesiąc ›</Link>
        </Button>
      </div>

      {trips.length === 0 ? (
        <p className="text-sm text-muted-foreground">Brak wyjazdów w tym okresie.</p>
      ) : (
        <>
          <Section title="Koszt paliwa">
            <p className="text-sm">
              Razem: <strong>{zl(totalCost)}</strong> (szacunek ze średniego spalania i średniej
              ceny)
            </p>
            {withoutCost > 0 && (
              <p className="text-sm text-amber-700">
                * Suma nie obejmuje {withoutCost} z {trips.length} wyjazdów, bo brakuje danych (powód
                w tabeli). Spalanie i cenę można uzupełnić w{" "}
                <Link href="/admin/cars" className="underline">
                  Auta i paliwo
                </Link>
                .
              </p>
            )}
          </Section>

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

          <div className="grid gap-6">
            <SumTable title="Na auto" rows={sumBy(trips, "car")} />
            <SumTable title="Na osobę" rows={sumBy(trips, "driver")} />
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
                    <th className="p-2 text-right">Paliwo</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map((t) => {
                    const d = distance(t);
                    const cost = fuelCost(t);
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
                        <td className="p-2 text-right whitespace-nowrap">
                          {cost.value === null ? (
                            <span className="text-amber-700">{cost.missing}</span>
                          ) : (
                            zl(cost.value)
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
  rows: { name: string; km: number; trips: number; cost: number; noCost: number }[];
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
              <td className="p-2 text-right whitespace-nowrap">
                {r.noCost === r.trips ? (
                  <span className="text-amber-700">brak danych</span>
                ) : (
                  `${zl(r.cost)}${r.noCost > 0 ? " *" : ""}`
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}
