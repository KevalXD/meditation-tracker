import Link from "next/link";
import { redirect } from "next/navigation";
import {
  endOfDay,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";
import { auth } from "@/auth";
import { getHistoryDoses, getMedicationAnalytics } from "@/lib/services/medication";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DoseList } from "@/components/dose-list";

type Props = {
  searchParams: Promise<{
    range?: string;
    q?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
};

const PAGE_SIZE = 20;

function rangeDates(
  range: string | undefined,
  fromParam?: string,
  toParam?: string,
) {
  const today = startOfDay(new Date());
  if (range === "custom" && fromParam) {
    const from = startOfDay(parseISO(fromParam));
    const to = toParam ? endOfDay(parseISO(toParam)) : endOfDay(today);
    return { from, to };
  }
  if (range === "today") return { from: today, to: endOfDay(today) };
  if (range === "week") {
    return { from: startOfWeek(today), to: endOfDay(today) };
  }
  if (range === "month") {
    return { from: startOfMonth(today), to: endOfDay(today) };
  }
  return { from: subDays(today, 14), to: endOfDay(today) };
}

export default async function MedicationHistoryPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const params = await searchParams;
  const range = params.range ?? "recent";
  const { from, to } = rangeDates(range, params.from, params.to);
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  const [allDoses, analytics] = await Promise.all([
    getHistoryDoses(session.user.id, from, to, params.q ?? ""),
    getMedicationAnalytics(session.user.id),
  ]);

  const totalPages = Math.max(1, Math.ceil(allDoses.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const offset = (currentPage - 1) * PAGE_SIZE;
  const recentDoses = allDoses.slice(offset, offset + PAGE_SIZE);

  function pageHref(nextPage: number) {
    const query = new URLSearchParams();
    query.set("range", range);
    if (params.q) query.set("q", params.q);
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
    query.set("page", String(nextPage));
    return `/history?${query.toString()}`;
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-lg text-[var(--color-muted)]">Medication history</p>
          <h1 className="text-3xl font-bold">Dose log</h1>
        </div>
        <Link href="/prescriptions/new">
          <Button>Add prescription</Button>
        </Link>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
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
          <p className="mt-2 text-4xl font-bold">
            {analytics.medications.filter((item) => item.status === "ACTIVE").length}
          </p>
        </Card>
        <Card>
          <p className="text-base font-semibold text-[var(--color-muted)]">
            Weekly adherence
          </p>
          <p className="mt-2 text-4xl font-bold">{analytics.overallAdherence}%</p>
        </Card>
      </section>

      <form className="grid gap-3 rounded-lg border border-[var(--color-border)] bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            name="range"
            defaultValue={range}
            className="min-h-[48px] rounded-lg border border-[var(--color-border)] px-3 text-lg"
          >
            <option value="recent">Recent (14 days)</option>
            <option value="today">Today</option>
            <option value="week">This week</option>
            <option value="month">This month</option>
            <option value="custom">Custom range</option>
          </select>
          <input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search medicine or prescription"
            className="min-h-[48px] flex-1 rounded-lg border border-[var(--color-border)] px-3 text-lg"
          />
          <Button type="submit">Filter</Button>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="date"
            name="from"
            defaultValue={params.from ?? ""}
            aria-label="Custom range start"
            className="min-h-[48px] rounded-lg border border-[var(--color-border)] px-3 text-lg"
          />
          <input
            type="date"
            name="to"
            defaultValue={params.to ?? ""}
            aria-label="Custom range end"
            className="min-h-[48px] rounded-lg border border-[var(--color-border)] px-3 text-lg"
          />
        </div>
      </form>

      <DoseList doses={recentDoses} emptyText="No medication doses found for this range." />

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg text-[var(--color-muted)]">
            Page {currentPage} of {totalPages} ({allDoses.length} doses)
          </p>
          <div className="flex gap-2">
            {currentPage > 1 && (
              <Link href={pageHref(currentPage - 1)}>
                <Button variant="secondary">Previous</Button>
              </Link>
            )}
            {currentPage < totalPages && (
              <Link href={pageHref(currentPage + 1)}>
                <Button variant="secondary">Next</Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
