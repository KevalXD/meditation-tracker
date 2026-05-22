import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { PrescriptionForm } from "@/components/prescription-form";

type Props = { params: Promise<{ prescriptionId: string }> };

function dateValue(date: Date | null) {
  return date ? date.toISOString().slice(0, 10) : "";
}

export default async function EditPrescriptionPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { prescriptionId } = await params;
  const prescription = await prisma.prescription.findFirst({
    where: { id: prescriptionId, userId: session.user.id },
    include: {
      medications: {
        where: { status: { not: "ARCHIVED" } },
        include: { schedules: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!prescription) notFound();

  return (
    <div className="mx-auto grid max-w-3xl gap-6 px-4 py-8">
      <div>
        <p className="text-lg text-[var(--color-muted)]">Edit prescription</p>
        <h1 className="text-3xl font-bold">{prescription.title}</h1>
      </div>
      <Card>
        <PrescriptionForm
          initialData={{
            id: prescription.id,
            title: prescription.title,
            doctorName: prescription.doctorName ?? "",
            issuedAt: dateValue(prescription.issuedAt),
            startDate: dateValue(prescription.startDate),
            endDate: dateValue(prescription.endDate),
            notes: prescription.notes ?? "",
            status: prescription.status,
            medications: prescription.medications.map((medication) => ({
              id: medication.id,
              name: medication.name,
              dosage: medication.dosage,
              instructions: medication.instructions ?? "",
              startDate: dateValue(medication.startDate),
              endDate: dateValue(medication.endDate),
              status: medication.status,
              times: medication.schedules.map((schedule) => schedule.timeOfDay),
              daysOfWeek: medication.schedules[0]?.daysOfWeek.map(String) ?? [],
            })),
          }}
        />
      </Card>
    </div>
  );
}
