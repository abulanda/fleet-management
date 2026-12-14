import Link from "next/link";

// Wspólna rama stron: nagłówek i wąska kolumna pod telefon.
export function PageShell({
  header,
  children,
}: {
  header?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-muted/40">
      <div className="mx-auto flex max-w-md flex-col gap-6 p-4">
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
