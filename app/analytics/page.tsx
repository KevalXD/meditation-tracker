import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WeeklyAdherence } from "@/components/weekly-adherence";
import { getMedicationAnalytics } from "@/lib/services/medication";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const analytics = await getMedicationAnalytics(session.user.id);
  const completedDoses = analytics.completedDoses.length;
  const activeMedicines = analytics.medications.filter(
    (item) => item.status === "ACTIVE",
  ).length;

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-lg text-[var(--color-muted)]">Analytics</p>
          <h1 className="text-3xl font-bold">Medication adherence</h1>
        </div>
        <Link href="/prescriptions/new">
          <Button>Add prescription</Button>
        </Link>
      </div>

      <section className="grid gap-4 md:grid-cols-4" aria-label="Adherence summary">
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Weekly adherence
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.overallAdherence}%</p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Monthly consistency
          </p>
          <p className="mt-2 text-4xl font-bold">
            {analytics.monthlyConsistency}%
          </p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Current streak
          </p>
          <p className="mt-2 text-4xl font-bold">
            {analytics.streak.currentStreak} days
          </p>
          <p className="mt-2 text-base text-[var(--color-muted)]">
            Best: {analytics.streak.longestStreak} days
          </p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Missed this week
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.missedWeekCount}</p>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-4" aria-label="Course summary">
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Active prescriptions
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.activePrescriptions}</p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Active medicines
          </p>
          <p className="mt-2 text-4xl font-bold">{activeMedicines}</p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Completed courses
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.completedCourses}</p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Completed today
          </p>
          <p className="mt-2 text-4xl font-bold">{completedDoses}</p>
        </Card>
      </section>

      <Card>
        <h2 className="mb-5 text-2xl font-bold">Last 7 days</h2>
        <WeeklyAdherence days={analytics.weeklyActivity} />
      </Card>
    </div>
  );
}
