import Link from "next/link";
import { auth, signOut } from "@/auth";
import { Button } from "@/components/ui/button";

export async function AppHeader() {
  const session = await auth();

  return (
    <header className="border-b border-[var(--color-border)] bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <Link
          href={session ? "/dashboard" : "/"}
          className="text-2xl font-bold text-[var(--color-primary)]"
        >
          MedCare Reminder
        </Link>
        <nav className="flex flex-wrap items-center gap-3" aria-label="Main">
          {session ? (
            <>
              <Link href="/history" className="text-lg font-semibold">
                History
              </Link>
              <Link href="/analytics" className="text-lg font-semibold">
                Analytics
              </Link>
              <Link href="/settings" className="text-lg font-semibold">
                Settings
              </Link>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <Button variant="secondary" type="submit">
                  Sign out
                </Button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="text-lg font-semibold underline">
                Sign in
              </Link>
              <Link href="/register">
                <Button>Get reminders</Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
