import Link from "next/link";

// Wspólna rama stron: nagłówek i wąska kolumna pod telefon.
export function PageShell({
  header,
  wide = false,
  children,
}: {
  header?: React.ReactNode;
  wide?: boolean; // szersza kolumna, np. dla tabeli raportu
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-muted/40">
      <div className={`mx-auto flex flex-col gap-6 p-4 ${wide ? "max-w-3xl" : "max-w-md"}`}>
        <header className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-bold">
            <Link href="/">Auta służbowe</Link>
          </h1>
          {header}
        </header>
        {children}
      </div>
    </main>
  );
}
