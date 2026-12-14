// Formatowanie dat i godzin. Zawsze w czasie polskim, niezależnie od tego,
// gdzie działa serwer (Vercel działa w UTC) i jak ustawione jest urządzenie.

export const TIME_ZONE = "Europe/Warsaw";

const timeFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
});

// "2030-01-10" — klucz dnia w czasie polskim, do porównywania dni.
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dayKey(date: Date): string {
  return dayKeyFormat.format(date);
}

export function isSameDay(a: Date, b: Date): boolean {
  return dayKey(a) === dayKey(b);
}

export function formatTime(date: Date): string {
  return timeFormat.format(date);
}

// "dziś", "jutro" albo "12.11"
export function formatDay(date: Date, now: Date): string {
  if (isSameDay(date, now)) return "dziś";
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  if (isSameDay(date, tomorrow)) return "jutro";
  return dateFormat.format(date);
}

// "dziś 08:00"
export function formatDateTime(date: Date, now: Date): string {
  return `${formatDay(date, now)} ${formatTime(date)}`;
}

// "12:00" gdy dziś, w przeciwnym razie "jutro 09:00" albo "12.11 08:00"
export function formatUntil(date: Date, now: Date): string {
  return isSameDay(date, now) ? formatTime(date) : formatDateTime(date, now);
}

// "dziś 08:00–12:00" albo "dziś 16:00 – jutro 09:00"
export function formatRange(start: Date, end: Date, now: Date): string {
  if (isSameDay(start, end)) {
    return `${formatDateTime(start, now)}–${formatTime(end)}`;
  }
  return `${formatDateTime(start, now)} – ${formatDateTime(end, now)}`;
}

// ---------------------------------------------------------------------
// Godziny wpisywane w formularzu (pole datetime-local, np. "2026-12-14T10:30")
// zawsze traktujemy jako czas POLSKI — niezależnie od ustawień telefonu
// i od strefy serwera.
// ---------------------------------------------------------------------

const partsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function warsawParts(date: Date) {
  const p = Object.fromEntries(
    partsFormat.formatToParts(date).map((x) => [x.type, x.value]),
  );
  return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute };
}

// Date → "2026-12-14T10:30" w czasie polskim (wartość dla pola formularza).
export function toWarsawInput(date: Date): string {
  const p = warsawParts(date);
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}`;
}

// O ile minut czas polski jest przed UTC w danej chwili (60 zimą, 120 latem).
function warsawOffsetMs(date: Date): number {
  const p = warsawParts(date);
  const wallAsUtc = Date.UTC(+p.y, +p.m - 1, +p.d, +p.h, +p.min);
  return wallAsUtc - Math.floor(date.getTime() / 60000) * 60000;
}

// "2026-12-14T10:30" (czas polski) → Date. Zwraca null dla błędnej wartości
// albo godziny, która nie istnieje (np. przy zmianie czasu na letni).
export function fromWarsawInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [y, m, d, h, min] = match.slice(1).map(Number);
  const wallAsUtc = Date.UTC(y, m - 1, d, h, min);
  // Odejmujemy przesunięcie strefy; drugi krok poprawia wynik przy zmianie czasu.
  let result = wallAsUtc - warsawOffsetMs(new Date(wallAsUtc));
  result = wallAsUtc - warsawOffsetMs(new Date(result));
  const date = new Date(result);
  return toWarsawInput(date) === value ? date : null;
}

// Przesunięcie wartości pola formularza ("RRRR-MM-DDTGG:MM", czas polski)
// o podaną liczbę godzin. Liczymy na „zegarze ściennym”, bez stref czasowych
// urządzenia, więc wynik nie zależy od ustawień telefonu.
export function addHoursToInput(value: string, hours: number): string {
  const [date, time] = value.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, h + hours, min)).toISOString().slice(0, 16);
}
