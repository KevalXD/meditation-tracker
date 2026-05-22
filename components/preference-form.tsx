"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readApiError } from "@/lib/client-api";

export function PreferenceForm({
  timezone,
  largeText,
  dailySummaryTime,
  reminderLeadTime,
}: {
  timezone: string;
  largeText: boolean;
  dailySummaryTime: string;
  reminderLeadTime: number;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);

    const form = new FormData(event.currentTarget);
    let response: Response;
    try {
      response = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timezone: String(form.get("timezone")),
          largeText: form.get("largeText") === "on",
          dailySummaryTime: String(form.get("dailySummaryTime")),
          reminderLeadTime: Number(form.get("reminderLeadTime")),
        }),
      });
    } catch {
      setError("Settings saving is temporarily unavailable");
      setSaving(false);
      return;
    }

    setSaving(false);
    if (!response.ok) {
      setError(await readApiError(response, "Failed to save settings"));
      return;
    }

    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <Input id="timezone" name="timezone" label="Timezone" defaultValue={timezone} required />
      <Input
        id="dailySummaryTime"
        name="dailySummaryTime"
        type="time"
        label="Daily summary time"
        defaultValue={dailySummaryTime}
        required
      />
      <Input
        id="reminderLeadTime"
        name="reminderLeadTime"
        type="number"
        min={0}
        max={240}
        label="Reminder lead time in minutes"
        defaultValue={reminderLeadTime}
        required
      />
      <label className="flex min-h-[52px] items-center gap-3 text-lg font-semibold">
        <input name="largeText" type="checkbox" defaultChecked={largeText} />
        Use larger text
      </label>
      {error && <p className="text-base text-[var(--color-danger)]">{error}</p>}
      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}
