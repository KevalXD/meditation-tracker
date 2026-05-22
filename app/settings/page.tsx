import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { PreferenceForm } from "@/components/preference-form";
import { ensureMedicationDefaults } from "@/lib/services/medication";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { preference } = await ensureMedicationDefaults(session.user.id);
  const prescriptions = await prisma.prescription.findMany({
    where: { userId: session.user.id },
    include: { medications: { include: { schedules: true } } },
    orderBy: { startDate: "desc" },
  });

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8">
      <div>
        <p className="text-lg text-[var(--color-muted)]">Settings</p>
        <h1 className="text-3xl font-bold">Reminder preferences</h1>
      </div>

      <section className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <h2 className="mb-5 text-2xl font-bold">Accessibility and reminders</h2>
          <PreferenceForm
            timezone={preference.timezone}
            largeText={preference.largeText}
            dailySummaryTime={preference.dailySummaryTime}
            reminderLeadTime={preference.reminderLeadTime}
          />
        </Card>
        <Card>
          <h2 className="mb-5 text-2xl font-bold">Prescription history</h2>
          {prescriptions.length === 0 ? (
            <p className="text-lg text-[var(--color-muted)]">
              No prescriptions yet.
            </p>
          ) : (
            <ul className="grid gap-4" role="list">
              {prescriptions.map((prescription) => (
                <li
                  key={prescription.id}
                  className="rounded-lg border border-[var(--color-border)] bg-white p-4"
                >
                  <p className="text-xl font-bold">{prescription.title}</p>
                  <p className="text-base text-[var(--color-muted)]">
                    {prescription.medications.length} medicine
                    {prescription.medications.length === 1 ? "" : "s"} -{" "}
                    {prescription.status.toLowerCase()}
                  </p>
                  {prescription.attachmentUrl && (
                    <a
                      href={prescription.attachmentUrl}
                      className="mt-2 inline-block font-semibold text-[var(--color-primary)]"
                    >
                      View uploaded prescription
                    </a>
                  )}
                  <Link
                    href={`/prescriptions/${prescription.id}/edit`}
                    className="mt-2 ml-4 inline-block font-semibold text-[var(--color-primary)]"
                  >
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
