import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ensureMedicationDefaults } from "@/lib/services/medication";
import { Card } from "@/components/ui/card";
import { PrescriptionForm } from "@/components/prescription-form";

export default async function NewPrescriptionPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  await ensureMedicationDefaults(session.user.id);

  return (
    <div className="mx-auto grid max-w-3xl gap-6 px-4 py-8">
      <div>
        <p className="text-lg text-[var(--color-muted)]">New prescription</p>
        <h1 className="text-3xl font-bold">Add medicine schedule</h1>
      </div>
      <Card>
        <PrescriptionForm />
      </Card>
    </div>
  );
}
