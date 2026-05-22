import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getMedicationAnalytics } from "@/lib/services/medication";
import { WeeklyAdherence } from "@/components/weekly-adherence";
import { DoseList } from "@/components/dose-list";
import { PrescriptionsPanel } from "@/components/prescriptions-panel";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const analytics = await getMedicationAnalytics(session.user.id);
  const todayProgress =
    analytics.totalToday === 0
      ? 100
      : Math.round((analytics.takenToday / analytics.totalToday) * 100);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-lg text-[var(--color-muted)]">
            Welcome back, {session.user.name}
          </p>
          <h1 className="text-3xl font-bold">Today&apos;s medicines</h1>
        </div>
        <Link href="/prescriptions/new">
          <Button>Add prescription</Button>
        </Link>
      </div>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-5" aria-label="Medication summary">
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Taken today
          </p>
          <p className="mt-2 text-4xl font-bold">
            {analytics.takenToday}/{analytics.totalToday}
          </p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-[var(--color-surface)]">
            <div
              className="h-full rounded-full bg-[var(--color-primary)]"
              style={{ width: `${todayProgress}%` }}
            />
          </div>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Weekly adherence
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.overallAdherence}%</p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Upcoming
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.upcomingDoses.length}</p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Overdue
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.overdueDoses.length}</p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Missed
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.missedDoses.length}</p>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold">Weekly adherence</h2>
            <Link href="/analytics" className="font-semibold text-[var(--color-primary)]">
              Details
            </Link>
          </div>
          <WeeklyAdherence days={analytics.weeklyActivity} />
        </Card>
        <div className="grid gap-6">
          <div>
            <h2 className="mb-3 text-2xl font-bold">Overdue</h2>
            <DoseList
              doses={analytics.overdueDoses}
              interactive
              emptyText="No overdue medicines right now."
            />
          </div>
          <div>
            <h2 className="mb-3 text-2xl font-bold">Upcoming</h2>
            <DoseList
              doses={analytics.upcomingDoses}
              interactive
              emptyText="No more medicines scheduled for later today."
            />
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold">Completed today</h2>
            <Link href="/history" className="font-semibold text-[var(--color-primary)]">
              History
            </Link>
          </div>
          <DoseList
            doses={analytics.completedDoses}
            emptyText="No completed doses yet today."
          />
        </div>
        <div>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold">Missed today</h2>
          </div>
          <DoseList
            doses={analytics.missedDoses}
            interactive
            emptyText="No missed doses today."
          />
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold">Active prescriptions</h2>
          <p className="text-lg text-[var(--color-muted)]">
            {analytics.activePrescriptions} active · {analytics.completedCourses} completed
            courses
          </p>
        </div>
        <PrescriptionsPanel prescriptions={analytics.prescriptions} />
      </section>
    </div>
  );
}
