"use client";

import { useMemo, useState } from "react";
import type { ScheduledDose } from "@/lib/services/medication";
import { formatDoseTime } from "@/lib/dose-dates";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { readApiError } from "@/lib/client-api";

function statusText(status: ScheduledDose["status"]) {
  const labels = {
    PENDING: "Pending",
    TAKEN: "Taken",
    SKIPPED: "Skipped",
    MISSED: "Missed",
  };
  return labels[status];
}

function statusClass(status: ScheduledDose["status"]) {
  if (status === "TAKEN") return "text-[var(--color-success)]";
  if (status === "MISSED" || status === "SKIPPED") return "text-[var(--color-danger)]";
  return "text-[var(--color-muted)]";
}

export function DoseList({
  doses,
  emptyText = "No medicines are scheduled for this period.",
  interactive = false,
}: {
  doses: ScheduledDose[];
  emptyText?: string;
  interactive?: boolean;
}) {
  const [overrides, setOverrides] = useState<Record<string, Partial<ScheduledDose>>>({});
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const items = useMemo(
    () => doses.map((dose) => ({ ...dose, ...overrides[dose.id] })),
    [doses, overrides],
  );

  async function markDose(dose: ScheduledDose, status: "TAKEN" | "SKIPPED") {
    setError(null);
    setSavingId(dose.id);

    let response: Response;
    try {
      response = await fetch("/api/medication-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logId: dose.logId,
          status,
        }),
      });
    } catch {
      setError("Dose tracking is temporarily unavailable");
      setSavingId(null);
      return;
    }

    setSavingId(null);
    if (!response.ok) {
      setError(await readApiError(response, "Failed to update dose"));
      return;
    }

    const completedAt = new Date();
    setOverrides((current) => ({
      ...current,
      [dose.id]: {
        status,
        completedAt,
        takenAt: status === "TAKEN" ? completedAt : null,
        skippedAt: status === "SKIPPED" ? completedAt : null,
      },
    }));
  }

  if (items.length === 0) {
    return (
      <Card>
        <p className="text-lg text-[var(--color-muted)]">{emptyText}</p>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {error && (
        <p className="text-lg font-semibold text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      )}
      <ul className="grid gap-4" role="list">
        {items.map((dose) => (
          <li key={dose.id}>
            <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-2xl font-bold">{dose.medicationName}</p>
                <p className="text-lg text-[var(--color-muted)]">
                  {dose.dosage} at {formatDoseTime(dose.scheduledFor)}
                </p>
                {dose.instructions && (
                  <p className="mt-1 text-base text-[var(--color-muted)]">
                    {dose.instructions}
                  </p>
                )}
                {dose.prescriptionTitle && (
                  <p className="mt-1 text-base text-[var(--color-muted)]">
                    Prescription: {dose.prescriptionTitle}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-3 sm:items-end">
                <p className={`text-xl font-bold ${statusClass(dose.status)}`}>
                  {statusText(dose.status)}
                </p>
                {interactive && (dose.status === "PENDING" || dose.status === "MISSED") && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="success"
                      disabled={savingId === dose.id}
                      onClick={() => markDose(dose, "TAKEN")}
                    >
                      Taken
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={savingId === dose.id}
                      onClick={() => markDose(dose, "SKIPPED")}
                    >
                      Skip
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
