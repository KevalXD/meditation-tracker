import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <section className="mb-12 text-center">
        <h1 className="mb-4 text-4xl font-bold leading-tight text-[var(--color-primary)] md:text-5xl">
          MedCare Reminder
        </h1>
        <p className="mx-auto max-w-2xl text-xl text-[var(--color-muted)]">
          A clear, elderly-friendly way to remember medicines, follow
          prescriptions, and see whether doses were taken on time.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
          <Link href="/register">
            <Button className="w-full sm:w-auto">Create account</Button>
          </Link>
          <Link href="/login">
            <Button variant="secondary" className="w-full sm:w-auto">
              Sign in
            </Button>
          </Link>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3" aria-label="Features">
        <Card>
          <h2 className="mb-2 text-2xl font-bold">Today&apos;s medicines</h2>
          <p>See what is due now, what is coming next, and what was missed.</p>
        </Card>
        <Card>
          <h2 className="mb-2 text-2xl font-bold">Prescription schedule</h2>
          <p>Add medicine names, dosage, timings, course dates, and doctor notes.</p>
        </Card>
        <Card>
          <h2 className="mb-2 text-2xl font-bold">Adherence tracking</h2>
          <p>Track taken and skipped doses with simple weekly progress.</p>
        </Card>
      </section>
    </div>
  );
}
