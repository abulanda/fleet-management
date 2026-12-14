import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CancelButton } from "@/components/cancel-button";
import { PickupForm, ReturnForm } from "@/components/odometer-forms";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import {
  getOwnReservation,
  getPickupBlocker,
  getSuggestedOdometer,
} from "@/lib/reservations";
import { formatRange } from "@/lib/time";

// Strona jednej MOJEJ rezerwacji: szczegóły + odbiór albo zwrot.
// Adres /reservations/<id>. Cudza lub nieistniejąca rezerwacja → 404.
export default async function ReservationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const { id } = await params;
  const r = await getOwnReservation(id, user);
  if (!r) notFound();

  const now = new Date();
  const start = new Date(r.starts_at);
  const end = new Date(r.ends_at);

  // Co pokazać pod szczegółami: formularz odbioru, zwrotu albo powód blokady.
  let body: React.ReactNode;
  if (r.status === "planned") {
    const blocker = await getPickupBlocker(r, now);
    body = (
      <>
        {blocker ? (
          <p className="rounded-md bg-muted p-3 text-sm">{blocker}</p>
        ) : (
          <PickupForm id={r.id} suggested={await getSuggestedOdometer(r)} />
        )}
        {/* Np. gdy poprzedni kierowca nie oddał auta: można zwolnić termin. */}
        <CancelButton id={r.id} />
      </>
    );
  } else if (r.status === "active") {
    body = <ReturnForm id={r.id} start={r.odometer_start ?? 0} />;
  } else if (r.status === "cancelled") {
    body = <p className="text-sm text-muted-foreground">Rezerwacja anulowana.</p>;
  } else {
    body = <p className="text-sm text-muted-foreground">Rezerwacja zakończona.</p>;
  }

  return (
    <PageShell>
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">
          {r.cars.name}{" "}
          <span className="text-base font-normal text-muted-foreground">
            {r.cars.plate}
          </span>
        </h2>
        <p className="text-sm">{formatRange(start, end, now)}</p>
        {r.purpose && <p className="text-sm text-muted-foreground">{r.purpose}</p>}
        {r.notes && <p className="text-sm text-muted-foreground">Uwagi: {r.notes}</p>}
      </div>

      {body}

      <Button asChild variant="ghost" className="w-full">
        <Link href="/">Wróć</Link>
      </Button>
    </PageShell>
  );
}
