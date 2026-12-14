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
