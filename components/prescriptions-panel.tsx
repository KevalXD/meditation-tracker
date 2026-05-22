import Link from "next/link";
import type { Prescription, Medication } from "@prisma/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type PrescriptionWithMeds = Prescription & { medications: Medication[] };

export function PrescriptionsPanel({
  prescriptions,
}: {
  prescriptions: PrescriptionWithMeds[];
}) {
  if (prescriptions.length === 0) {
    return (
      <Card>
        <p className="text-lg text-[var(--color-muted)]">
          No prescriptions yet. Add one to schedule medicines.
        </p>
      </Card>
    );
  }

  return (
    <ul className="grid gap-4" role="list">
      {prescriptions.map((prescription) => {
        const activeMedicines = prescription.medications.filter(
          (item) => item.status === "ACTIVE",
        ).length;
        return (
          <li key={prescription.id}>
            <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xl font-bold">{prescription.title}</p>
                <p className="text-base text-[var(--color-muted)]">
                  {prescription.status} · {activeMedicines} active medicine
                  {activeMedicines === 1 ? "" : "s"}
                </p>
              </div>
              <Link href={`/prescriptions/${prescription.id}/edit`}>
                <Button variant="secondary">Edit</Button>
              </Link>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
