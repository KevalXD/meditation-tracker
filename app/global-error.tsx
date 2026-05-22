"use client";

export default function GlobalError({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: "24px",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <section style={{ maxWidth: "520px", textAlign: "center" }}>
            <h1>Something went wrong</h1>
            <p>Please try again in a moment.</p>
            <button type="button" onClick={() => unstable_retry()}>
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
