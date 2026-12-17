import { requireAdmin } from "@/lib/auth";
import { discrepancy, distance, fuelCost, parseRange } from "@/lib/report";
import { loadTrips } from "@/lib/report-data";
import { toWarsawInput } from "@/lib/time";

// Raport jako plik CSV: /admin/report/csv?from=2026-12-01&to=2026-12-31.
// Format pod polskiego Excela: średnik, przecinek dziesiętny, BOM (polskie znaki).
export async function GET(request: Request) {
  await requireAdmin();
  const params = new URL(request.url).searchParams;
  const range = parseRange(params.get("from"), params.get("to"));
  if (!range) return new Response("Niepoprawny zakres dat.", { status: 400 });

  const trips = await loadTrips(range.start, range.end);
  const rows = trips.map((t) => {
    const cost = fuelCost(t);
    return [
      toWarsawInput(new Date(t.picked_up_at)).replace("T", " "),
      t.returned_at ? toWarsawInput(new Date(t.returned_at)).replace("T", " ") : "brak zwrotu",
      t.car,
      t.plate,
      t.driver,
      t.purpose ?? "brak celu",
      t.odometer_start,
      t.odometer_end ?? "brak zwrotu",
      distance(t) ?? "brak zwrotu",
      discrepancy(t),
      t.fuelPer100km ?? "brak spalania",
      t.pricePerLiter ?? "brak ceny paliwa",
      cost.value ?? cost.missing,
    ];
  });
  const header = [
    "Odbiór",
    "Zwrot",
    "Auto",
    "Rejestracja",
    "Osoba",
    "Cel",
    "Licznik start",
    "Licznik koniec",
    "Km",
    "Rozbieżność km",
    "Średnie spalanie l/100 km",
    "Średnia cena zł/l",
    "Koszt paliwa zł",
  ];
  const csv = [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n");

  return new Response(`\uFEFF${csv}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="raport_${range.from}_${range.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

function cell(value: string | number): string {
  if (typeof value === "number") return String(value).replace(".", ",");
  // Tekst zaczynający się od = + - @ Excel uruchomiłby jako formułę.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}
