"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <div className="mx-auto grid max-w-2xl gap-4 px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">We could not load this view</h1>
      <p className="text-lg text-[var(--color-muted)]">
        Please try again in a moment.
      </p>
      <div>
        <Button type="button" onClick={() => unstable_retry()}>
          Try again
        </Button>
      </div>
    </div>
  );
}
