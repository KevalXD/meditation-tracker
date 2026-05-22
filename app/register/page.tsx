import { Card } from "@/components/ui/card";
import { RegisterForm } from "@/components/register-form";

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="mb-2 text-3xl font-bold">Create account</h1>
      <p className="mb-6 text-lg text-[var(--color-muted)]">
        Save prescriptions, medicine schedules, reminders, and dose history.
      </p>
      <Card>
        <RegisterForm />
      </Card>
    </div>
  );
}
