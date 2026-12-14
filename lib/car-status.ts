// Wyliczanie statusu auta z widoku occupancy (analiza p. 4, funkcja 1).
// Czysta logika bez bazy danych i bez wyglądu, żeby łatwo ją było
// przeczytać, przetestować i zmienić.

// Jeden wiersz widoku occupancy: tylko bieżące i przyszłe rezerwacje,
// bez liczników, celu i uwag (decyzja I.3).
export type OccupancyRow = {
  id: string;
  car_id: string;
  type: "trip" | "service";
  status: "planned" | "active";
  starts_at: string;
  ends_at: string;
  driver_name: string | null;
};

export type CarStatus =
  | { kind: "free"; nextStart: Date | null } // wolne (może do jakiejś godziny)
  | { kind: "reserved"; driver: string; until: Date } // trwa rezerwacja, auto jeszcze nieodebrane
  | { kind: "busy"; driver: string; until: Date } // auto odebrane
  | { kind: "overdue"; driver: string; since: Date } // odebrane, a koniec rezerwacji minął
  | { kind: "service"; until: Date }; // trwa blokada serwisowa

export function getCarStatus(rows: OccupancyRow[], now: Date): CarStatus {
  // 1. Auto odebrane: zajęte albo po terminie. To ma pierwszeństwo,
  //    bo auta fizycznie nie ma na parkingu.
  const active = rows.find((r) => r.status === "active");
  if (active) {
    const end = new Date(active.ends_at);
    const driver = active.driver_name ?? "?";
    return end < now
      ? { kind: "overdue", driver, since: end }
      : { kind: "busy", driver, until: end };
  }

  // 2. Rezerwacja albo serwis, które trwają teraz.
  const current = rows.find(
    (r) => new Date(r.starts_at) <= now && now < new Date(r.ends_at),
  );
  if (current?.type === "service") {
    return { kind: "service", until: new Date(current.ends_at) };
  }
  if (current) {
    return {
      kind: "reserved",
      driver: current.driver_name ?? "?",
      until: new Date(current.ends_at),
    };
  }

  // 3. Wolne. Jeśli później jest kolejna rezerwacja, podajemy jej początek.
  const next = getUpcoming(rows, now, 1)[0];
  return { kind: "free", nextStart: next ? new Date(next.starts_at) : null };
}

// Najbliższe przyszłe rezerwacje i serwisy auta (te, które jeszcze się nie zaczęły).
export function getUpcoming(
  rows: OccupancyRow[],
  now: Date,
  limit = 3,
): OccupancyRow[] {
  return rows
    .filter((r) => r.status === "planned" && new Date(r.starts_at) > now)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, limit);
}
